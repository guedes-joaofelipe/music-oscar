# Evaluation Charts

Parent: [spec.md](spec.md)

## User Scenarios & Testing

### User Story 4 - Album Evaluation Charts (Priority: P1)

For the selected album, the visitor views a multi-evaluator radar chart and best/worst track bar charts driven by sheet votes.

**Why this priority**: Charts are the core analytical view of each album evaluation.

**Independent Test**: Select an album with full evaluator data and verify radar axes, toggles, and track bar counts match the live Google Sheet.

**Acceptance Scenarios**:

1. **Given** a selected album, **When** the radar chart renders, **Then** each numeric category from the Categories sheet appears as an axis on a fixed 1–5 scale with tick labels 1 through 5 visible on the chart.
2. **Given** category descriptions in the Categories sheet, **When** the radar chart renders, **Then** each axis label shows an information icon that reveals the description on hover or keyboard focus.
2. **Given** multiple evaluators, **When** the radar chart renders, **Then** all evaluators are shown by default as overlaid radars with distinct colors.
3. **Given** evaluator checkboxes, **When** the visitor toggles evaluators, **Then** only selected evaluators appear on the radar chart.
4. **Given** an evaluator has no score for a category on this album, **When** the radar renders, **Then** that axis is skipped for that evaluator (not zero-filled).
5. **Given** non-numeric categories (e.g. Melhor Faixa, Faixa Mais Fraca), **When** charts render, **Then** they never appear on the radar chart.
6. **Given** track votes in evaluator rating columns on Melhor Faixa / Faixa Mais Fraca rows (not Comentários columns), **When** bar charts render, **Then** each track name receives one vote; multiple tracks in one cell are split; matching is case-insensitive with normalized spacing.
7. **Given** no votes for best or worst tracks, **When** the bar chart area renders, **Then** a "No data" empty state is shown.
8. **Given** track votes exist, **When** bar charts render, **Then** all tracks with at least one vote are shown (no top-N cap).

## Functional Requirements

- **FR-031**: Radar chart MUST include all numeric categories as axes on a fixed 1–5 scale with visible scale tick labels (1, 2, 3, 4, 5).
- **FR-031a**: Each radar axis label MUST include an information icon when a category description exists in the Categories sheet; hovering or focusing the icon MUST show the description.
- **FR-032**: Radar chart MUST overlay multiple evaluators on one chart with distinct colors; all evaluators selected by default.
- **FR-033**: Radar chart MUST provide multi-select checkboxes to show/hide evaluators.
- **FR-034**: Radar chart MUST skip axes for categories where an evaluator has no score (not zero-fill).
- **FR-035**: Non-numeric categories MUST never appear on the radar chart.
- **FR-036**: Best-track and worst-track bar charts MUST count votes from evaluator **rating** columns on Melhor Faixa / Faixa Mais Fraca rows (e.g. `Jão`, `Ju Franchin`, `Bruno Couto` — not `Comentários …` columns). Artist sheet data MUST be loaded from the live Google Sheet export (xlsx), because the gviz CSV API omits text track names in those rating cells.
- **FR-037**: Multi-track cells MUST be split into separate votes per track name.
- **FR-038**: Track name matching MUST be case-insensitive with normalized whitespace.
- **FR-039**: Bar charts MUST list all tracks with at least one vote.
- **FR-040**: Bar charts MUST show a "No data" state when no votes exist.

## Edge Cases

- **Single evaluator on an album**: Radar still renders using available data.
- **Same track voted best and worst**: Appears on both bar charts.

## Related Success Criteria

- **SC-004**: Evaluator toggles on the radar chart are fully operable via keyboard navigation.
