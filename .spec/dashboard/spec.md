# Feature Specification: Oscar Music Dashboard

**Feature Branch**: `001-dashboard`

**Created**: 2026-08-15

**Status**: Draft

**Input**: Read-only bilingual dashboard deployed on GitHub Pages for friends to explore music album evaluations synced live from a public Google Sheet.

## Spec Index

This feature is split into focused spec files. Read all before implementing.

| Document | Scope |
|----------|--------|
| [data-pipeline.md](data-pipeline.md) | Live sheet sync, `config.yaml`, deployment constraints, errors |
| [navigation-and-shell.md](navigation-and-shell.md) | Home page, sidebar, i18n, theme toggle |
| [artist-kpis.md](artist-kpis.md) | Best/Worst album, album count, evaluator count, album-rating bar chart |
| [album-carousel.md](album-carousel.md) | Horizontal carousel, cover art, album selection |
| [evaluation-charts.md](evaluation-charts.md) | Radar chart, best/worst track bar charts |
| [comments.md](comments.md) | Per-album threaded comments |

## Key Entities

- **Artist**: Represents a Google Sheet tab (exact tab name). Has zero or more evaluated albums. Hidden from navigation if no evaluations exist.
- **Category**: Defined in the Categories sheet. Attributes: name, type (numeric vs text). Drives radar axes and average-rating inclusion.
- **Album**: Parsed from sheet rows (name + release year from parentheses). Has cover image reference, evaluations, track votes, and comments.
- **Evaluator**: Identified by a rating column on an artist sheet (header name as-is, e.g. "AvaliaJÃO", "JUlgamento"). May have paired comment columns. Provides per-category scores, track picks, and text comments per album.
- **Evaluation**: Per album + evaluator + category. Numeric (1–5) or text (track names, comments). Missing values excluded from averages.
- **Track vote**: Normalized track name aggregated from Melhor Faixa / Faixa Mais Fraca cells for bar charts.
- **Comment**: Text from Qualidade Geral or comment columns, tied to album + evaluator, ordered and threaded in UI.

## Success Criteria

- **SC-001**: Visitors can open the home page and reach any listed artist page in under 3 seconds on a typical mobile connection (4G) after GitHub Pages CDN warm-up.
- **SC-002**: At least 80% of evaluated albums display a cover image (local or remote); remainder show an acceptable placeholder without breaking layout.
- **SC-003**: Computed Best/Worst album and average ratings match manual verification against the live public Google Sheet for 100% of albums in a test artist tab.
- **SC-004**: Carousel, evaluator toggles on the radar chart, language toggle, and theme toggle are fully operable via keyboard navigation (Tab, Enter/Space, arrow keys where applicable).
- **SC-005**: Adding a new artist tab, category, or evaluator column to the Google Sheet updates the dashboard on the next page load without code changes or repository updates.
- **SC-006**: 90% of UI strings visible on home and artist pages appear in the correct language after toggling EN/PT without page errors.

## Assumptions

- Google Sheet is **public** (viewable without authentication); the dashboard fetches it live at runtime — no OAuth and no manual export workflow.
- Google Sheet structure follows AGENTS.md: one "Categories" tab plus one tab per artist with album rows grouped by album name and category rows beneath each album header.
- Evaluator rating columns are identifiable as paired rating + optional comment columns in the live sheet response.
- Album release years are embedded in album names as `(YYYY)` and parseable for sort order.
- External cover-art sources (MusicBrainz Cover Art Archive, Wikipedia, or similar) are reachable at runtime from the visitor's browser; no API keys required for v1.
- GitHub Pages serves the site from the repository's configured branch/path; repository owner configures Pages settings separately.
- `config.yaml` is committed to the repository and holds the public Google Sheet URL used for live sync.
- Friends access the dashboard via the public GitHub Pages URL; no login or access control in v1.
- Data volume is modest (handful of artists, tens of albums per artist) — no pagination required beyond carousel scroll and sidebar scroll.
- Portuguese and English UI strings are maintained in a static i18n map bundled with the site.
- `data/` holds album images and metadata overrides only; evaluation data is not committed to the repository.

## Out of Scope (v1)

- OAuth or authenticated Google API access (sheet must remain public)
- Editing ratings or comments from the dashboard
- User accounts or authentication
- Per-artist theming or branding
- Tracklists from external APIs (only sheet votes)
- Analytics or visitor tracking
