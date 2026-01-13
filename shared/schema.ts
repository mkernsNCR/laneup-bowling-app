import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const userRoleEnum = pgEnum("user_role", ["guest", "bowler", "organizer", "admin"]);
export const organizerStatusEnum = pgEnum("organizer_status", ["pending", "approved", "denied"]);
export const tournamentStatusEnum = pgEnum("tournament_status", ["draft", "published", "cancelled", "completed"]);
export const tournamentFormatEnum = pgEnum("tournament_format", ["scratch", "handicap", "mixed"]);
export const registrationTypeEnum = pgEnum("registration_type", ["in_app", "external", "both"]);
export const registrationStatusEnum = pgEnum("registration_status", ["registered", "interested", "cancelled"]);
export const averageVerificationStatusEnum = pgEnum("average_verification_status", ["unverified", "pending", "verified", "flagged"]);
export const roundingModeEnum = pgEnum("rounding_mode", ["floor", "round", "ceil"]);
export const enteringAverageRuleEnum = pgEnum("entering_average_rule", ["usbc_verified", "highest_league", "composite", "current_season", "prior_season"]);
export const averageSourceEnum = pgEnum("average_source", ["usbc", "league", "composite", "house", "manual"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  role: userRoleEnum("role").default("bowler").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  organizerProfile: one(organizerProfiles, {
    fields: [users.id],
    references: [organizerProfiles.userId],
  }),
  organizerApplication: one(organizerApplications, {
    fields: [users.id],
    references: [organizerApplications.userId],
  }),
  registrations: many(registrations),
  favorites: many(favorites),
  follows: many(follows, { relationName: "follower" }),
  notifications: many(notifications),
}));

export const organizerProfiles = pgTable("organizer_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  bio: text("bio"),
  bowlingCenterName: text("bowling_center_name"),
  bowlingCenterLocation: text("bowling_center_location"),
  usbcNumber: text("usbc_number"),
  websiteLink: text("website_link"),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const organizerProfilesRelations = relations(organizerProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [organizerProfiles.userId],
    references: [users.id],
  }),
  tournaments: many(tournaments),
  followers: many(follows, { relationName: "organizer" }),
}));

export const organizerApplications = pgTable("organizer_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: organizerStatusEnum("status").default("pending").notNull(),
  bowlingCenterName: text("bowling_center_name").notNull(),
  bowlingCenterLocation: text("bowling_center_location").notNull(),
  usbcNumber: text("usbc_number"),
  websiteLink: text("website_link"),
  adminNotes: text("admin_notes"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const organizerApplicationsRelations = relations(organizerApplications, ({ one }) => ({
  user: one(users, {
    fields: [organizerApplications.userId],
    references: [users.id],
  }),
  reviewer: one(users, {
    fields: [organizerApplications.reviewedBy],
    references: [users.id],
  }),
}));

export const venues = pgTable("venues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zip: text("zip").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const venuesRelations = relations(venues, ({ many }) => ({
  tournaments: many(tournaments),
}));

export const tournaments = pgTable("tournaments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizerId: varchar("organizer_id").notNull().references(() => organizerProfiles.id),
  venueId: varchar("venue_id").references(() => venues.id),
  name: text("name").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  entryFee: decimal("entry_fee", { precision: 10, scale: 2 }),
  format: tournamentFormatEnum("format").default("scratch").notNull(),
  prizeFund: text("prize_fund"),
  divisions: text("divisions"),
  registrationType: registrationTypeEnum("registration_type").default("in_app").notNull(),
  externalLink: text("external_link"),
  status: tournamentStatusEnum("status").default("draft").notNull(),
  flyerImageUrl: text("flyer_image_url"),
  maxEntries: integer("max_entries"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
});

