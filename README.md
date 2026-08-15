# Oscar Music

A read-only dashboard for exploring personal music album evaluations, synced live from a public Google Sheet.

## How to Run

```bash
make serve
```

Open [http://localhost:8080](http://localhost:8080) and use `index.html` at the site root.

## Configuration

`config.yaml` contains the public Google Sheet URL. The sheet must remain publicly viewable.

## Project Structure

- `index.html` — app entry point
- `css/`, `js/` — static frontend
- `config.yaml` — Google Sheet link
- `data/images/` — optional local album cover overrides
- `.spec/dashboard/` — feature specifications
