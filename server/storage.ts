import {
  users, organizerProfiles, organizerApplications, venues, tournaments,
  registrations, favorites, follows, notifications, auditLogs,
  handicapPolicies, bowlerAverageRecords, handicapSnapshots,
  tournamentEvents, eventEntries, gameScores, eventStandings,
  type User, type InsertUser, type OrganizerProfile, type OrganizerApplication,
  type Venue, type Tournament, type Registration, type Favorite, type Follow,
  type Notification, type AuditLog, type HandicapPolicy, type BowlerAverageRecord,
  type HandicapSnapshot, type TournamentEvent, type EventEntry, type GameScore,
  type EventStanding
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, ilike, or, sql, isNull, inArray } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;

  getOrganizerProfile(userId: string): Promise<OrganizerProfile | undefined>;
  createOrganizerProfile(userId: string, data: Partial<OrganizerProfile>): Promise<OrganizerProfile>;
  updateOrganizerProfile(id: string, data: Partial<OrganizerProfile>): Promise<OrganizerProfile | undefined>;

  getOrganizerApplication(userId: string): Promise<OrganizerApplication | undefined>;
  getPendingApplications(): Promise<OrganizerApplication[]>;
  createOrganizerApplication(userId: string, data: Partial<OrganizerApplication>): Promise<OrganizerApplication>;
  updateOrganizerApplication(id: string, data: Partial<OrganizerApplication>): Promise<OrganizerApplication | undefined>;

  getVenue(id: string): Promise<Venue | undefined>;
  getVenues(): Promise<Venue[]>;
  createVenue(data: Partial<Venue>): Promise<Venue>;

  getTournament(id: string): Promise<Tournament | undefined>;
  getTournaments(filters?: TournamentFilters): Promise<Tournament[]>;
  getTournamentsByOrganizer(organizerId: string): Promise<Tournament[]>;
  createTournament(data: Partial<Tournament>): Promise<Tournament>;
  updateTournament(id: string, data: Partial<Tournament>): Promise<Tournament | undefined>;
  deleteTournament(id: string): Promise<void>;

  getRegistration(id: string): Promise<Registration | undefined>;
  getRegistrationsByTournament(tournamentId: string): Promise<Registration[]>;
  getRegistrationsByUser(userId: string): Promise<Registration[]>;
  createRegistration(data: Partial<Registration>): Promise<Registration>;
  updateRegistration(id: string, data: Partial<Registration>): Promise<Registration | undefined>;
  updateRegistrationVerification(id: string, data: { averageVerificationStatus: string; verificationNotes?: string; verifiedBy: string; verifiedAt: Date }): Promise<Registration | undefined>;

  getFavorite(userId: string, tournamentId: string): Promise<Favorite | undefined>;
  getFavoritesByUser(userId: string): Promise<Favorite[]>;
  createFavorite(userId: string, tournamentId: string): Promise<Favorite>;
  deleteFavorite(userId: string, tournamentId: string): Promise<void>;

  getFollow(followerId: string, organizerId: string): Promise<Follow | undefined>;
  getFollowsByUser(userId: string): Promise<Follow[]>;
  getFollowersByOrganizer(organizerId: string): Promise<Follow[]>;
  createFollow(followerId: string, organizerId: string): Promise<Follow>;
  deleteFollow(followerId: string, organizerId: string): Promise<void>;

  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(data: Partial<Notification>): Promise<Notification>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;

  createAuditLog(data: Partial<AuditLog>): Promise<AuditLog>;
}

export interface TournamentFilters {
  search?: string;
  startDate?: Date;
  endDate?: Date;
  minFee?: number;
  maxFee?: number;
  format?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(and(eq(users.id, id), isNull(users.deletedAt)));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(and(eq(users.email, email), isNull(users.deletedAt)));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(and(eq(users.username, username), isNull(users.deletedAt)));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const [user] = await db.insert(users).values({ ...insertUser, password: hashedPassword }).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getOrganizerProfile(userId: string): Promise<OrganizerProfile | undefined> {
    const [profile] = await db.select().from(organizerProfiles).where(eq(organizerProfiles.userId, userId));
    return profile || undefined;
  }