export const tournamentsRelations = relations(tournaments, ({ one, many }) => ({
  organizer: one(organizerProfiles, {
    fields: [tournaments.organizerId],
    references: [organizerProfiles.id],
  }),
  venue: one(venues, {
    fields: [tournaments.venueId],
    references: [venues.id],
  }),
  registrations: many(registrations),
  favorites: many(favorites),
}));

export const registrations = pgTable("registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tournamentId: varchar("tournament_id").notNull().references(() => tournaments.id),
  userId: varchar("user_id").references(() => users.id),
  bowlerName: text("bowler_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  division: text("division"),
  average: integer("average"),
  handicap: integer("handicap"),
  notes: text("notes"),
  status: registrationStatusEnum("status").default("registered").notNull(),
  usbcId: text("usbc_id"),
  averageVerificationStatus: averageVerificationStatusEnum("average_verification_status").default("unverified").notNull(),
  verifiedBy: varchar("verified_by").references(() => users.id),
  verifiedAt: timestamp("verified_at"),
  verificationNotes: text("verification_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const registrationsRelations = relations(registrations, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [registrations.tournamentId],
    references: [tournaments.id],
  }),
  user: one(users, {
    fields: [registrations.userId],
    references: [users.id],
  }),
}));

export const favorites = pgTable("favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  tournamentId: varchar("tournament_id").notNull().references(() => tournaments.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  tournament: one(tournaments, {
    fields: [favorites.tournamentId],
    references: [tournaments.id],
  }),
}));

export const follows = pgTable("follows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").notNull().references(() => users.id),
  organizerId: varchar("organizer_id").notNull().references(() => organizerProfiles.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
    relationName: "follower",
  }),
  organizer: one(organizerProfiles, {
    fields: [follows.organizerId],
    references: [organizerProfiles.id],
    relationName: "organizer",
  }),
}));

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").default(false).notNull(),
  relatedId: varchar("related_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: varchar("resource_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const handicapPolicies = pgTable("handicap_policies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tournamentId: varchar("tournament_id").notNull().references(() => tournaments.id).unique(),
  enabled: boolean("enabled").default(true).notNull(),
  baseScore: integer("base_score").default(230).notNull(),
  percent: decimal("percent", { precision: 5, scale: 4 }).default("0.90").notNull(),
  roundingMode: roundingModeEnum("rounding_mode").default("floor").notNull(),
  minHandicap: integer("min_handicap").default(0),
  maxHandicap: integer("max_handicap"),
  minGamesRequired: integer("min_games_required").default(21).notNull(),
  enteringAverageRule: enteringAverageRuleEnum("entering_average_rule").default("usbc_verified").notNull(),
  useFallbackComposite: boolean("use_fallback_composite").default(true).notNull(),
  scratchIfNoAverage: boolean("scratch_if_no_average").default(true).notNull(),
  allowNegativeHandicap: boolean("allow_negative_handicap").default(false).notNull(),
  version: integer("version").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  updatedBy: varchar("updated_by").references(() => users.id),
});

export const handicapPoliciesRelations = relations(handicapPolicies, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [handicapPolicies.tournamentId],
    references: [tournaments.id],
  }),
  updatedByUser: one(users, {
    fields: [handicapPolicies.updatedBy],
    references: [users.id],
  }),
}));

