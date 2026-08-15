# Album Carousel

Parent: [spec.md](spec.md)

## User Scenarios & Testing

### User Story 3 - Album Carousel & Selection (Priority: P1)

The visitor browses albums in a horizontal carousel sorted by release year and selects an album to view details below.

**Why this priority**: Carousel is the primary entry point for per-album charts and comments.

**Independent Test**: Open an artist page, scroll the carousel horizontally, select an album, and confirm the evaluation section updates to that album.

**Acceptance Scenarios**:

1. **Given** an artist with evaluated albums, **When** the artist page loads, **Then** albums appear in the carousel sorted by release year (parsed from sheet album names) and the first album is selected by default.
2. **Given** the carousel is displayed, **When** the visitor scrolls horizontally, **Then** album covers and names are visible with subtle transition animation; the selected album tile is gently enlarged; all non-selected tiles share the same height (matching the tallest non-selected tile).
3. **Given** an album cover is not available locally, **When** the carousel renders, **Then** a runtime image URL is attempted from external sources and a fallback placeholder is shown if all sources fail.
4. **Given** a manual image exists at `data/images/<artist>/<album>.jpg`, **When** the carousel renders, **Then** the local file is used instead of any remote URL.
5. **Given** the visitor selects a different album in the carousel, **When** selection changes, **Then** the evaluation grid and comments section update to the selected album (KPI cards do not change).

## Functional Requirements

- **FR-024**: Carousel MUST sort albums by release year parsed from album names (e.g. "Room for Squares (2001)").
- **FR-025**: Carousel MUST select the first album (by sort order) on initial artist page load.
- **FR-026**: Carousel MUST support horizontal scroll interaction.
- **FR-027**: System MUST use runtime URLs for cover art from external sources when no local image exists.
- **FR-028**: System MUST prefer local images at `data/images/<artist>/<album>.jpg` over any remote URL when the file exists.
- **FR-029**: System MUST show a fallback placeholder when cover art cannot be resolved.
- **FR-030**: Carousel MUST show thumbnail-sized covers only; there MUST NOT be a separate large cover below the carousel.
- **FR-031**: The selected carousel item MUST gently enlarge the full tile (container, cover, and label) with transition to indicate the active album.

## Edge Cases

- **Album name without parseable year**: Year sort falls back to end of list or sheet order with a documented fallback in processing warnings.
- **Cover art fetch failure at runtime**: Placeholder image shown; carousel remains usable.

## Related Success Criteria

- **SC-002**: At least 80% of evaluated albums display a cover image (local or remote); remainder show an acceptable placeholder without breaking layout.
- **SC-004**: Carousel is fully operable via keyboard navigation (Tab, Enter/Space, arrow keys where applicable).
