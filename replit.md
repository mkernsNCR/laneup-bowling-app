# LaneUp - Bowling Tournament Discovery Platform

## Overview

LaneUp is a mobile-first bowling tournament discovery and organizer platform. It serves as a modern alternative to fragmented tournament listings scattered across Facebook posts and outdated websites. The app enables bowlers to discover, search, and register for tournaments while providing organizers with tools to create and manage their events.

**Core functionality:**
- Tournament discovery feed with filtering and search
- User authentication with role-based access (Guest, Bowler, Organizer, Admin)
- Organizer application and approval workflow
- Tournament creation, editing, and registration management
- Favorites and notifications system
- Tournament scoring system with event management, game scores, live standings, and payouts

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology:** React Native with Expo (SDK 54) and TypeScript

**Navigation Structure:**
- Root stack navigator handles authentication and modal screens
- Bottom tab navigator with 4 main tabs: Home, Search, Favorites, Profile
- Screens use transparent headers with blur effects on iOS

**State Management:**
- TanStack React Query for server state and caching
- React Context for authentication state (`AuthProvider`)
- AsyncStorage for token persistence

**UI Components:**
- Custom themed components (`ThemedText`, `ThemedView`, `Button`, `Card`)
- Dark/light mode support via `useTheme` hook
- Reanimated for animations
- Expo Image for optimized image loading

**Design System:**
- Bold/striking aesthetic with sports energy
- Primary color: `#E63946` (red)
- Consistent spacing, typography, and border radius constants in `client/constants/theme.ts`

### Backend Architecture

**Technology:** Express.js with TypeScript

**API Design:** RESTful endpoints with JSON responses

**Key Routes:**
- `/api/auth/*` - Registration, login, token refresh
- `/api/tournaments/*` - CRUD operations (write operations require organizer role)
- `/api/tournaments/:id/events/*` - Tournament event management (create, update, delete scoring events)
- `/api/events/:id/entries/*` - Event entry management (add/remove bowlers to events)
- `/api/events/:id/scores/*` - Game score submission and batch updates
- `/api/events/:id/standings` - Calculated standings with automatic recalculation
- `/api/standings/:id/payout` - Payout assignment and payment status tracking
- `/api/organizer/*` - Organizer-specific endpoints
- `/api/admin/*` - Admin approval workflows
- `/api/favorites/*`, `/api/notifications/*` - User features

**Authentication:**
- JWT tokens with 7-day expiration
- Bearer token in Authorization header
- Role-based middleware: `requireAuth`, `requireOrganizer`, `requireAdmin`
- Password hashing with bcryptjs

**Security Enforcement:**
- Server-side role validation (never trust client)
- Organizer-only posting enforced at route level
- Audit logging for sensitive actions

### Data Layer

**Database:** PostgreSQL with Drizzle ORM

**Key Tables:**
- `users` - User accounts with role enum (guest, bowler, organizer, admin)
- `organizer_profiles` - Extended organizer information
- `organizer_applications` - Application workflow with status tracking
- `tournaments` - Event details with status (draft, published, cancelled, completed)
- `venues` - Bowling center locations with geolocation
- `registrations` - Tournament signups with average verification status
- `favorites`, `follows` - User engagement
- `notifications` - In-app notifications
- `audit_logs` - Action tracking
- `tournament_events` - Scoring events within tournaments (e.g., Singles HDCP, Doubles Scratch)
- `event_entries` - Bowler entries in specific events (links registrations to events)
- `game_scores` - Individual game scores for each entry (gameNumber, scratchScore, handicap)
- `event_standings` - Calculated standings with position, totals, and payout tracking

**Schema Features:**
- Soft delete support via `deletedAt` timestamps
- UUID primary keys via `gen_random_uuid()`
- Enum types for consistent status values
- Zod schemas generated from Drizzle for validation

### Path Aliases

- `@/` - Maps to `./client/`
- `@shared/` - Maps to `./shared/`

## External Dependencies

### Database
- PostgreSQL (required, configured via `DATABASE_URL` environment variable)
- Drizzle ORM for queries and migrations

### Authentication
- JWT (jsonwebtoken) for token generation/verification
- bcryptjs for password hashing
- `SESSION_SECRET` environment variable for JWT signing

### Mobile/Expo Libraries
- expo-image, expo-haptics, expo-blur for enhanced UX
- react-native-reanimated for animations
- react-native-keyboard-controller for keyboard handling
- AsyncStorage for local persistence

### Development
- Replit deployment domain environment variables (`REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`)
- `EXPO_PUBLIC_DOMAIN` for API URL configuration

### Future Integrations (Documented in Requirements)
- S3-compatible storage for tournament flyer images
- Google Maps/Apple Maps deep links for venue navigation
- Payment processing for tournament registration (v2)