export const bowlerAverageRecords = pgTable("bowler_average_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  usbcId: text("usbc_id"),
  source: averageSourceEnum("source").notNull(),
  leagueName: text("league_name"),
  centerName: text("center_name"),
  season: text("season"),
  games: integer("games").notNull(),
  totalPins: integer("total_pins").notNull(),
  average: integer("average").notNull(),
  isVerified: boolean("is_verified").default(false).notNull(),
  verifiedBy: varchar("verified_by").references(() => users.id),
  verifiedAt: timestamp("verified_at"),
  effectiveDate: timestamp("effective_date").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bowlerAverageRecordsRelations = relations(bowlerAverageRecords, ({ one }) => ({
  user: one(users, {
    fields: [bowlerAverageRecords.userId],
    references: [users.id],
  }),
  verifier: one(users, {
    fields: [bowlerAverageRecords.verifiedBy],
    references: [users.id],
  }),
}));

export const handicapSnapshots = pgTable("handicap_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  registrationId: varchar("registration_id").notNull().references(() => registrations.id),
  policyVersion: integer("policy_version").notNull(),
  enteringAverage: integer("entering_average"),
  averageSource: averageSourceEnum("average_source"),
  averageSourceDetails: text("average_source_details"),
  gamesUsed: integer("games_used"),
  computedHandicap: integer("computed_handicap").notNull(),
  rawHandicap: decimal("raw_handicap", { precision: 10, scale: 4 }),
  wasCapped: boolean("was_capped").default(false).notNull(),
  capApplied: text("cap_applied"),
  computationNotes: text("computation_notes"),
  computedBy: varchar("computed_by").references(() => users.id),
  computedAt: timestamp("computed_at").defaultNow().notNull(),
});

export const handicapSnapshotsRelations = relations(handicapSnapshots, ({ one }) => ({
  registration: one(registrations, {
    fields: [handicapSnapshots.registrationId],
    references: [registrations.id],
  }),
  computedByUser: one(users, {
    fields: [handicapSnapshots.computedBy],
    references: [users.id],
  }),
}));

// Tournament Events - Different games/divisions within a tournament (e.g., Singles HDCP, Doubles, etc.)
export const eventFormatEnum = pgEnum("event_format", ["singles", "doubles", "team", "baker"]);
export const eventScoringTypeEnum = pgEnum("event_scoring_type", ["scratch", "handicap"]);

