# Agents.md

# Project Overview

This project uses a public Google Sheet as a live data source to create a dashboard that visualizes ratings on music albums. These ratings are input by users who listen to an artist album and evaluate it under a few categories, such as: performance, best track, worst track, etc. Evaluations might be numbers or texts.

# Data Source Structure

A link to the public google sheet is available in `config.yaml`. The dashboard fetches sheet data live at runtime (no OAuth; sheet must remain public).

The google sheet structure is as follow:

- One sheet named "Categories" with the evaluated categories
- One sheet for each artist, containing the users' evaluations and albums

# Rules

- `config.yaml` is committed to the repository and holds the public Google Sheet URL for live sync.
- Evaluation data is not stored in the repo; `data/` holds album images and metadata overrides only.