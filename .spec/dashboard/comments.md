# Album Comments

Parent: [spec.md](spec.md)

## User Scenarios & Testing

### User Story 5 - Album Comments (Priority: P2)

For the selected album, the visitor reads evaluator comments in a threaded layout with truncation.

**Why this priority**: Comments add qualitative context to numeric scores but depend on album selection from the carousel.

**Independent Test**: Select an album with comments in rating and dedicated comment columns; verify threaded display, truncation, and sort order.

**Acceptance Scenarios**:

1. **Given** a selected album, **When** the comments section loads, **Then** only comments for that album are shown (not other albums by the artist).
2. **Given** comments in Qualidade Geral rows and dedicated comment columns, **When** comments render, **Then** both sources are included.
3. **Given** comments from multiple evaluators, **When** the section renders, **Then** comments are ordered by evaluator name (column header as-is).
4. **Given** a long comment, **When** it is displayed, **Then** text is truncated with a "Read more" control to expand full content.
5. **Given** a threaded layout, **When** comments render, **Then** each evaluator's contributions are visually grouped as a thread.

## Functional Requirements

- **FR-041**: Comments section MUST show only comments for the currently selected album.
- **FR-042**: Comments MUST include text from Qualidade Geral rows and dedicated comment columns for each evaluator.
- **FR-043**: Comments MUST be displayed in a threaded layout grouped by evaluator.
- **FR-044**: Long comments MUST be truncated with a "Read more" expansion control.
- **FR-045**: Comments MUST be ordered by evaluator name (column header as stored in sheet).

## Edge Cases

- **Empty comment cells**: Evaluator thread omitted or shown with no text entry (no error).
