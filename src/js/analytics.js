function albumAverageRating(album, numericCategories, evaluatorNames) {
  const evaluatorMeans = [];

  for (const ev of evaluatorNames) {
    const evData = album.evaluations[ev];
    if (!evData) continue;
    const scores = numericCategories
      .map((cat) => evData[cat])
      .filter((v) => typeof v === "number" && Number.isFinite(v));
    if (scores.length === 0) continue;
    evaluatorMeans.push(scores.reduce((a, b) => a + b, 0) / scores.length);
  }

  if (evaluatorMeans.length === 0) return null;
  return evaluatorMeans.reduce((a, b) => a + b, 0) / evaluatorMeans.length;
}

function computeArtistKpis(artist) {
  const { albums, evaluators, numericCategories } = artist;
  const evaluatorNames = evaluators.map((e) => e.name);

  const withAvg = albums.map((album) => ({
    album,
    avg: albumAverageRating(album, numericCategories, evaluatorNames),
  }));

  const rated = withAvg.filter((x) => x.avg !== null);

  if (rated.length === 0) {
    return {
      bestAlbums: [],
      worstAlbums: [],
      albumCount: albums.length,
      evaluatorCount: evaluators.length,
    };
  }

  const maxAvg = Math.max(...rated.map((x) => x.avg));
  const minAvg = Math.min(...rated.map((x) => x.avg));

  return {
    bestAlbums: rated.filter((x) => x.avg === maxAvg).map((x) => ({ album: x.album, avg: x.avg })),
    worstAlbums: rated.filter((x) => x.avg === minAvg).map((x) => ({ album: x.album, avg: x.avg })),
    albumCount: albums.length,
    evaluatorCount: evaluators.length,
  };
}

function normalizeTrackName(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function splitTrackNames(value) {
  return value
    .split(/[/|,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function aggregateTrackVotes(album, category, evaluatorNames) {
  const votes = new Map();

  for (const ev of evaluatorNames) {
    const evData = album.evaluations[ev];
    if (!evData || !evData[category]) continue;
    const raw = String(evData[category]);
    const tracks = splitTrackNames(raw);
    for (const track of tracks) {
      const key = normalizeTrackName(track);
      const display = track.trim();
      if (!votes.has(key)) votes.set(key, { display, count: 0 });
      votes.get(key).count += 1;
    }
  }

  return [...votes.values()].sort((a, b) => b.count - a.count || a.display.localeCompare(b.display));
}

function sortAlbums(albums) {
  return [...albums].sort((a, b) => {
    if (a.year !== null && b.year !== null) return a.year - b.year;
    if (a.year !== null) return -1;
    if (b.year !== null) return 1;
    return a.sheetOrder - b.sheetOrder;
  });
}

function albumCategoryRating(album, category, evaluatorNames) {
  const scores = [];
  for (const ev of evaluatorNames) {
    const val = album.evaluations[ev]?.[category];
    if (typeof val === "number" && Number.isFinite(val)) scores.push(val);
  }
  if (scores.length === 0) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

function albumsByAverageRating(artist, category = null) {
  const { albums, evaluators, numericCategories } = artist;
  const evaluatorNames = evaluators.map((e) => e.name);

  return albums
    .map((album) => ({
      album,
      avg: category
        ? albumCategoryRating(album, category, evaluatorNames)
        : albumAverageRating(album, numericCategories, evaluatorNames),
    }))
    .filter((x) => x.avg !== null)
    .sort((a, b) => b.avg - a.avg || a.album.rawName.localeCompare(b.album.rawName));
}

window.Analytics = {
  albumAverageRating,
  albumCategoryRating,
  computeArtistKpis,
  albumsByAverageRating,
  aggregateTrackVotes,
  sortAlbums,
  normalizeTrackName,
  splitTrackNames,
};
