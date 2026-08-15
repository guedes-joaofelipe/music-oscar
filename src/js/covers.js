const coverCache = new Map();

/** Single-encoded segment — matches on-disk paths from `make fetch-covers`. */
function slugPath(value) {
  return encodeURIComponent(String(value).replace(/\//g, "-"));
}

/**
 * Browser URL for a stored cover file. Storage dirs use slugPath segments, so
 * request paths must be encoded again for HTTP servers that decode %20 in URLs.
 */
function localCoverUrl(artistSheetName, albumRawName) {
  const artist = slugPath(artistSheetName);
  const album = slugPath(albumRawName);
  return `data/images/${encodeURIComponent(artist)}/${encodeURIComponent(album)}.jpg`;
}

function legacyArtistSheetNames(artistSheetName) {
  const stripped = artistSheetName.replace(/^Artist:\s*/i, "").trim();
  const names = [artistSheetName];
  if (stripped !== artistSheetName) names.push(stripped);
  if (!/^Artist:\s*/i.test(artistSheetName)) names.push(`Artist: ${stripped}`);
  return names;
}

function localCoverCandidates(artistSheetName, albumRawName) {
  return legacyArtistSheetNames(artistSheetName).map((name) =>
    localCoverUrl(name, albumRawName)
  );
}

function placeholderSvg() {
  return "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect fill="#242836" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8b92a5" font-family="sans-serif" font-size="14">No cover</text></svg>'
  );
}

function artistDisplayForSearch(artistSheetName) {
  return artistSheetName.replace(/^Artist:\s*/i, "").trim();
}

function albumSearchQueries(artist, albumName, albumRawName) {
  const queries = [
    `release:"${albumName}" AND artist:"${artist}"`,
    albumRawName ? `release:"${albumRawName}" AND artist:"${artist}"` : null,
    `release:"${albumName}"`,
  ];

  const shortName = albumName.split(/[!]/)[0].trim();
  if (shortName && shortName !== albumName) {
    queries.push(`release:"${shortName}" AND artist:"${artist}"`);
  }

  if (/trio/i.test(albumName)) {
    queries.push(`release:"Try!" AND artist:"John Mayer Trio"`);
    queries.push(`release:"Try!" AND artist:"${artist}"`);
  }

  return queries.filter(Boolean);
}

async function probeCoverUrl(url) {
  const response = await fetch(url, {
    method: "GET",
    headers: { "User-Agent": "OscarMusic/1.0 (music-oscar-dashboard)" },
  });
  const type = response.headers.get("content-type") || "";
  if (response.ok && type.includes("image")) return url;
  return null;
}

async function probeLocalImage(url) {
  const cacheKey = `local-probe::${url}`;
  if (coverCache.has(cacheKey)) return coverCache.get(cacheKey);

  let found = false;
  try {
    const head = await fetch(url, { method: "HEAD" });
    found = head.ok;
  } catch {
    found = false;
  }

  if (!found) {
    try {
      const get = await fetch(url, { method: "GET" });
      const type = get.headers.get("content-type") || "";
      found = get.ok && type.includes("image");
    } catch {
      found = false;
    }
  }

  coverCache.set(cacheKey, found);
  return found;
}

async function resolveLocalCoverUrl(artistSheetName, albumRawName) {
  const cacheKey = `${artistSheetName}::${albumRawName}::local`;
  if (coverCache.has(cacheKey)) return coverCache.get(cacheKey);

  for (const url of localCoverCandidates(artistSheetName, albumRawName)) {
    if (await probeLocalImage(url)) {
      coverCache.set(cacheKey, url);
      return url;
    }
  }

  coverCache.set(cacheKey, null);
  return null;
}

async function fetchMusicBrainzCover(artistSheetName, albumName, albumRawName) {
  const artist = artistDisplayForSearch(artistSheetName);
  const queries = albumSearchQueries(artist, albumName, albumRawName);

  for (const query of queries) {
    const url = `https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(query)}&fmt=json`;
    const response = await fetch(url, {
      headers: { "User-Agent": "OscarMusic/1.0 (music-oscar-dashboard)" },
    });
    if (!response.ok) continue;
    const data = await response.json();
    for (const release of data.releases?.slice(0, 8) || []) {
      if (!release?.id) continue;
      const coverUrl = await probeCoverUrl(
        `https://coverartarchive.org/release/${release.id}/front-500`
      );
      if (coverUrl) return coverUrl;

      const groupId = release["release-group"]?.id;
      if (groupId) {
        const groupUrl = await probeCoverUrl(
          `https://coverartarchive.org/release-group/${groupId}/front-500`
        );
        if (groupUrl) return groupUrl;
      }
    }
  }
  return null;
}

async function resolveRemoteCoverUrl(artistSheetName, album) {
  const key = `${artistSheetName}::${album.rawName}`;
  const remoteKey = `${key}::remote`;
  if (coverCache.has(remoteKey)) return coverCache.get(remoteKey);

  let remote = null;
  try {
    remote = await fetchMusicBrainzCover(artistSheetName, album.name, album.rawName);
  } catch {
    remote = null;
  }

  coverCache.set(remoteKey, remote);
  return remote;
}

async function applyCoverToImg(img, artistSheetName, album) {
  const showPlaceholder = () => {
    img.src = placeholderSvg();
    img.onerror = null;
  };

  const local = await resolveLocalCoverUrl(artistSheetName, album.rawName);
  if (local) {
    img.onerror = async () => {
      img.onerror = null;
      const remote = await resolveRemoteCoverUrl(artistSheetName, album);
      if (remote) {
        img.src = remote;
        img.onerror = showPlaceholder;
      } else {
        showPlaceholder();
      }
    };
    img.src = local;
    return;
  }

  const remote = await resolveRemoteCoverUrl(artistSheetName, album);
  if (remote) {
    img.src = remote;
    img.onerror = showPlaceholder;
  } else {
    showPlaceholder();
  }
}

window.Covers = {
  applyCoverToImg,
  localCoverUrl,
  placeholderSvg,
  slugPath,
};