  async createOrganizerProfile(userId: string, data: Partial<OrganizerProfile>): Promise<OrganizerProfile> {
    const [profile] = await db.insert(organizerProfiles).values({ ...data, userId }).returning();
    return profile;
  }

  async updateOrganizerProfile(id: string, data: Partial<OrganizerProfile>): Promise<OrganizerProfile | undefined> {
    const [profile] = await db.update(organizerProfiles).set({ ...data, updatedAt: new Date() }).where(eq(organizerProfiles.id, id)).returning();
    return profile || undefined;
  }

  async getOrganizerApplication(userId: string): Promise<OrganizerApplication | undefined> {
    const [application] = await db.select().from(organizerApplications).where(eq(organizerApplications.userId, userId));
    return application || undefined;
  }

  async getPendingApplications(): Promise<OrganizerApplication[]> {
    return db.select().from(organizerApplications).where(eq(organizerApplications.status, "pending")).orderBy(desc(organizerApplications.createdAt));
  }

  async createOrganizerApplication(userId: string, data: Partial<OrganizerApplication>): Promise<OrganizerApplication> {
    const [application] = await db.insert(organizerApplications).values({ ...data, userId } as any).returning();
    return application;
  }

  async updateOrganizerApplication(id: string, data: Partial<OrganizerApplication>): Promise<OrganizerApplication | undefined> {
    const [application] = await db.update(organizerApplications).set(data).where(eq(organizerApplications.id, id)).returning();
    return application || undefined;
  }

  async getVenue(id: string): Promise<Venue | undefined> {
    const [venue] = await db.select().from(venues).where(eq(venues.id, id));
    return venue || undefined;
  }

  async getVenues(): Promise<Venue[]> {
    return db.select().from(venues).orderBy(venues.name);
  }

  async createVenue(data: Partial<Venue>): Promise<Venue> {
    const [venue] = await db.insert(venues).values(data as any).returning();
    return venue;
  }

  async getTournament(id: string): Promise<Tournament | undefined> {
    const [tournament] = await db.select().from(tournaments).where(and(eq(tournaments.id, id), isNull(tournaments.deletedAt)));
    return tournament || undefined;
  }

  async getTournaments(filters?: TournamentFilters): Promise<Tournament[]> {
    let query = db.select().from(tournaments).where(and(eq(tournaments.status, "published"), isNull(tournaments.deletedAt)));

    const conditions = [eq(tournaments.status, "published"), isNull(tournaments.deletedAt)];

    if (filters?.search) {
      conditions.push(ilike(tournaments.name, `%${filters.search}%`));
    }
    if (filters?.startDate) {
      conditions.push(gte(tournaments.startDate, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(tournaments.startDate, filters.endDate));
    }
    if (filters?.format) {
      conditions.push(eq(tournaments.format, filters.format as any));
    }

    return db.select().from(tournaments)
      .where(and(...conditions))
      .orderBy(tournaments.startDate)
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);
  }

  async getTournamentsByOrganizer(organizerId: string): Promise<Tournament[]> {
    return db.select().from(tournaments)
      .where(and(eq(tournaments.organizerId, organizerId), isNull(tournaments.deletedAt)))
      .orderBy(desc(tournaments.createdAt));
  }

  async createTournament(data: Partial<Tournament>): Promise<Tournament> {
    const [tournament] = await db.insert(tournaments).values(data as any).returning();
    return tournament;
  }

  async updateTournament(id: string, data: Partial<Tournament>): Promise<Tournament | undefined> {
    const [tournament] = await db.update(tournaments).set({ ...data, updatedAt: new Date() }).where(eq(tournaments.id, id)).returning();
    return tournament || undefined;
  }

  async deleteTournament(id: string): Promise<void> {
    await db.update(tournaments).set({ deletedAt: new Date() }).where(eq(tournaments.id, id));
  }

  async getRegistration(id: string): Promise<Registration | undefined> {
    const [registration] = await db.select().from(registrations).where(eq(registrations.id, id));
    return registration || undefined;
  }

  async getRegistrationsByTournament(tournamentId: string): Promise<Registration[]> {
    return db.select().from(registrations).where(eq(registrations.tournamentId, tournamentId)).orderBy(desc(registrations.createdAt));
  }

