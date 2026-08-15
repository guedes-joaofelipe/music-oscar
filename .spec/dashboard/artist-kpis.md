# Artist KPIs

Parent: [spec.md](spec.md)

## User Scenarios & Testing

### User Story 2 - Artist KPIs (Priority: P1)

On an artist page, the visitor sees four KPI cards at the top: Best Album, Worst Album, album count, and evaluator count.

**Why this priority**: KPIs summarize the artist evaluation at a glance and validate that data processing is correct.

**Independent Test**: Navigate to an artist with known sheet data and verify KPI values match manual calculation from the live Google Sheet.

**Acceptance Scenarios**:

1. **Given** an artist with multiple evaluated albums, **When** the artist page loads, **Then** Best Album and Worst Album cards show cover thumbnail, album name, and computed average rating based on the defined average-rating formula.
2. **Given** two albums share the same highest average rating, **When** KPIs render, **Then** both albums are shown as Best Album with their average rating displayed.
3. **Given** two albums share the same lowest average rating, **When** KPIs render, **Then** both albums are shown as Worst Album with their average rating displayed.
4. **Given** an evaluator did not rate a specific album, **When** averages are computed, **Then** that evaluator is excluded from that album's average.
5. **Given** an artist sheet, **When** #Albums is displayed, **Then** it counts albums with at least one evaluation from any evaluator.
6. **Given** an artist sheet with rating columns, **When** #Evaluators is displayed, **Then** it counts every column that represents an evaluator rating (not comment-only columns).

## Functional Requirements

- **FR-018**: System MUST compute album average rating using all numeric categories from the Categories sheet.
- **FR-019**: For each album, system MUST compute each evaluator's mean score across numeric categories, then mean those evaluator means (excluding evaluators with no ratings for that album).
- **FR-020**: Best Album and Worst Album KPI cards MUST display cover thumbnail, album name, and average rating (numeric, up to 2 decimal places on the 1–5 scale).
- **FR-021**: Best/Worst Album KPI cards MUST NOT navigate or change carousel selection when clicked.
- **FR-022**: #Albums MUST count albums with at least one evaluation from any evaluator (live albums and compilations use the same rules as studio albums).
- **FR-023**: #Evaluators MUST count all evaluator rating columns on the artist sheet and display only the numeric count (no avatars).

## Edge Cases

- **Tied best/worst albums**: Show all tied albums on the KPI card.
- **Single evaluator on an album**: Album remains valid; KPIs still render using available data.
- **Evaluator with rating column but zero album ratings**: Still counted in #Evaluators.

## Related Success Criteria

- **SC-003**: Computed Best/Worst album and average ratings match manual verification against the live public Google Sheet for 100% of albums in a test artist tab.
