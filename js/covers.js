const coverCache = new Map();

function slugPath(value) {
  return encodeURIComponent(value.replace(/\//g, "-"));
}

function localCoverPath(artistSheetName, albumRawName) {
  return `data/images/${slugPath(artistSheetName)}/${slugPath(albumRawName)}.jpg`;
}

function placeholderSvg() {
  return "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect fill="#242836" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8b92a5" font-family="sans-serif" font-size="14">No cover</text></svg>'
  );
}

function artistDisplayForSearch(sheetName) {
  return sheetName.replace(/^Artist:\s*/i, "").trim();
}

async function fetchMusicBrainzCover(artistSheetName, albumName) {
  const artist = artistDisplayForSearch(artistSheetName);
  const query = `release:"${albumName}" AND artist:"${artist}"`;
  const url = `https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(query)}&fmt=json`;
  const response = await fetch(url, {
    headers: { "User-Agent": "OscarMusic/1.0 (music-oscar-dashboard)" },
  });
  if (!response.ok) return null;
  const data = await response.json();
  const release = data.releases?.[0];
  if (!release?.id) return null;
  return `https://coverartarchive.org/release/${release.id}/front-500`;
}

async function resolveCoverUrl(artistSheetName, album) {
  const key = `${artistSheetName}::${album.rawName}`;
  if (coverCache.has(key)) return coverCache.get(key);

  const local = localCoverPath(artistSheetName, album.rawName);
  try {
    const head = await fetch(local, { method: "HEAD" });
    if (head.ok) {
      coverCache.set(key, local);
      return local;
    }
  } catch {
    /* local missing */
  }

  try {
    const remote = await fetchMusicBrainzCover(artistSheetName, album.name);
    if (remote) {
      coverCache.set(key, remote);
      return remote;
    }
  } catch {
    /* remote failed */
  }

  const placeholder = placeholderSvg();
  coverCache.set(key, placeholder);
  return placeholder;
}

function applyCoverToImg(img, url) {
  img.src = url;
  img.onerror = () => {
    img.src = placeholderSvg();
    img.onerror = null;
  };
}

window.Covers = {
  resolveCoverUrl,
  applyCoverToImg,
  localCoverPath,
  placeholderSvg,
  slugPath,
};
