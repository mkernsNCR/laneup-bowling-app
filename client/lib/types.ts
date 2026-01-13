export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  role: "guest" | "bowler" | "organizer" | "admin";
  avatarUrl: string | null;
}

export interface OrganizerProfile {
  id: string;
  userId: string;
  bio: string | null;
  bowlingCenterName: string | null;
  bowlingCenterLocation: string | null;
  usbcNumber: string | null;
  websiteLink: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizerApplication {
  id: string;
  userId: string;
  status: "pending" | "approved" | "denied";
  bowlingCenterName: string;
  bowlingCenterLocation: string;
  usbcNumber: string | null;
  websiteLink: string | null;
  adminNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  latitude: string | null;
  longitude: string | null;
  phone: string | null;
  createdAt: string;
}

export interface Tournament {
  id: string;
  organizerId: string;
  venueId: string | null;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  entryFee: string | null;
  format: "scratch" | "handicap" | "mixed";
  prizeFund: string | null;
  divisions: string | null;
  registrationType: "in_app" | "external" | "both";
  externalLink: string | null;
  status: "draft" | "published" | "cancelled" | "completed";
  flyerImageUrl: string | null;
  maxEntries: number | null;
  createdAt: string;
  updatedAt: string;
  venue?: Venue | null;
  organizer?: OrganizerProfile | null;
  registrationCount?: number;
  favoriteId?: string;
}

export type AverageVerificationStatus = "unverified" | "pending" | "verified" | "flagged";

export interface Registration {
  id: string;
  tournamentId: string;
  userId: string | null;
  bowlerName: string;
  email: string;
  phone: string | null;
  division: string | null;
  average: number | null;
  handicap: number | null;
  notes: string | null;
  status: "registered" | "interested" | "cancelled";
  usbcId: string | null;
  averageVerificationStatus: AverageVerificationStatus;
  verifiedBy: string | null;
  verifiedAt: string | null;
  verificationNotes: string | null;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  tournamentId: string;
  createdAt: string;
}

export interface Follow {
  id: string;
  followerId: string;
  organizerId: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  relatedId: string | null;
  createdAt: string;
}

export interface TournamentFilters {
  search?: string;
  startDate?: string;
  endDate?: string;
  minFee?: number;
  maxFee?: number;
  format?: string;
  limit?: number;
  offset?: number;
}

export interface TournamentEvent {
  id: string;
  tournamentId: string;
  name: string;
  format: "singles" | "doubles" | "team" | "baker";
  scoringType: "scratch" | "handicap";
  entryFee: string | null;
  gamesCount: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventEntry {
  id: string;
  eventId: string;
  registrationId: string;
  partnerId: string | null;
  handicapUsed: number | null;
  createdAt: string;
  registration?: Registration;
  partnerRegistration?: Registration;
}

export interface GameScore {
  id: string;
  entryId: string;
  gameNumber: number;
  scratchScore: number | null;
  handicapPerGame: number | null;
  totalWithHandicap: number | null;
  enteredBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventStanding {
  id: string;
  eventId: string;
  entryId: string;
  position: number;
  scratchTotal: number;
  handicapTotal: number;
  grandTotal: number;
  gamesPlayed: number;
  prizeAmount: string | null;
  isPaid: boolean;
  updatedAt: string;
  entry?: EventEntry;
  registration?: Registration;
}
