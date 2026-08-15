# Music Oscar

A read-only, bilingual dashboard for exploring personal music album evaluations. Data is synced live from a public Google Sheet at runtime.

## How to Run

```bash
make serve
```

Open [http://localhost:8080](http://localhost:8080). **Do not** open `index.html` via `file://` — the local server is required so `config.yaml`, sheet exports, and cover images can load.

## Configuration

`config.yaml` contains the public Google Sheet URL. The sheet must remain publicly viewable (no OAuth).

## Google Sheet layout

- **Categories** — one row per evaluation category (numeric vs text, descriptions for tooltips).
- **One tab per artist** — tab name is the artist label shown in the app (e.g. `John Mayer`). Each tab lists albums and evaluator columns (`Jão`, `Ju Franchin`, `Bruno Couto`, plus `Comentários …` pairs).

Best/worst track votes must live in the evaluator **rating** columns on `Melhor Faixa` / `Faixa Mais Fraca` rows, not only in comment cells.

## Album covers

Covers are stored under `data/images/<encoded-artist>/<encoded-album>.jpg` (paths use URL-encoded segments on disk). The app probes local files first, then MusicBrainz / Cover Art Archive, then a placeholder.

To download covers for all albums in the sheet:

```bash
make fetch-covers
```

## Project structure

| Path | Purpose |
|------|---------|
| `index.html` | App entry point |
| `src/css/`, `src/js/` | Styles and frontend modules |
| `config.yaml` | Google Sheet URL |
| `data/images/` | Album cover JPEGs (committed) |
| `scripts/fetch-covers.mjs` | Cover download script |
| `.spec/dashboard/` | Feature specifications |

## Deployment

Static site suitable for [GitHub Pages](https://docs.github.com/en/pages). The app uses hash routes (`#/`, `#/artist/…`) and fetches the Google Sheet and cover APIs at runtime.

### One-time GitHub setup

1. Push this repository to GitHub and set the default branch to **`main`**.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions** (not “Deploy from a branch”).
4. Push to **`main`** (or run the **Deploy GitHub Pages** workflow manually on the `main` branch).

The workflow runs only for the `main` branch. It builds `public/` via `scripts/prepare-pages.mjs` and deploys it. Your site will be published at:

- **Project site:** `https://<user>.github.io/<repo>/`
- **User/org site:** `https://<user>.github.io/` (only if the repo is named `<user>.github.io`)

### Local preview of the Pages bundle

```bash
make pages
python3 -m http.server 8080 --directory public
```

Ensure the Google Sheet stays public and that album covers are committed under `data/images/` (or rely on remote cover fallbacks).
