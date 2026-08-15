# Data Pipeline & Deployment

Parent: [spec.md](spec.md)

## User Scenarios & Testing

No standalone user-facing journey — this slice enables all other dashboard features.

**Independent Test**: Open the deployed site with a known public sheet in `config.yaml`; verify artists, categories, evaluators, and albums match the live sheet. Edit a cell in the sheet, reload the page, and confirm the dashboard reflects the change.

**Acceptance Scenarios**:

1. **Given** a public Google Sheet URL in `config.yaml`, **When** a visitor opens the site, **Then** evaluation data is fetched live from the sheet and parsed into artists (excluding "Categories"), categories from the Categories tab, and per-artist evaluations.
2. **Given** a new artist tab or evaluator column in the live sheet, **When** the visitor reloads the page, **Then** the dashboard reflects the change without code modifications or repository updates.
3. **Given** the sheet fetch fails, **When** a visitor opens the site, **Then** a dedicated error page is shown (not a partial render with missing data).
4. **Given** an invalid numeric cell in the sheet, **When** data is parsed, **Then** a warning is surfaced and the invalid value is excluded from averages.
5. **Given** the sheet is loading, **When** the visitor waits on any page, **Then** a visible loading state is shown until data is ready or an error is displayed.

## Functional Requirements

#### Deployment & access

- **FR-001**: System MUST be deployable as a static site on GitHub Pages from the user's personal GitHub account.
- **FR-002**: System MUST be read-only; visitors cannot edit evaluations in the dashboard.
- **FR-003**: System MUST target the owner and friends as the primary audience (no authentication required for v1).

#### Live Google Sheets sync

- **FR-004**: System MUST fetch evaluation data live from the public Google Sheet URL in `config.yaml` at runtime (no manual export workflow).
- **FR-005**: System MUST NOT require OAuth or API keys for sheet access; the sheet MUST remain publicly viewable.
- **FR-006**: System MUST derive the artist list solely from Google Sheet tabs, excluding the "Categories" tab.
- **FR-007**: System MUST derive category names and numeric/text classification from the "Categories" sheet tab.
- **FR-008**: System MUST adapt automatically when new artists, categories, or evaluator columns appear in the live sheet without requiring code changes.
- **FR-009**: System MUST store album images in `data/images/<artist>/` and overrides in `data/metadata/`; evaluation data MUST NOT be committed to the repository.
- **FR-010**: System MUST commit `config.yaml`, images, and metadata overrides to the repository; live sheet data is fetched at runtime only.
- **FR-052**: System MUST refresh sheet data on each full page load and when navigating between home and artist views.
- **FR-053**: System MUST show a visible loading state while sheet data is being fetched.
- **FR-054**: System MUST read the spreadsheet URL from the committed `config.yaml` file bundled with the static site.

#### Errors & validation

- **FR-050**: System MUST show a dedicated error page when the sheet cannot be fetched or parsed.
- **FR-051**: System MUST surface a warning when invalid numeric values are encountered during data parsing.

## Edge Cases

- **Sheet fetch failure** (network, rate limit, sheet unpublished): Full error page shown (not partial render).
- **Invalid numeric cell in sheet**: Parser shows a warning; invalid value excluded from averages.
- **New sheet tab (artist), category row, or evaluator column**: App adapts automatically on next page load without code changes.
- **Album name without parseable year**: Year sort falls back to end of list or sheet order with a documented fallback in parsing warnings.
- **Slow sheet response**: Loading state remains visible until data arrives or error page is shown.
- **Sheet made private**: Fetch fails; error page explains that the sheet must be public.

## Related Success Criteria

- **SC-005**: Adding a new artist tab, category, or evaluator column to the Google Sheet updates the dashboard on the next page load without code changes or repository updates.
