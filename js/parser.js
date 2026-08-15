function cellValue(cell) {
  return window.SheetsAPI.cellValue(cell);
}

function isTextCategory(name) {
  return window.SheetsAPI.TEXT_CATEGORY_NAMES.has(name);
}

function isCommentColumn(label) {
  if (!label) return false;
  return /^Comentários?\s/i.test(label) || label.toLowerCase().startsWith("comentários");
}

function parseCategoriesTable(table) {
  const categories = [];
  for (const row of table.rows) {
    const name = cellValue(row.c[0]);
    if (!name || name === "Categoria") continue;
    const isText = isTextCategory(name);
    categories.push({
      name,
      type: isText ? "text" : "numeric",
    });
  }
  return categories;
}

function parseAlbumName(raw) {
  const match = String(raw).match(/^(.+?)\s*\((\d{4})\)\s*$/);
  if (match) {
    return { name: match[1].trim(), year: parseInt(match[2], 10), raw };
  }
  return { name: String(raw).trim(), year: null, raw };
}

function columnHeader(col) {
  return (col.label || "").trim();
}

function isSpuriousColumnHeader(label) {
  // gviz uses A, B, … AA as id when the sheet cell has no header
  return /^[A-Z]{1,3}$/.test(label);
}

function looksLikeTrackList(text) {
  const t = text.trim();
  if (!t || t.length > 120) return false;
  if (/[/|,;]/.test(t)) {
    const parts = t.split(/[/|,;]+/).map((s) => s.trim()).filter(Boolean);
    return (
      parts.length >= 2 &&
      parts.every((p) => p.length <= 50 && p.split(/\s+/).length <= 5 && !/[.!?]/.test(p))
    );
  }
  if (t.length <= 45 && !/[.!?]/.test(t) && t.split(/\s+/).length <= 4) {
    return true;
  }
  return false;
}

function setTrackVote(evaluations, evaluator, category, text) {
  const value = text.trim();
  if (!value) return;
  if (!evaluations[evaluator]) evaluations[evaluator] = {};
  const existing = evaluations[evaluator][category];
  evaluations[evaluator][category] = existing ? `${existing}, ${value}` : value;
}

function parseArtistTable(table, categories, warnings) {
  const cols = table.cols.map(columnHeader);
  const evaluators = [];
  for (let i = 0; i < cols.length; i++) {
    const label = cols[i];
    if (
      !label ||
      label === "Álbum" ||
      label === "Categoria" ||
      isCommentColumn(label) ||
      isSpuriousColumnHeader(label)
    ) {
      continue;
    }
    const commentLabel = cols[i + 1];
    const hasCommentPair = isCommentColumn(commentLabel);
    evaluators.push({
      name: label,
      ratingIndex: i,
      commentIndex: hasCommentPair ? i + 1 : null,
    });
  }

  const albums = [];
  let current = null;

  for (const row of table.rows) {
    const albumCell = cellValue(row.c[0]);
    const category = cellValue(row.c[1]);
    if (!category) continue;

    if (albumCell) {
      const parsed = parseAlbumName(albumCell);
      if (!parsed.year) {
        warnings.push(`Album "${albumCell}" has no parseable year; sorted by sheet order.`);
      }
      current = {
        rawName: parsed.raw,
        name: parsed.name,
        year: parsed.year,
        sheetOrder: albums.length,
        evaluations: {},
        comments: [],
      };
      albums.push(current);
    }

    if (!current) continue;

    const catMeta = categories.find((c) => c.name === category);
    const isTextCat = catMeta?.type === "text" || isTextCategory(category);

    for (const ev of evaluators) {
      const ratingVal = cellValue(row.c[ev.ratingIndex]);
      const commentVal = ev.commentIndex ? cellValue(row.c[ev.commentIndex]) : null;

      if (isTextCat) {
        if (typeof ratingVal === "string" && ratingVal.trim()) {
          setTrackVote(current.evaluations, ev.name, category, ratingVal);
        }
        if (commentVal && String(commentVal).trim()) {
          const commentText = String(commentVal).trim();
          if (looksLikeTrackList(commentText)) {
            setTrackVote(current.evaluations, ev.name, category, commentText);
          }
        }
      } else if (ratingVal !== null && ratingVal !== undefined && ratingVal !== "") {
        const num = Number(ratingVal);
        if (Number.isFinite(num) && num >= 1 && num <= 5) {
          if (!current.evaluations[ev.name]) current.evaluations[ev.name] = {};
          current.evaluations[ev.name][category] = num;
        } else {
          warnings.push(`Invalid numeric value "${ratingVal}" for ${category} (${ev.name}).`);
        }
      }

      const commentSources = [];
      if (category === "Qualidade Geral" && typeof ratingVal === "string" && ratingVal.trim().length > 20) {
        commentSources.push({ source: category, text: ratingVal.trim() });
      }
      if (commentVal && String(commentVal).trim()) {
        const commentText = String(commentVal).trim();
        const isTrackVoteComment = isTextCat && looksLikeTrackList(commentText);
        if (!isTrackVoteComment) {
          commentSources.push({
            source: ev.commentIndex ? cols[ev.commentIndex] : "Comment",
            text: commentText,
          });
        }
      }

      for (const src of commentSources) {
        current.comments.push({
          evaluator: ev.name,
          source: src.source,
          text: src.text,
        });
      }
    }
  }

  const evaluatedAlbums = albums.filter((album) => {
    return Object.keys(album.evaluations).some((ev) => Object.keys(album.evaluations[ev]).length > 0);
  });

  return { evaluators, albums: evaluatedAlbums };
}

function parseAllData(categoriesTable, artistSheetNames, artistTables, warnings) {
  const categories = parseCategoriesTable(categoriesTable);
  const numericCategories = categories.filter((c) => c.type === "numeric").map((c) => c.name);
  const artists = {};

  for (const sheetName of artistSheetNames) {
    const table = artistTables[sheetName];
    if (!table) continue;
    const { evaluators, albums } = parseArtistTable(table, categories, warnings);
    if (albums.length === 0) continue;
    artists[sheetName] = {
      sheetName,
      evaluators,
      albums,
      numericCategories,
    };
  }

  return { categories, artists };
}

window.Parser = { parseAllData, parseAlbumName, isCommentColumn };
