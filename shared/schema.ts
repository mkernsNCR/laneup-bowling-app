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
