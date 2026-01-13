import type { Express } from "express";
import { createServer, type Server } from "node:http";
import bcrypt from "bcryptjs";
import { storage } from "./storage";
import { authMiddleware, requireAuth, requireOrganizer, requireAdmin, generateToken, type AuthRequest } from "./auth";
import { insertUserSchema, loginSchema, insertOrganizerApplicationSchema, insertTournamentSchema, insertRegistrationSchema, insertVenueSchema, updateHandicapPolicySchema, insertTournamentEventSchema } from "@shared/schema";
import { z } from "zod";
import { selectEnteringAverage, computeHandicap, simulateHandicap, formatPolicySummary } from "./handicapEngine";

export async function registerRoutes(app: Express): Promise<Server> {
  app.use(authMiddleware);

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);

      const existingEmail = await storage.getUserByEmail(data.email);
      if (existingEmail) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const existingUsername = await storage.getUserByUsername(data.username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      const user = await storage.createUser(data);
      const token = generateToken(user.id);

      await storage.createAuditLog({
        userId: user.id,
        action: "register",
        resourceType: "user",
        resourceId: user.id,
      });

      res.json({
        user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role, avatarUrl: user.avatarUrl },
        token,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Register error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(data.email);

      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(data.password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateToken(user.id);

      await storage.createAuditLog({
        userId: user.id,
        action: "login",
        resourceType: "user",
        resourceId: user.id,
      });

      res.json({
        user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role, avatarUrl: user.avatarUrl },
        token,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get("/api/auth/me", requireAuth, async (req: AuthRequest, res) => {
    const user = req.user!;
    const organizerProfile = await storage.getOrganizerProfile(user.id);
    const application = await storage.getOrganizerApplication(user.id);

    res.json({
      user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role, avatarUrl: user.avatarUrl },
      organizerProfile,
      applicationStatus: application?.status,
    });
  });

  app.put("/api/auth/profile", requireAuth, async (req: AuthRequest, res) => {
    try {
      const { displayName, avatarUrl } = req.body;
      const updated = await storage.updateUser(req.user!.id, { displayName, avatarUrl });

      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        user: { id: updated.id, email: updated.email, username: updated.username, displayName: updated.displayName, role: updated.role, avatarUrl: updated.avatarUrl },
      });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ error: "Profile update failed" });
    }
  });

  app.post("/api/organizer/apply", requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = insertOrganizerApplicationSchema.parse(req.body);
      const userId = req.user!.id;

      const existing = await storage.getOrganizerApplication(userId);
      if (existing) {
        return res.status(400).json({ error: "Application already submitted", status: existing.status });
      }

      if (req.user!.role === "organizer") {
        return res.status(400).json({ error: "Already an approved organizer" });
      }

      const application = await storage.createOrganizerApplication(userId, data);

      await storage.createAuditLog({
        userId,
        action: "apply_organizer",
        resourceType: "organizer_application",
        resourceId: application.id,
      });

      res.json({ application, message: "Application submitted successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Application error:", error);
      res.status(500).json({ error: "Application submission failed" });
    }
  });

  app.get("/api/organizer/application", requireAuth, async (req: AuthRequest, res) => {
    const application = await storage.getOrganizerApplication(req.user!.id);
    res.json({ application });
  });

  app.get("/api/admin/applications", requireAdmin, async (req: AuthRequest, res) => {
    const applications = await storage.getPendingApplications();
    res.json({ applications });
  });

  app.post("/api/admin/applications/:id/approve", requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { adminNotes } = req.body;

      const applications = await storage.getPendingApplications();
      const application = applications.find(a => a.id === id);

      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      await storage.updateOrganizerApplication(id, {
        status: "approved",
        adminNotes,
        reviewedBy: req.user!.id,
        reviewedAt: new Date(),
      });

      await storage.updateUser(application.userId, { role: "organizer" });

      await storage.createOrganizerProfile(application.userId, {
        bowlingCenterName: application.bowlingCenterName,
        bowlingCenterLocation: application.bowlingCenterLocation,
        usbcNumber: application.usbcNumber,
        websiteLink: application.websiteLink,
        verifiedAt: new Date(),
      });

      await storage.createNotification({
        userId: application.userId,
        type: "application_approved",
        title: "Application Approved",
        message: "Your organizer application has been approved! You can now create tournaments.",
      });

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "approve_application",
        resourceType: "organizer_application",
        resourceId: id,
        details: adminNotes,
      });

      res.json({ message: "Application approved" });
    } catch (error) {
      console.error("Approve error:", error);
      res.status(500).json({ error: "Approval failed" });
    }
  });

  app.post("/api/admin/applications/:id/deny", requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { adminNotes } = req.body;

      const applications = await storage.getPendingApplications();
      const application = applications.find(a => a.id === id);

      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      await storage.updateOrganizerApplication(id, {
        status: "denied",
        adminNotes,
        reviewedBy: req.user!.id,
        reviewedAt: new Date(),
      });

      await storage.createNotification({
        userId: application.userId,
        type: "application_denied",
        title: "Application Denied",
        message: adminNotes || "Your organizer application was not approved at this time.",
      });

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "deny_application",
        resourceType: "organizer_application",
        resourceId: id,
        details: adminNotes,
      });

      res.json({ message: "Application denied" });
    } catch (error) {
      console.error("Deny error:", error);
      res.status(500).json({ error: "Denial failed" });
    }
  });

  app.get("/api/venues", async (req, res) => {
    const venuesList = await storage.getVenues();
    res.json({ venues: venuesList });
  });

  app.post("/api/venues", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const data = insertVenueSchema.parse(req.body);
      const venue = await storage.createVenue(data);

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "create_venue",
        resourceType: "venue",
        resourceId: venue.id,
      });

      res.json({ venue });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Create venue error:", error);
      res.status(500).json({ error: "Venue creation failed" });
    }
  });

  app.get("/api/tournaments", async (req, res) => {
    try {
      const { search, startDate, endDate, minFee, maxFee, format, limit, offset } = req.query;

      const filters = {
        search: search as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        minFee: minFee ? parseFloat(minFee as string) : undefined,
        maxFee: maxFee ? parseFloat(maxFee as string) : undefined,
        format: format as string,
        limit: limit ? parseInt(limit as string) : 50,
        offset: offset ? parseInt(offset as string) : 0,
      };

      const tournamentsList = await storage.getTournaments(filters);

      const tournamentsWithDetails = await Promise.all(
        tournamentsList.map(async (t) => {
          const venue = t.venueId ? await storage.getVenue(t.venueId) : null;
          const profile = await storage.getOrganizerProfile(t.organizerId);
          return { ...t, venue, organizer: profile };
        })
      );

      res.json({ tournaments: tournamentsWithDetails });
    } catch (error) {
      console.error("Get tournaments error:", error);
      res.status(500).json({ error: "Failed to fetch tournaments" });
    }
  });

  app.get("/api/tournaments/:id", async (req, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);

      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const venue = tournament.venueId ? await storage.getVenue(tournament.venueId) : null;
      const profile = await storage.getOrganizerProfile(tournament.organizerId);
      const registrations = await storage.getRegistrationsByTournament(tournament.id);

      res.json({
        tournament: { ...tournament, venue, organizer: profile },
        registrationCount: registrations.length,
      });
    } catch (error) {
      console.error("Get tournament error:", error);
      res.status(500).json({ error: "Failed to fetch tournament" });
    }
  });

  app.post("/api/tournaments", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      // Extract handicap policy if provided
      const { handicapPolicy, ...tournamentBody } = req.body;

      // Pre-process date fields before schema validation
      // Parse YYYY-MM-DD as local date (noon) to avoid timezone issues
      const parseLocalDate = (dateStr: string): Date => {
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const [year, month, day] = dateStr.split("-").map(Number);
          return new Date(year, month - 1, day, 12, 0, 0);
        }
        return new Date(dateStr);
      };

      const body = { ...tournamentBody };
      if (body.startDate && typeof body.startDate === "string") {
        body.startDate = parseLocalDate(body.startDate);
      }
      if (body.endDate && typeof body.endDate === "string") {
        body.endDate = parseLocalDate(body.endDate);
      }
      if (body.registrationDeadline && typeof body.registrationDeadline === "string") {
        body.registrationDeadline = parseLocalDate(body.registrationDeadline);
      }

      const data = insertTournamentSchema.parse(body);
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);

      if (!organizerProfile) {
        return res.status(403).json({ error: "Organizer profile not found" });
      }

      const tournament = await storage.createTournament({
        ...data,
        organizerId: organizerProfile.id,
      });

      // Create handicap policy if provided and format is handicap or mixed
      let policy = null;
      if (handicapPolicy && (data.format === "handicap" || data.format === "mixed")) {
        policy = await storage.createHandicapPolicy({
          tournamentId: tournament.id,
          enabled: handicapPolicy.enabled ?? true,
          baseScore: handicapPolicy.baseScore ?? 230,
          percent: handicapPolicy.percent ?? "0.9",
          roundingMode: handicapPolicy.roundingMode ?? "floor",
          minHandicap: handicapPolicy.minHandicap ?? 0,
          maxHandicap: handicapPolicy.maxHandicap ?? 60,
          minGamesRequired: handicapPolicy.minGamesRequired ?? 21,
          enteringAverageRule: handicapPolicy.enteringAverageRule ?? "usbc_verified",
          useFallbackComposite: handicapPolicy.useFallbackComposite ?? true,
          scratchIfNoAverage: handicapPolicy.scratchIfNoAverage ?? true,
          allowNegativeHandicap: handicapPolicy.allowNegativeHandicap ?? false,
        });
      }

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "create_tournament",
        resourceType: "tournament",
        resourceId: tournament.id,
      });

      res.json({ tournament, handicapPolicy: policy });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Create tournament error:", error);
      res.status(500).json({ error: "Tournament creation failed" });
    }
  });

  app.put("/api/tournaments/:id", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);

      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (tournament.organizerId !== organizerProfile?.id && req.user!.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to edit this tournament" });
      }

      // Pre-process date fields before updating
      // Parse YYYY-MM-DD as local date (noon) to avoid timezone issues
      const parseLocalDate = (dateStr: string): Date => {
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const [year, month, day] = dateStr.split("-").map(Number);
          return new Date(year, month - 1, day, 12, 0, 0);
        }
        return new Date(dateStr);
      };

      const updateData = { ...req.body };
      if (updateData.startDate && typeof updateData.startDate === "string") {
        updateData.startDate = parseLocalDate(updateData.startDate);
      }
      if (updateData.endDate && typeof updateData.endDate === "string") {
        updateData.endDate = parseLocalDate(updateData.endDate);
      }
      if (updateData.registrationDeadline && typeof updateData.registrationDeadline === "string") {
        updateData.registrationDeadline = parseLocalDate(updateData.registrationDeadline);
      }
      // Remove undefined fields to avoid overwriting with null
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      const updated = await storage.updateTournament(req.params.id, updateData);

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "update_tournament",
        resourceType: "tournament",
        resourceId: req.params.id,
      });

      res.json({ tournament: updated });
    } catch (error) {
      console.error("Update tournament error:", error);
      res.status(500).json({ error: "Tournament update failed" });
    }
  });

  app.delete("/api/tournaments/:id", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);

      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (tournament.organizerId !== organizerProfile?.id && req.user!.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to delete this tournament" });
      }

      await storage.deleteTournament(req.params.id);

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "delete_tournament",
        resourceType: "tournament",
        resourceId: req.params.id,
      });

      res.json({ message: "Tournament deleted" });
    } catch (error) {
      console.error("Delete tournament error:", error);
      res.status(500).json({ error: "Tournament deletion failed" });
    }
  });

  app.get("/api/organizer/tournaments", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);

      if (!organizerProfile) {
        return res.status(403).json({ error: "Organizer profile not found" });
      }

      const tournamentsList = await storage.getTournamentsByOrganizer(organizerProfile.id);

      const tournamentsWithDetails = await Promise.all(
        tournamentsList.map(async (t) => {
          const venue = t.venueId ? await storage.getVenue(t.venueId) : null;
          const registrations = await storage.getRegistrationsByTournament(t.id);
          return { ...t, venue, registrationCount: registrations.length };
        })
      );

      res.json({ tournaments: tournamentsWithDetails });
    } catch (error) {
      console.error("Get organizer tournaments error:", error);
      res.status(500).json({ error: "Failed to fetch tournaments" });
    }
  });

  app.get("/api/tournaments/:id/registrations", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);

      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (tournament.organizerId !== organizerProfile?.id && req.user!.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to view registrations" });
      }

      const registrations = await storage.getRegistrationsByTournament(req.params.id);
      res.json({ registrations });
    } catch (error) {
      console.error("Get registrations error:", error);
      res.status(500).json({ error: "Failed to fetch registrations" });
    }
  });

  app.post("/api/tournaments/:id/register", async (req, res) => {
    try {
      const data = insertRegistrationSchema.parse({
        ...req.body,
        tournamentId: req.params.id,
      });

      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      if (tournament.status !== "published") {
        return res.status(400).json({ error: "Tournament is not accepting registrations" });
      }

      const authReq = req as AuthRequest;
      let registration = await storage.createRegistration({
        ...data,
        userId: authReq.user?.id,
      });

      // Auto-compute handicap if policy exists and bowler has an average
      try {
        const policy = await storage.getHandicapPolicy(req.params.id);
        if (policy && policy.enabled && registration.average) {
          const input = {
            enteringAverage: registration.average,
            averageSource: "manual" as const,
            averageSourceDetails: "Self-reported average",
            gamesUsed: null,
          };
          const result = computeHandicap(input, policy);
          registration = (await storage.updateRegistration(registration.id, {
            handicap: result.computedHandicap,
          })) || registration;
          
          await storage.createHandicapSnapshot({
            registrationId: registration.id,
            policyVersion: policy.version,
            enteringAverage: result.enteringAverage,
            computedHandicap: result.computedHandicap,
            computationNotes: result.computationNotes,
            computedBy: "system",
          });
        }
      } catch (handicapError) {
        console.error("Auto-compute handicap error:", handicapError);
      }

      const organizerProfile = await storage.getOrganizerProfile(tournament.organizerId);
      if (organizerProfile) {
        await storage.createNotification({
          userId: organizerProfile.userId,
          type: "new_registration",
          title: "New Registration",
          message: `${data.bowlerName} registered for ${tournament.name}`,
          relatedId: tournament.id,
        });
      }

      res.json({ registration, message: "Registration successful" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/tournaments/:id/interest", async (req, res) => {
    try {
      const { bowlerName, email } = req.body;

      if (!bowlerName || !email) {
        return res.status(400).json({ error: "Name and email required" });
      }

      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const authReq = req as AuthRequest;
      const registration = await storage.createRegistration({
        tournamentId: req.params.id,
        bowlerName,
        email,
        status: "interested",
        userId: authReq.user?.id,
      });

      res.json({ registration, message: "Interest recorded" });
    } catch (error) {
      console.error("Interest error:", error);
      res.status(500).json({ error: "Failed to record interest" });
    }
  });

  app.put("/api/registrations/:id/verify", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { averageVerificationStatus, verificationNotes } = req.body;

      if (!["unverified", "pending", "verified", "flagged"].includes(averageVerificationStatus)) {
        return res.status(400).json({ error: "Invalid verification status" });
      }

      const registration = await storage.getRegistration(id);
      if (!registration) {
        return res.status(404).json({ error: "Registration not found" });
      }

      const tournament = await storage.getTournament(registration.tournamentId);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (tournament.organizerId !== organizerProfile?.id && req.user!.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to verify registrations" });
      }

      const updated = await storage.updateRegistrationVerification(id, {
        averageVerificationStatus,
        verificationNotes,
        verifiedBy: req.user!.id,
        verifiedAt: new Date(),
      });

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "verify_registration",
        resourceType: "registration",
        resourceId: id,
        details: `Status: ${averageVerificationStatus}${verificationNotes ? `, Notes: ${verificationNotes}` : ""}`,
      });

      res.json({ registration: updated });
    } catch (error) {
      console.error("Verification error:", error);
      res.status(500).json({ error: "Verification update failed" });
    }
  });

  app.get("/api/favorites", requireAuth, async (req: AuthRequest, res) => {
    try {
      const favoritesList = await storage.getFavoritesByUser(req.user!.id);

      const tournamentsWithDetails = await Promise.all(
        favoritesList.map(async (f) => {
          const tournament = await storage.getTournament(f.tournamentId);
          if (!tournament) return null;
          const venue = tournament.venueId ? await storage.getVenue(tournament.venueId) : null;
          const profile = await storage.getOrganizerProfile(tournament.organizerId);
          return { ...tournament, venue, organizer: profile, favoriteId: f.id };
        })
      );

      res.json({ favorites: tournamentsWithDetails.filter(Boolean) });
    } catch (error) {
      console.error("Get favorites error:", error);
      res.status(500).json({ error: "Failed to fetch favorites" });
    }
  });

  app.post("/api/tournaments/:id/favorite", requireAuth, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const existing = await storage.getFavorite(req.user!.id, req.params.id);
      if (existing) {
        return res.status(400).json({ error: "Already favorited" });
      }

      const favorite = await storage.createFavorite(req.user!.id, req.params.id);
      res.json({ favorite });
    } catch (error) {
      console.error("Favorite error:", error);
      res.status(500).json({ error: "Failed to favorite" });
    }
  });

  app.delete("/api/tournaments/:id/favorite", requireAuth, async (req: AuthRequest, res) => {
    try {
      await storage.deleteFavorite(req.user!.id, req.params.id);
      res.json({ message: "Removed from favorites" });
    } catch (error) {
      console.error("Unfavorite error:", error);
      res.status(500).json({ error: "Failed to unfavorite" });
    }
  });

  app.get("/api/tournaments/:id/handicap-policy", async (req, res) => {
    try {
      const policy = await storage.getHandicapPolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ error: "No handicap policy configured" });
      }
      res.json({ policy, summary: formatPolicySummary(policy) });
    } catch (error) {
      console.error("Get handicap policy error:", error);
      res.status(500).json({ error: "Failed to fetch handicap policy" });
    }
  });

  app.post("/api/tournaments/:id/handicap-policy", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized to modify this tournament" });
      }

      const existing = await storage.getHandicapPolicy(req.params.id);
      if (existing) {
        return res.status(400).json({ error: "Handicap policy already exists, use PUT to update" });
      }

      const data = updateHandicapPolicySchema.parse(req.body);
      const policy = await storage.createHandicapPolicy({
        tournamentId: req.params.id,
        ...data,
        percent: data.percent?.toString(),
        updatedBy: req.user!.id,
      });

      // Compute handicaps for all existing registrations with averages
      const registrations = await storage.getRegistrationsByTournament(req.params.id);
      let computedCount = 0;
      for (const registration of registrations) {
        if (registration.average && policy.enabled) {
          try {
            const input = {
              enteringAverage: registration.average,
              averageSource: "manual" as const,
              averageSourceDetails: "Self-reported average",
              gamesUsed: null,
            };
            const result = computeHandicap(input, policy);
            await storage.updateRegistration(registration.id, {
              handicap: result.computedHandicap,
            });
            await storage.createHandicapSnapshot({
              registrationId: registration.id,
              policyVersion: policy.version,
              enteringAverage: result.enteringAverage,
              computedHandicap: result.computedHandicap,
              computationNotes: `Policy created: ${result.computationNotes}`,
              computedBy: req.user!.id,
            });
            computedCount++;
          } catch (err) {
            console.error(`Failed to compute handicap for registration ${registration.id}:`, err);
          }
        }
      }

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "create_handicap_policy",
        resourceType: "handicap_policy",
        resourceId: policy.id,
        details: JSON.stringify({ ...data, computedCount }),
      });

      res.json({ policy, summary: formatPolicySummary(policy), computedCount });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Create handicap policy error:", error);
      res.status(500).json({ error: "Failed to create handicap policy" });
    }
  });

  app.put("/api/tournaments/:id/handicap-policy", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized to modify this tournament" });
      }

      const data = updateHandicapPolicySchema.parse(req.body);
      const policy = await storage.updateHandicapPolicy(req.params.id, {
        ...data,
        percent: data.percent?.toString(),
      }, req.user!.id);

      if (!policy) {
        return res.status(404).json({ error: "Handicap policy not found" });
      }

      // Recompute handicaps for all registrations with averages
      const registrations = await storage.getRegistrationsByTournament(req.params.id);
      let recomputedCount = 0;
      for (const registration of registrations) {
        if (registration.average && policy.enabled) {
          try {
            const input = {
              enteringAverage: registration.average,
              averageSource: "manual" as const,
              averageSourceDetails: "Self-reported average",
              gamesUsed: null,
            };
            const result = computeHandicap(input, policy);
            await storage.updateRegistration(registration.id, {
              handicap: result.computedHandicap,
            });
            await storage.createHandicapSnapshot({
              registrationId: registration.id,
              policyVersion: policy.version,
              enteringAverage: result.enteringAverage,
              computedHandicap: result.computedHandicap,
              computationNotes: `Policy updated: ${result.computationNotes}`,
              computedBy: req.user!.id,
            });
            recomputedCount++;
          } catch (err) {
            console.error(`Failed to recompute handicap for registration ${registration.id}:`, err);
          }
        }
      }

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "update_handicap_policy",
        resourceType: "handicap_policy",
        resourceId: policy.id,
        details: JSON.stringify({ ...data, recomputedCount }),
      });

      res.json({ policy, summary: formatPolicySummary(policy), recomputedCount });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Update handicap policy error:", error);
      res.status(500).json({ error: "Failed to update handicap policy" });
    }
  });

  app.delete("/api/tournaments/:id/handicap-policy", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized to modify this tournament" });
      }

      await storage.deleteHandicapPolicy(req.params.id);

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "delete_handicap_policy",
        resourceType: "handicap_policy",
        resourceId: req.params.id,
      });

      res.json({ message: "Handicap policy deleted" });
    } catch (error) {
      console.error("Delete handicap policy error:", error);
      res.status(500).json({ error: "Failed to delete handicap policy" });
    }
  });

  app.post("/api/tournaments/:id/simulate-handicap", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const policy = await storage.getHandicapPolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ error: "No handicap policy configured" });
      }

      const { average } = req.body;
      if (average !== null && (typeof average !== "number" || average < 0 || average > 300)) {
        return res.status(400).json({ error: "Invalid average - must be between 0 and 300" });
      }

      const result = simulateHandicap(average, policy);
      res.json({ simulation: result, policy: { summary: formatPolicySummary(policy) } });
    } catch (error) {
      console.error("Simulate handicap error:", error);
      res.status(500).json({ error: "Failed to simulate handicap" });
    }
  });

  app.post("/api/registrations/:id/compute-handicap", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const registration = await storage.getRegistration(req.params.id);
      if (!registration) {
        return res.status(404).json({ error: "Registration not found" });
      }

      const tournament = await storage.getTournament(registration.tournamentId);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const policy = await storage.getHandicapPolicy(registration.tournamentId);
      if (!policy) {
        return res.status(400).json({ error: "No handicap policy configured for this tournament" });
      }

      let averageRecords: any[] = [];
      if (registration.userId) {
        averageRecords = await storage.getBowlerAverageRecords(registration.userId);
      } else if (registration.usbcId) {
        averageRecords = await storage.getBowlerAverageRecordsByUsbcId(registration.usbcId);
      }

      const avgInput = selectEnteringAverage(averageRecords, policy, registration.average, registration.usbcId);
      const result = computeHandicap(avgInput, policy);

      await storage.deleteHandicapSnapshotsByRegistration(registration.id);
      const snapshot = await storage.createHandicapSnapshot({
        registrationId: registration.id,
        policyVersion: policy.version,
        enteringAverage: result.enteringAverage,
        averageSource: result.averageSource,
        averageSourceDetails: result.averageSourceDetails,
        gamesUsed: result.gamesUsed,
        computedHandicap: result.computedHandicap,
        rawHandicap: result.rawHandicap.toString(),
        wasCapped: result.wasCapped,
        capApplied: result.capApplied,
        computationNotes: result.computationNotes,
        computedBy: req.user!.id,
      });

      await storage.updateRegistration(registration.id, { handicap: result.computedHandicap });

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "compute_handicap",
        resourceType: "registration",
        resourceId: registration.id,
        details: JSON.stringify(result),
      });

      res.json({ snapshot, result });
    } catch (error) {
      console.error("Compute handicap error:", error);
      res.status(500).json({ error: "Failed to compute handicap" });
    }
  });

  app.get("/api/registrations/:id/handicap-snapshot", async (req, res) => {
    try {
      const snapshot = await storage.getHandicapSnapshot(req.params.id);
      if (!snapshot) {
        return res.status(404).json({ error: "No handicap snapshot found" });
      }
      res.json({ snapshot });
    } catch (error) {
      console.error("Get handicap snapshot error:", error);
      res.status(500).json({ error: "Failed to fetch handicap snapshot" });
    }
  });

  app.get("/api/follows", requireAuth, async (req: AuthRequest, res) => {
    try {
      const followsList = await storage.getFollowsByUser(req.user!.id);

      const organizersWithDetails = await Promise.all(
        followsList.map(async (f) => {
          const profile = await storage.getOrganizerProfile(f.organizerId);
          return profile ? { ...profile, followId: f.id } : null;
        })
      );

      res.json({ follows: organizersWithDetails.filter(Boolean) });
    } catch (error) {
      console.error("Get follows error:", error);
      res.status(500).json({ error: "Failed to fetch follows" });
    }
  });

  app.post("/api/organizers/:id/follow", requireAuth, async (req: AuthRequest, res) => {
    try {
      const existing = await storage.getFollow(req.user!.id, req.params.id);
      if (existing) {
        return res.status(400).json({ error: "Already following" });
      }

      const follow = await storage.createFollow(req.user!.id, req.params.id);
      res.json({ follow });
    } catch (error) {
      console.error("Follow error:", error);
      res.status(500).json({ error: "Failed to follow" });
    }
  });

  app.delete("/api/organizers/:id/follow", requireAuth, async (req: AuthRequest, res) => {
    try {
      await storage.deleteFollow(req.user!.id, req.params.id);
      res.json({ message: "Unfollowed" });
    } catch (error) {
      console.error("Unfollow error:", error);
      res.status(500).json({ error: "Failed to unfollow" });
    }
  });

  app.get("/api/organizers/:id", async (req, res) => {
    try {
      const [profile] = await Promise.all([
        storage.getOrganizerProfile(req.params.id),
      ]);

      if (!profile) {
        return res.status(404).json({ error: "Organizer not found" });
      }

      const tournamentsList = await storage.getTournamentsByOrganizer(profile.id);
      const publishedTournaments = tournamentsList.filter(t => t.status === "published");

      res.json({ organizer: profile, tournaments: publishedTournaments });
    } catch (error) {
      console.error("Get organizer error:", error);
      res.status(500).json({ error: "Failed to fetch organizer" });
    }
  });

  app.get("/api/notifications", requireAuth, async (req: AuthRequest, res) => {
    try {
      const notificationsList = await storage.getNotificationsByUser(req.user!.id);
      res.json({ notifications: notificationsList });
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications/:id/read", requireAuth, async (req: AuthRequest, res) => {
    try {
      await storage.markNotificationRead(req.params.id);
      res.json({ message: "Marked as read" });
    } catch (error) {
      console.error("Mark read error:", error);
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  app.post("/api/notifications/read-all", requireAuth, async (req: AuthRequest, res) => {
    try {
      await storage.markAllNotificationsRead(req.user!.id);
      res.json({ message: "All marked as read" });
    } catch (error) {
      console.error("Mark all read error:", error);
      res.status(500).json({ error: "Failed to mark all as read" });
    }
  });

  // ============ Tournament Events API ============

  // Get all events for a tournament
  app.get("/api/tournaments/:id/events", async (req, res) => {
    try {
      const events = await storage.getTournamentEvents(req.params.id);
      res.json({ events });
    } catch (error) {
      console.error("Get events error:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  // Create a new event for a tournament
  app.post("/api/tournaments/:id/events", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }

      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const data = insertTournamentEventSchema.parse({ ...req.body, tournamentId: req.params.id });
      const event = await storage.createTournamentEvent(data);
      res.json({ event });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid input", details: error.errors });
      }
      console.error("Create event error:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  // Update an event
  app.put("/api/events/:id", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const event = await storage.getTournamentEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const tournament = await storage.getTournament(event.tournamentId);
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament?.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const updated = await storage.updateTournamentEvent(req.params.id, req.body);
      res.json({ event: updated });
    } catch (error) {
      console.error("Update event error:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  // Delete an event
  app.delete("/api/events/:id", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const event = await storage.getTournamentEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const tournament = await storage.getTournament(event.tournamentId);
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament?.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      await storage.deleteTournamentEvent(req.params.id);
      res.json({ message: "Event deleted" });
    } catch (error) {
      console.error("Delete event error:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  // ============ Event Entries API ============

  // Get all entries for an event
  app.get("/api/events/:id/entries", async (req, res) => {
    try {
      const entries = await storage.getEventEntries(req.params.id);
      res.json({ entries });
    } catch (error) {
      console.error("Get entries error:", error);
      res.status(500).json({ error: "Failed to fetch entries" });
    }
  });

  // Add a bowler to an event
  app.post("/api/events/:id/entries", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const event = await storage.getTournamentEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      const tournament = await storage.getTournament(event.tournamentId);
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament?.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { registrationId, partnerId, handicapUsed } = req.body;
      const entry = await storage.createEventEntry({
        eventId: req.params.id,
        registrationId,
        partnerId: partnerId || null,
        handicapUsed: handicapUsed || null,
      });
      res.json({ entry });
    } catch (error) {
      console.error("Create entry error:", error);
      res.status(500).json({ error: "Failed to add entry" });
    }
  });

  // Remove a bowler from an event
  app.delete("/api/entries/:id", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const entry = await storage.getEventEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ error: "Entry not found" });
      }

      const event = await storage.getTournamentEvent(entry.eventId);
      const tournament = event ? await storage.getTournament(event.tournamentId) : null;
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament?.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      await storage.deleteEventEntry(req.params.id);
      res.json({ message: "Entry removed" });
    } catch (error) {
      console.error("Delete entry error:", error);
      res.status(500).json({ error: "Failed to remove entry" });
    }
  });

  // ============ Game Scores API ============

  // Get all scores for an event
  app.get("/api/events/:id/scores", async (req, res) => {
    try {
      const scores = await storage.getGameScoresByEvent(req.params.id);
      res.json({ scores });
    } catch (error) {
      console.error("Get scores error:", error);
      res.status(500).json({ error: "Failed to fetch scores" });
    }
  });

  // Submit/update scores for an entry
  app.post("/api/entries/:id/scores", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const entry = await storage.getEventEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ error: "Entry not found" });
      }

      const event = await storage.getTournamentEvent(entry.eventId);
      const tournament = event ? await storage.getTournament(event.tournamentId) : null;
      const organizerProfile = await storage.getOrganizerProfile(req.user!.id);
      if (!organizerProfile || (tournament?.organizerId !== organizerProfile.id && req.user!.role !== "admin")) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const { scores } = req.body; // Array of { gameNumber, scratchScore }
      if (!Array.isArray(scores)) {
        return res.status(400).json({ error: "Scores must be an array" });
      }

      // Get handicap for this entry
      const handicapPerGame = entry.handicapUsed || 0;

      const savedScores = [];
      for (const s of scores) {
        const totalWithHandicap = s.scratchScore !== null ? s.scratchScore + handicapPerGame : null;
        const saved = await storage.upsertGameScore({
          entryId: req.params.id,
          gameNumber: s.gameNumber,
          scratchScore: s.scratchScore,
          handicapPerGame,
          totalWithHandicap,
          enteredBy: req.user!.id,
        });
        savedScores.push(saved);
      }

      // Recalculate standings for this event
      await recalculateEventStandings(entry.eventId);

      res.json({ scores: savedScores });
    } catch (error) {
      console.error("Submit scores error:", error);
      res.status(500).json({ error: "Failed to submit scores" });
    }
  });

  // ============ Standings API ============

  // Get standings for an event
  app.get("/api/events/:id/standings", async (req, res) => {
    try {
      const standings = await storage.getEventStandings(req.params.id);
      res.json({ standings });
    } catch (error) {
      console.error("Get standings error:", error);
      res.status(500).json({ error: "Failed to fetch standings" });
    }
  });

  // Update payout for a standing
  app.put("/api/standings/:id/payout", requireOrganizer, async (req: AuthRequest, res) => {
    try {
      const { prizeAmount, isPaid } = req.body;
      const updated = await storage.updateStandingPayout(req.params.id, prizeAmount, isPaid ?? false);
      if (!updated) {
        return res.status(404).json({ error: "Standing not found" });
      }
      res.json({ standing: updated });
    } catch (error) {
      console.error("Update payout error:", error);
      res.status(500).json({ error: "Failed to update payout" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to recalculate standings for an event
async function recalculateEventStandings(eventId: string) {
  const event = await storage.getTournamentEvent(eventId);
  if (!event) return;

  const entries = await storage.getEventEntries(eventId);
  const scores = await storage.getGameScoresByEvent(eventId);

  // Calculate totals for each entry
  const entryTotals: Map<string, { scratchTotal: number; handicapTotal: number; gamesPlayed: number }> = new Map();

  for (const entry of entries) {
    const entryScores = scores.filter(s => s.entryId === entry.id);
    let scratchTotal = 0;
    let handicapTotal = 0;
    let gamesPlayed = 0;

    for (const score of entryScores) {
      if (score.scratchScore !== null) {
        scratchTotal += score.scratchScore;
        handicapTotal += score.handicapPerGame || 0;
        gamesPlayed++;
      }
    }

    entryTotals.set(entry.id, { scratchTotal, handicapTotal, gamesPlayed });
  }

  // Sort entries by grand total (scratch + handicap for handicap events, scratch for scratch)
  const sortedEntries = entries.slice().sort((a, b) => {
    const aData = entryTotals.get(a.id) || { scratchTotal: 0, handicapTotal: 0, gamesPlayed: 0 };
    const bData = entryTotals.get(b.id) || { scratchTotal: 0, handicapTotal: 0, gamesPlayed: 0 };
    
    const aTotal = event.scoringType === "handicap" 
      ? aData.scratchTotal + aData.handicapTotal 
      : aData.scratchTotal;
    const bTotal = event.scoringType === "handicap" 
      ? bData.scratchTotal + bData.handicapTotal 
      : bData.scratchTotal;
    
    return bTotal - aTotal; // Descending order
  });

  // Update standings
  for (let i = 0; i < sortedEntries.length; i++) {
    const entry = sortedEntries[i];
    const data = entryTotals.get(entry.id) || { scratchTotal: 0, handicapTotal: 0, gamesPlayed: 0 };
    const grandTotal = event.scoringType === "handicap" 
      ? data.scratchTotal + data.handicapTotal 
      : data.scratchTotal;

    await storage.upsertEventStanding({
      eventId,
      entryId: entry.id,
      position: i + 1,
      scratchTotal: data.scratchTotal,
      handicapTotal: data.handicapTotal,
      grandTotal,
      gamesPlayed: data.gamesPlayed,
    });
  }
}
