# LaneUp Design Guidelines

## Brand Identity

**Purpose**: LaneUp solves tournament discovery fragmentation for bowlers and simplifies promotion for organizers. It's the mobile-first alternative to scattered Facebook posts and outdated listing sites.

**Aesthetic Direction**: **Bold/striking** with sports energy
- High contrast design with crisp edges and confident typography
- Tournament cards feel like "event posters" - bold, scannable, action-oriented
- Strong color blocking, clear CTAs, premium but approachable
- NOT corporate/bland - competitive spirit with professional polish

**Memorable Element**: Tournament cards with striking imagery and bold typography create a "wall of opportunities" feel - like walking into a pro shop with event flyers everywhere, but organized and beautiful.

## Navigation Architecture

**Root Navigation**: Tab Bar (4 tabs) with floating action button for core action

Tabs:
1. **Home** - Tournament feed/discovery
2. **Search** - Advanced filters
3. **Favorites** - Saved tournaments and followed organizers
4. **Profile** - User/organizer dashboard and settings

**Floating Action Button** (organizers only): Create Tournament (positioned above tab bar, center)

## Screen Specifications

### 1. Home (Tournament Feed)
- **Purpose**: Browse upcoming tournaments
- **Header**: Transparent with location badge (left), notifications icon (right)
- **Layout**: 
  - Scrollable feed with top safe area inset: headerHeight + Spacing.xl
  - Bottom inset: tabBarHeight + Spacing.xl
  - Tournament cards in vertical list with Spacing.lg between items
- **Components**: Tournament cards (image, title, date, venue, entry fee badge, distance), infinite scroll loader
- **Empty State**: empty-tournaments.png illustration

### 2. Search & Filters
- **Purpose**: Find specific tournaments
- **Header**: Search bar in header, filter icon (right)
- **Layout**: 
  - Results list (scrollable) with filters sheet (modal)
  - Top inset: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl
- **Components**: Search input, filter chips (date, distance, fee, format), filter modal with sliders and toggles
- **Empty State**: empty-search.png illustration

### 3. Tournament Detail
- **Purpose**: View full tournament information and register
- **Header**: Default navigation with share button (right)
- **Layout**: 
  - Scrollable content, top inset: Spacing.xl, bottom: insets.bottom + Spacing.xl
  - Fixed CTA button at bottom (Register or Express Interest)
- **Components**: Hero image, title/date, venue map card (tappable for deep link), divisions list, prize fund, registration info, organizer profile card
- **CTA**: Floating button with shadow (shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.10, shadowRadius: 2)

### 4. Registration Form (Modal)
- **Purpose**: Capture bowler registration
- **Header**: Custom header with "Cancel" (left), "Submit" (right, disabled until valid)
- **Layout**: Scrollable form, top: headerHeight + Spacing.xl, bottom: insets.bottom + Spacing.xl
- **Components**: Text inputs (name, email, phone), picker (division), optional fields (average, handicap), notes textarea

### 5. Profile/Dashboard
- **Purpose**: Manage account, organizer tools, settings
- **Header**: Transparent with settings icon (right)
- **Layout**: 
  - Scrollable with sections, top: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl
  - Organizer-specific: My Tournaments section with create button
- **Components**: Avatar, display name, stats, organizer badge (if approved), "Apply to be Organizer" button (non-organizers), tournament management cards
- **Empty State** (organizer): empty-my-tournaments.png

### 6. Organizer Application (Modal)
- **Purpose**: Submit organizer application
- **Header**: Custom with "Cancel" (left), "Submit" (right)
- **Layout**: Scrollable form
- **Components**: Inputs (bowling center name, location, USBC number, website), file picker for verification documents

### 7. Admin Approval Queue (Admin only)
- **Purpose**: Review organizer applications
- **Header**: Default with filter (right)
- **Layout**: List of pending applications
- **Components**: Application cards with approve/deny buttons, notes field

## Color Palette

```
Primary: #E63946 (Bold red - competitive energy)
Primary Dark: #C62C38
Surface: #FFFFFF
Background: #F8F9FA (Subtle gray)
Card Background: #FFFFFF
Text Primary: #1A1A1A
Text Secondary: #6C757D
Border: #DEE2E6
Success: #27AE60
Warning: #F39C12
Error: #E63946
Info: #3498DB
Badge Background: rgba(230, 57, 70, 0.1) (Tinted primary)
Badge Text: #E63946
Shadow: rgba(0, 0, 0, 0.1)
```

## Typography

**Font**: Montserrat (Google Font) for bold, sporty personality
- **Headings**: Montserrat Bold
- **Body/Secondary**: System default (San Francisco/Roboto) for legibility

**Type Scale**:
- Title: 28px, Bold
- Heading: 20px, Bold
- Subheading: 16px, SemiBold
- Body: 15px, Regular
- Caption: 13px, Regular
- Button: 16px, SemiBold

## Visual Design

- **Icons**: Feather icons from @expo/vector-icons
- **Cards**: 12px border radius, subtle shadow (offset {0,2}, opacity 0.08, radius 4)
- **Buttons**: Primary (filled red), Secondary (outlined), 8px radius
- **Floating Action Button**: 56px circle, primary color, white icon, shadow per spec
- **Touchable Feedback**: 0.7 opacity on press for all touchables

## Assets to Generate

1. **icon.png** - App icon: Bowling pin with strike spark, red/white
2. **splash-icon.png** - Launch icon (simplified version of app icon)
3. **empty-tournaments.png** - Empty state: Simple bowling ball illustration - USED: Home screen when no tournaments
4. **empty-search.png** - Empty state: Magnifying glass with bowling pin - USED: Search screen with no results
5. **empty-my-tournaments.png** - Empty state: Calendar with pin - USED: Organizer dashboard with no tournaments
6. **empty-favorites.png** - Empty state: Star with pin - USED: Favorites tab when empty
7. **organizer-badge.png** - Verified organizer badge icon - USED: Organizer profiles and tournament cards
8. **default-avatar-1.png** - Preset user avatar option 1
9. **default-avatar-2.png** - Preset user avatar option 2
10. **default-tournament-placeholder.png** - Fallback for tournaments without flyer - USED: Tournament cards/detail when no image uploaded