export const tournamentEvents = pgTable("tournament_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tournamentId: varchar("tournament_id").notNull().references(() => tournaments.id),
  name: text("name").notNull(),
  format: eventFormatEnum("format").default("singles").notNull(),
  scoringType: eventScoringTypeEnum("scoring_type").default("handicap").notNull(),
  entryFee: decimal("entry_fee", { precision: 10, scale: 2 }),
  gamesCount: integer("games_count").default(4).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const tournamentEventsRelations = relations(tournamentEvents, ({ one, many }) => ({
  tournament: one(tournaments, {
    fields: [tournamentEvents.tournamentId],
    references: [tournaments.id],
  }),
  entries: many(eventEntries),
  standings: many(eventStandings),
}));

// Event Entries - Links a registration to a specific event
export const eventEntries = pgTable("event_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").notNull().references(() => tournamentEvents.id),
  registrationId: varchar("registration_id").notNull().references(() => registrations.id),
  partnerId: varchar("partner_id").references(() => registrations.id),
  handicapUsed: integer("handicap_used"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const eventEntriesRelations = relations(eventEntries, ({ one, many }) => ({
  event: one(tournamentEvents, {
    fields: [eventEntries.eventId],
    references: [tournamentEvents.id],
  }),
  registration: one(registrations, {
    fields: [eventEntries.registrationId],
    references: [registrations.id],
  }),
  partner: one(registrations, {
    fields: [eventEntries.partnerId],
    references: [registrations.id],
  }),
  scores: many(gameScores),
}));

// Game Scores - Individual game scores for each entry
export const gameScores = pgTable("game_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entryId: varchar("entry_id").notNull().references(() => eventEntries.id),
  gameNumber: integer("game_number").notNull(),
  scratchScore: integer("scratch_score"),
  handicapPerGame: integer("handicap_per_game"),
  totalWithHandicap: integer("total_with_handicap"),
  enteredBy: varchar("entered_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const gameScoresRelations = relations(gameScores, ({ one }) => ({
  entry: one(eventEntries, {
    fields: [gameScores.entryId],
    references: [eventEntries.id],
  }),
  enteredByUser: one(users, {
    fields: [gameScores.enteredBy],
    references: [users.id],
  }),
}));

// Event Standings - Computed standings for each event
export const eventStandings = pgTable("event_standings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").notNull().references(() => tournamentEvents.id),
  entryId: varchar("entry_id").notNull().references(() => eventEntries.id),
  position: integer("position").notNull(),
  scratchTotal: integer("scratch_total").default(0).notNull(),
  handicapTotal: integer("handicap_total").default(0).notNull(),
  grandTotal: integer("grand_total").default(0).notNull(),
  gamesPlayed: integer("games_played").default(0).notNull(),
  prizeAmount: decimal("prize_amount", { precision: 10, scale: 2 }),
  isPaid: boolean("is_paid").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const eventStandingsRelations = relations(eventStandings, ({ one }) => ({
  event: one(tournamentEvents, {
    fields: [eventStandings.eventId],
    references: [tournamentEvents.id],
  }),
  entry: one(eventEntries, {
    fields: [eventStandings.entryId],
    references: [eventEntries.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  username: true,
  password: true,
  displayName: true,
  avatarUrl: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const insertOrganizerApplicationSchema = createInsertSchema(organizerApplications).pick({
  bowlingCenterName: true,
  bowlingCenterLocation: true,
  usbcNumber: true,
  websiteLink: true,
});

export const insertVenueSchema = createInsertSchema(venues).omit({
  id: true,
  createdAt: true,
});

export const insertTournamentSchema = createInsertSchema(tournaments).omit({
  id: true,
  organizerId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});

export const insertRegistrationSchema = createInsertSchema(registrations).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export const insertHandicapPolicySchema = createInsertSchema(handicapPolicies).omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
});

export const updateHandicapPolicySchema = z.object({
  enabled: z.boolean().optional(),
  baseScore: z.number().int().min(100).max(300).optional(),
  percent: z.string().or(z.number()).optional(),
  roundingMode: z.enum(["floor", "round", "ceil"]).optional(),
  minHandicap: z.number().int().min(0).nullable().optional(),
  maxHandicap: z.number().int().min(0).nullable().optional(),
  minGamesRequired: z.number().int().min(1).max(100).optional(),
  enteringAverageRule: z.enum(["usbc_verified", "highest_league", "composite", "current_season", "prior_season"]).optional(),
  useFallbackComposite: z.boolean().optional(),
  scratchIfNoAverage: z.boolean().optional(),
  allowNegativeHandicap: z.boolean().optional(),
});

export const insertBowlerAverageRecordSchema = createInsertSchema(bowlerAverageRecords).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type OrganizerProfile = typeof organizerProfiles.$inferSelect;
export type OrganizerApplication = typeof organizerApplications.$inferSelect;
export type Venue = typeof venues.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
export type Registration = typeof registrations.$inferSelect;
export type Favorite = typeof favorites.$inferSelect;
export type Follow = typeof follows.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type HandicapPolicy = typeof handicapPolicies.$inferSelect;
export type BowlerAverageRecord = typeof bowlerAverageRecords.$inferSelect;
export type HandicapSnapshot = typeof handicapSnapshots.$inferSelect;

export type RoundingMode = "floor" | "round" | "ceil";
export type EnteringAverageRule = "usbc_verified" | "highest_league" | "composite" | "current_season" | "prior_season";
export type AverageSource = "usbc" | "league" | "composite" | "house" | "manual";

export const insertTournamentEventSchema = createInsertSchema(tournamentEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEventEntrySchema = createInsertSchema(eventEntries).omit({
  id: true,
  createdAt: true,
});

export const insertGameScoreSchema = createInsertSchema(gameScores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type TournamentEvent = typeof tournamentEvents.$inferSelect;
export type EventEntry = typeof eventEntries.$inferSelect;
export type GameScore = typeof gameScores.$inferSelect;
export type EventStanding = typeof eventStandings.$inferSelect;
export type EventFormat = "singles" | "doubles" | "team" | "baker";
export type EventScoringType = "scratch" | "handicap";
