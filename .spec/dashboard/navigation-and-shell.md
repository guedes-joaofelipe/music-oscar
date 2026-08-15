# Navigation & Shell

Parent: [spec.md](spec.md)

## User Scenarios & Testing

### User Story 1 - Home & Artist Navigation (Priority: P1)

A visitor lands on a descriptive home page, switches language if desired, and navigates to an artist via the sidebar.

**Why this priority**: Without navigation and a landing experience, no other dashboard content is reachable.

**Independent Test**: Open the deployed site, verify home page title matches selected language, open sidebar (mobile hamburger), select an artist, and confirm the artist page loads.

**Acceptance Scenarios**:

1. **Given** the site is loaded in English, **When** the visitor views the home page, **Then** the title displays "Music Oscar" and introductory content is shown in English.
2. **Given** the visitor switches language to Portuguese, **When** the home page reloads or updates, **Then** the title displays "Oscar da Música" and UI strings use Portuguese.
3. **Given** the sidebar is open on mobile, **When** the visitor taps an artist tab matching a Google Sheet tab name, **Then** the artist page loads and the sidebar can be closed.
4. **Given** an artist sheet has zero evaluated albums, **When** the home page builds the sidebar, **Then** that artist does not appear in the sidebar.

---

### User Story 6 - Theme & Preferences (Priority: P2)

The visitor toggles dark/light mode; dark mode is the default.

**Why this priority**: Improves readability for different environments; does not block core data views.

**Independent Test**: Toggle theme on home and artist pages; confirm persistence across navigation within the session.

**Acceptance Scenarios**:

1. **Given** a first-time visitor, **When** any page loads, **Then** dark mode is active by default.
2. **Given** the visitor toggles to light mode, **When** they navigate between home and artist pages, **Then** light mode remains active until toggled back.
3. **Given** theme and language toggles, **When** displayed, **Then** they use a single global theme (no per-artist accent colors).

## Functional Requirements

#### Home page

- **FR-011**: System MUST provide a descriptive home/landing page before artist content.
- **FR-012**: System MUST display "Music Oscar" when English is selected and "Oscar da Música" when Portuguese is selected.
- **FR-013**: System MUST support bilingual UI (English and Portuguese) with a user-controlled language toggle.

#### Navigation

- **FR-014**: System MUST show one sidebar tab per artist using the exact Google Sheet tab name as the label.
- **FR-015**: Sidebar MUST be scrollable when the artist list exceeds visible height.
- **FR-016**: On mobile viewports, sidebar MUST use a hamburger overlay pattern to open and close navigation.
- **FR-017**: System MUST hide artists with zero evaluated albums from the sidebar.

#### Visual design & UX

- **FR-046**: System MUST provide a dark/light mode toggle with dark mode as the default.
- **FR-047**: System MUST use one global visual theme (no per-artist accent colors).
- **FR-048**: Charts and UI MUST avoid heavy dependencies incompatible with static GitHub Pages hosting.
- **FR-049**: Carousel and chart transitions MUST use subtle animations.

## Edge Cases

- **Artist with no evaluations**: Artist hidden from sidebar entirely.

## Related Success Criteria

- **SC-001**: Visitors can open the home page and reach any listed artist page in under 3 seconds on a typical mobile connection (4G) after GitHub Pages CDN warm-up.
- **SC-004**: Language toggle and theme toggle are fully operable via keyboard navigation.
- **SC-006**: 90% of UI strings visible on home and artist pages appear in the correct language after toggling EN/PT without page errors.