  async getRegistrationsByUser(userId: string): Promise<Registration[]> {
    return db.select().from(registrations).where(eq(registrations.userId, userId)).orderBy(desc(registrations.createdAt));
  }

  async createRegistration(data: Partial<Registration>): Promise<Registration> {
    const [registration] = await db.insert(registrations).values(data as any).returning();
    return registration;
  }

  async updateRegistration(id: string, data: Partial<Registration>): Promise<Registration | undefined> {
    const [registration] = await db.update(registrations).set(data).where(eq(registrations.id, id)).returning();
    return registration || undefined;
  }

  async updateRegistrationVerification(id: string, data: { averageVerificationStatus: string; verificationNotes?: string; verifiedBy: string; verifiedAt: Date }): Promise<Registration | undefined> {
    const [registration] = await db.update(registrations).set({
      averageVerificationStatus: data.averageVerificationStatus as any,
      verificationNotes: data.verificationNotes || null,
      verifiedBy: data.verifiedBy,
      verifiedAt: data.verifiedAt,
    }).where(eq(registrations.id, id)).returning();
    return registration || undefined;
  }

  async getFavorite(userId: string, tournamentId: string): Promise<Favorite | undefined> {
    const [favorite] = await db.select().from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.tournamentId, tournamentId)));
    return favorite || undefined;
  }

  async getFavoritesByUser(userId: string): Promise<Favorite[]> {
    return db.select().from(favorites).where(eq(favorites.userId, userId)).orderBy(desc(favorites.createdAt));
  }

  async createFavorite(userId: string, tournamentId: string): Promise<Favorite> {
    const [favorite] = await db.insert(favorites).values({ userId, tournamentId }).returning();
    return favorite;
  }

  async deleteFavorite(userId: string, tournamentId: string): Promise<void> {
    await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.tournamentId, tournamentId)));
  }

  async getFollow(followerId: string, organizerId: string): Promise<Follow | undefined> {
    const [follow] = await db.select().from(follows).where(and(eq(follows.followerId, followerId), eq(follows.organizerId, organizerId)));
    return follow || undefined;
  }

  async getFollowsByUser(userId: string): Promise<Follow[]> {
    return db.select().from(follows).where(eq(follows.followerId, userId)).orderBy(desc(follows.createdAt));
  }

  async getFollowersByOrganizer(organizerId: string): Promise<Follow[]> {
    return db.select().from(follows).where(eq(follows.organizerId, organizerId));
  }

  async createFollow(followerId: string, organizerId: string): Promise<Follow> {
    const [follow] = await db.insert(follows).values({ followerId, organizerId }).returning();
    return follow;
  }

  async deleteFollow(followerId: string, organizerId: string): Promise<void> {
    await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.organizerId, organizerId)));
  }

  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
  }

  async createNotification(data: Partial<Notification>): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(data as any).returning();
    return notification;
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ read: true }).where(eq(notifications.userId, userId));
  }

  async createAuditLog(data: Partial<AuditLog>): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(data as any).returning();
    return log;
  }

  async getHandicapPolicy(tournamentId: string): Promise<HandicapPolicy | undefined> {
    const [policy] = await db.select().from(handicapPolicies).where(eq(handicapPolicies.tournamentId, tournamentId));
    return policy || undefined;
  }

  async createHandicapPolicy(data: Partial<HandicapPolicy>): Promise<HandicapPolicy> {
    const [policy] = await db.insert(handicapPolicies).values(data as any).returning();
    return policy;
  }

  async updateHandicapPolicy(tournamentId: string, data: Partial<HandicapPolicy>, updatedBy: string): Promise<HandicapPolicy | undefined> {
    const existing = await this.getHandicapPolicy(tournamentId);
    if (!existing) return undefined;

    const [policy] = await db.update(handicapPolicies).set({
      ...data,
      version: existing.version + 1,
      updatedAt: new Date(),
      updatedBy,
    }).where(eq(handicapPolicies.tournamentId, tournamentId)).returning();
    return policy || undefined;
  }

  async deleteHandicapPolicy(tournamentId: string): Promise<void> {
    await db.delete(handicapPolicies).where(eq(handicapPolicies.tournamentId, tournamentId));
  }

  async getBowlerAverageRecords(userId: string): Promise<BowlerAverageRecord[]> {
    return db.select().from(bowlerAverageRecords).where(eq(bowlerAverageRecords.userId, userId)).orderBy(desc(bowlerAverageRecords.effectiveDate));
  }

  async getBowlerAverageRecordsByUsbcId(usbcId: string): Promise<BowlerAverageRecord[]> {
    return db.select().from(bowlerAverageRecords).where(eq(bowlerAverageRecords.usbcId, usbcId)).orderBy(desc(bowlerAverageRecords.effectiveDate));
  }

  async createBowlerAverageRecord(data: Partial<BowlerAverageRecord>): Promise<BowlerAverageRecord> {
    const [record] = await db.insert(bowlerAverageRecords).values(data as any).returning();
    return record;
  }

  async updateBowlerAverageRecord(id: string, data: Partial<BowlerAverageRecord>): Promise<BowlerAverageRecord | undefined> {
    const [record] = await db.update(bowlerAverageRecords).set(data as any).where(eq(bowlerAverageRecords.id, id)).returning();
    return record || undefined;
  }

  async getHandicapSnapshot(registrationId: string): Promise<HandicapSnapshot | undefined> {
    const [snapshot] = await db.select().from(handicapSnapshots).where(eq(handicapSnapshots.registrationId, registrationId)).orderBy(desc(handicapSnapshots.computedAt)).limit(1);
    return snapshot || undefined;
  }

  async getHandicapSnapshotsByTournament(tournamentId: string): Promise<HandicapSnapshot[]> {
    const regs = await db.select({ id: registrations.id }).from(registrations).where(eq(registrations.tournamentId, tournamentId));
    if (regs.length === 0) return [];
    const regIds = regs.map(r => r.id);
    return db.select().from(handicapSnapshots).where(sql`${handicapSnapshots.registrationId} = ANY(${regIds})`);
  }

  async createHandicapSnapshot(data: Partial<HandicapSnapshot>): Promise<HandicapSnapshot> {
    const [snapshot] = await db.insert(handicapSnapshots).values(data as any).returning();
    return snapshot;
  }

  async deleteHandicapSnapshotsByRegistration(registrationId: string): Promise<void> {
    await db.delete(handicapSnapshots).where(eq(handicapSnapshots.registrationId, registrationId));
  }

  // Tournament Events
  async getTournamentEvents(tournamentId: string): Promise<TournamentEvent[]> {
    return db.select().from(tournamentEvents)
      .where(eq(tournamentEvents.tournamentId, tournamentId))
      .orderBy(tournamentEvents.sortOrder);
  }

  async getTournamentEvent(id: string): Promise<TournamentEvent | undefined> {
    const [event] = await db.select().from(tournamentEvents).where(eq(tournamentEvents.id, id));
    return event || undefined;
  }

  async createTournamentEvent(data: Partial<TournamentEvent>): Promise<TournamentEvent> {
    const [event] = await db.insert(tournamentEvents).values(data as any).returning();
    return event;
  }

  async updateTournamentEvent(id: string, data: Partial<TournamentEvent>): Promise<TournamentEvent | undefined> {
    const [event] = await db.update(tournamentEvents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(tournamentEvents.id, id))
      .returning();
    return event || undefined;
  }

  async deleteTournamentEvent(id: string): Promise<void> {
    await db.delete(tournamentEvents).where(eq(tournamentEvents.id, id));
  }

  // Event Entries
  async getEventEntries(eventId: string): Promise<(EventEntry & { registration: Registration; partnerRegistration?: Registration })[]> {
    const entries = await db.select().from(eventEntries).where(eq(eventEntries.eventId, eventId));
    
    const enrichedEntries = await Promise.all(entries.map(async (entry) => {
      const [reg] = await db.select().from(registrations).where(eq(registrations.id, entry.registrationId));
      let partnerReg: Registration | undefined;
      if (entry.partnerId) {
        const [partner] = await db.select().from(registrations).where(eq(registrations.id, entry.partnerId));
        partnerReg = partner;
      }
      return { ...entry, registration: reg, partnerRegistration: partnerReg };
    }));
    
    return enrichedEntries;
  }

  async getEventEntry(id: string): Promise<EventEntry | undefined> {
    const [entry] = await db.select().from(eventEntries).where(eq(eventEntries.id, id));
    return entry || undefined;
  }

  async createEventEntry(data: Partial<EventEntry>): Promise<EventEntry> {
    const [entry] = await db.insert(eventEntries).values(data as any).returning();
    return entry;
  }

  async deleteEventEntry(id: string): Promise<void> {
    await db.delete(gameScores).where(eq(gameScores.entryId, id));
    await db.delete(eventStandings).where(eq(eventStandings.entryId, id));
    await db.delete(eventEntries).where(eq(eventEntries.id, id));
  }

  // Game Scores
  async getGameScores(entryId: string): Promise<GameScore[]> {
    return db.select().from(gameScores)
      .where(eq(gameScores.entryId, entryId))
      .orderBy(gameScores.gameNumber);
  }

  async getGameScoresByEvent(eventId: string): Promise<GameScore[]> {
    const entries = await db.select({ id: eventEntries.id }).from(eventEntries).where(eq(eventEntries.eventId, eventId));
    if (entries.length === 0) return [];
    const entryIds = entries.map(e => e.id);
    return db.select().from(gameScores).where(inArray(gameScores.entryId, entryIds)).orderBy(gameScores.gameNumber);
  }

  async upsertGameScore(data: { entryId: string; gameNumber: number; scratchScore: number | null; handicapPerGame?: number; totalWithHandicap?: number; enteredBy?: string }): Promise<GameScore> {
    const existing = await db.select().from(gameScores)
      .where(and(eq(gameScores.entryId, data.entryId), eq(gameScores.gameNumber, data.gameNumber)));
    
    if (existing.length > 0) {
      const [updated] = await db.update(gameScores)
        .set({ scratchScore: data.scratchScore, handicapPerGame: data.handicapPerGame, totalWithHandicap: data.totalWithHandicap, updatedAt: new Date(), enteredBy: data.enteredBy })
        .where(eq(gameScores.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(gameScores)
        .values({ entryId: data.entryId, gameNumber: data.gameNumber, scratchScore: data.scratchScore, handicapPerGame: data.handicapPerGame, totalWithHandicap: data.totalWithHandicap, enteredBy: data.enteredBy })
        .returning();
      return created;
    }
  }

  // Event Standings
  async getEventStandings(eventId: string): Promise<(EventStanding & { entry: EventEntry; registration: Registration })[]> {
    const standings = await db.select().from(eventStandings)
      .where(eq(eventStandings.eventId, eventId))
      .orderBy(eventStandings.position);
    
    const enriched = await Promise.all(standings.map(async (s) => {
      const [entry] = await db.select().from(eventEntries).where(eq(eventEntries.id, s.entryId));
      const [reg] = await db.select().from(registrations).where(eq(registrations.id, entry.registrationId));
      return { ...s, entry, registration: reg };
    }));
    
    return enriched;
  }

  async upsertEventStanding(data: { eventId: string; entryId: string; position: number; scratchTotal: number; handicapTotal: number; grandTotal: number; gamesPlayed: number; prizeAmount?: string | null; isPaid?: boolean }): Promise<EventStanding> {
    const existing = await db.select().from(eventStandings)
      .where(and(eq(eventStandings.eventId, data.eventId), eq(eventStandings.entryId, data.entryId)));
    
    if (existing.length > 0) {
      const [updated] = await db.update(eventStandings)
        .set({ position: data.position, scratchTotal: data.scratchTotal, handicapTotal: data.handicapTotal, grandTotal: data.grandTotal, gamesPlayed: data.gamesPlayed, prizeAmount: data.prizeAmount, isPaid: data.isPaid, updatedAt: new Date() })
        .where(eq(eventStandings.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(eventStandings)
        .values(data as any)
        .returning();
      return created;
    }
  }

  async updateStandingPayout(standingId: string, prizeAmount: string | null, isPaid: boolean): Promise<EventStanding | undefined> {
    const [updated] = await db.update(eventStandings)
      .set({ prizeAmount, isPaid, updatedAt: new Date() })
      .where(eq(eventStandings.id, standingId))
      .returning();
    return updated || undefined;
  }
}

export const storage = new DatabaseStorage();
