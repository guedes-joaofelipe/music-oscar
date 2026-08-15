# Agents.md

## Project overview

This project uses a public Google Sheet as a live data source for a dashboard that visualizes ratings on music albums. Evaluators score albums on categories such as performance, cohesion, best track, worst track, and more. Values may be numeric (1–5) or text (track names).

The UI is bilingual (EN / PT), read-only, and loads all evaluation data from the sheet at runtime.

## Data source structure

A link to the public Google Sheet is in `config.yaml`. The sheet must stay public (no OAuth).

- **Categories** — evaluated categories and descriptions.
- **One sheet per artist** — tab name is the artist name shown in the app (e.g. `John Mayer`; no `Artist:` prefix). Each sheet contains album rows, evaluator rating columns, and paired comment columns.

## Runtime data loading

- **Categories** and **artist sheets** are loaded via the spreadsheet **xlsx export** (`export?format=xlsx`). The gviz CSV API omits text track names in rating columns for `Melhor Faixa` / `Faixa Mais Fraca`; xlsx includes them.
- Artist tab names are discovered from the workbook (all sheets except `Categories`).
- Evaluation data is **not** stored in the repo.

## Repository rules

- `config.yaml` is committed and holds the public Google Sheet URL.
- `data/images/` holds album cover JPEGs (`make fetch-covers`). The dashboard probes local covers before remote URLs.
- `data/metadata/` is reserved; no evaluation overrides are committed.
- Frontend lives in `src/css/` and `src/js/`; entry point is `index.html` at the repo root.
- Feature specs live under `.spec/dashboard/`.

## Local development

```bash
make serve   # python3 -m http.server 8080
```

Use `make fetch-covers` to populate `data/images/` from MusicBrainz / Cover Art Archive.

## GitHub Pages

- Deploy with the **Deploy GitHub Pages** workflow (`.github/workflows/deploy-pages.yml`).
- Automatic deploys run on pushes to **`main`**; use **workflow_dispatch** to redeploy manually from `main`.
- Pages source must be **GitHub Actions** in repo settings (not “Deploy from a branch”).
- `scripts/prepare-pages.mjs` copies `index.html`, `config.yaml`, `src/`, and `data/` into `public/`; root `.nojekyll` disables Jekyll processing.
