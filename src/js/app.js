(function () {
  const state = {
    lang: localStorage.getItem("oscar-lang") || "en",
    theme: localStorage.getItem("oscar-theme") || "dark",
    data: null,
    warnings: [],
    selectedAlbumIndex: 0,
    selectedEvaluators: new Set(),
    albumRatingCategory: "",
    albumRatingArtist: null,
    loading: false,
    lastRouteArtist: undefined,
  };

  const els = {
    loading: document.getElementById("loading-screen"),
    loadingText: document.getElementById("loading-text"),
    error: document.getElementById("error-screen"),
    errorTitle: document.getElementById("error-title"),
    errorMessage: document.getElementById("error-message"),
    errorRetry: document.getElementById("error-retry"),
    app: document.getElementById("app"),
    sidebar: document.getElementById("sidebar"),
    backdrop: document.getElementById("sidebar-backdrop"),
    menuToggle: document.getElementById("menu-toggle"),
    artistNav: document.getElementById("artist-nav"),
    topbarBrand: document.getElementById("topbar-brand"),
    langToggle: document.getElementById("lang-toggle"),
    themeToggle: document.getElementById("theme-toggle"),
    warnings: document.getElementById("warnings"),
    viewHome: document.getElementById("view-home"),
    viewArtist: document.getElementById("view-artist"),
    main: document.getElementById("main"),
  };

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme === "light" ? "light" : "dark");
    localStorage.setItem("oscar-theme", state.theme);
  }

  function applyLangUi() {
    const title = t("siteTitle", state.lang);
    document.title = title;
    els.topbarBrand.textContent = title;
    els.langToggle.textContent = state.lang === "en" ? "PT" : "EN";
    els.langToggle.setAttribute("aria-label", t("toggleLang", state.lang));
    els.loadingText.textContent = t("loading", state.lang);
    els.errorTitle.textContent = t("errorTitle", state.lang);
    els.errorRetry.textContent = t("retry", state.lang);
  }

  function showLoading() {
    state.loading = true;
    els.loading.hidden = false;
    els.error.hidden = true;
    els.app.hidden = true;
  }

  function showError(message) {
    state.loading = false;
    els.loading.hidden = true;
    els.error.hidden = false;
    els.app.hidden = true;
    els.errorMessage.textContent = message;
  }

  function showApp() {
    state.loading = false;
    els.loading.hidden = true;
    els.error.hidden = true;
    els.app.hidden = false;
  }

  function closeSidebar() {
    els.sidebar.classList.remove("open");
    els.backdrop.hidden = true;
    els.menuToggle.setAttribute("aria-expanded", "false");
    els.menuToggle.setAttribute("aria-label", t("openNav", state.lang));
  }

  function openSidebar() {
    els.sidebar.classList.add("open");
    els.backdrop.hidden = false;
    els.menuToggle.setAttribute("aria-expanded", "true");
    els.menuToggle.setAttribute("aria-label", t("closeNav", state.lang));
  }

  function renderWarnings() {
    if (!state.warnings.length) {
      els.warnings.hidden = true;
      return;
    }
    els.warnings.hidden = false;
    const unique = [...new Set(state.warnings)].slice(0, 8);
    els.warnings.textContent = `${t("warningPrefix", state.lang)} ${unique.join("; ")}`;
  }

  function renderNav(activeSheet) {
    els.artistNav.innerHTML = "";
    const artists = Object.keys(state.data.artists).sort();
    for (const sheetName of artists) {
      const link = document.createElement("a");
      link.className = "nav-link";
      link.href = `#/artist/${encodeURIComponent(sheetName)}`;
      link.textContent = sheetName;
      if (sheetName === activeSheet) link.classList.add("active");
      link.addEventListener("click", () => closeSidebar());
      els.artistNav.appendChild(link);
    }
  }

  function globalStats() {
    let albums = 0;
    let evaluators = 0;
    const artistNames = Object.keys(state.data.artists);
    for (const name of artistNames) {
      const a = state.data.artists[name];
      albums += a.albums.length;
      evaluators = Math.max(evaluators, a.evaluators.length);
    }
    return { artists: artistNames.length, albums, evaluators };
  }

  function renderHome() {
    els.viewHome.hidden = false;
    els.viewArtist.hidden = true;
    const stats = globalStats();
    els.viewHome.innerHTML = `
      <section class="hero">
        <h1>${t("siteTitle", state.lang)}</h1>
        <p>${t("homeIntro", state.lang)}</p>
        <div class="hero-stats">
          <div class="hero-stat"><strong>${stats.artists}</strong><span>${t("homeArtists", state.lang)}</span></div>
          <div class="hero-stat"><strong>${stats.albums}</strong><span>${t("homeAlbums", state.lang)}</span></div>
          <div class="hero-stat"><strong>${stats.evaluators}</strong><span>${t("homeEvaluators", state.lang)}</span></div>
        </div>
      </section>
    `;
    renderNav(null);
  }

  function renderAlbumCover(img, artistSheetName, album) {
    window.Covers.applyCoverToImg(img, artistSheetName, album);
  }

  function formatAverageRating(avg) {
    return Number(avg.toFixed(2)).toString();
  }

  function buildKpiAlbumHtml(entry, artistSheetName) {
    const album = entry.album;
    const avgLabel = formatAverageRating(entry.avg);
    return `
      <div class="kpi-album-item">
        <img class="album-thumb" alt="" data-artist="${encodeURIComponent(artistSheetName)}" data-album="${encodeURIComponent(album.rawName)}" width="48" height="48" />
        <div class="kpi-album-meta">
          <span class="kpi-album-name">${album.rawName}</span>
          <span class="kpi-album-rating">${avgLabel}</span>
        </div>
      </div>
    `;
  }

  function hydrateImages(root) {
    const imgs = root.querySelectorAll("img[data-artist][data-album]");
    for (const img of imgs) {
      const artistSheetName = decodeURIComponent(img.dataset.artist);
      const albumRaw = decodeURIComponent(img.dataset.album);
      const artist = state.data.artists[artistSheetName];
      const album = artist?.albums.find((a) => a.rawName === albumRaw);
      if (album) renderAlbumCover(img, artistSheetName, album);
      else img.src = window.Covers.placeholderSvg();
    }
  }

  function syncCarouselItemHeights(carousel) {
    if (!carousel) return;

    const unselected = carousel.querySelectorAll(".carousel-item:not(.selected)");
    unselected.forEach((el) => {
      el.style.minHeight = "";
    });

    let maxUnselected = 0;
    for (const el of unselected) {
      maxUnselected = Math.max(maxUnselected, el.getBoundingClientRect().height);
    }

    if (maxUnselected > 0) {
      const height = `${Math.ceil(maxUnselected)}px`;
      unselected.forEach((el) => {
        el.style.minHeight = height;
      });
    }

    const selected = carousel.querySelector(".carousel-item.selected");
    const rowHeight = selected
      ? Math.max(maxUnselected, selected.getBoundingClientRect().height)
      : maxUnselected;
    carousel.style.minHeight = rowHeight > 0 ? `${Math.ceil(rowHeight) + 20}px` : "";
  }

  function scheduleCarouselHeightSync(carousel) {
    requestAnimationFrame(() => {
      syncCarouselItemHeights(carousel);
      requestAnimationFrame(() => syncCarouselItemHeights(carousel));
    });
    carousel.querySelectorAll("img").forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", () => syncCarouselItemHeights(carousel), { once: true });
      }
    });
  }

  function updateCarouselSelection(carousel, selectedIndex) {
    if (!carousel) return;
    carousel.querySelectorAll(".carousel-item").forEach((item, i) => {
      const selected = i === selectedIndex;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
    });
    scheduleCarouselHeightSync(carousel);
  }

  function renderAlbumRatingsChart(artist, sortedAlbums) {
    const category = state.albumRatingCategory || null;
    const ratedAlbums = window.Analytics.albumsByAverageRating(
      { ...artist, albums: sortedAlbums },
      category
    );
    window.Charts.buildAlbumRatingChart(
      document.getElementById("album-ratings-chart"),
      ratedAlbums,
      t("noData", state.lang)
    );
  }

  function renderArtist(sheetName) {
    const artist = state.data.artists[sheetName];
    if (!artist) {
      navigateHome();
      return;
    }

    els.viewHome.hidden = true;
    els.viewArtist.hidden = false;
    renderNav(sheetName);

    if (state.albumRatingArtist !== sheetName) {
      state.albumRatingCategory = "";
      state.albumRatingArtist = sheetName;
    }

    const sortedAlbums = window.Analytics.sortAlbums(artist.albums);
    artist.sortedAlbums = sortedAlbums;
    if (state.selectedAlbumIndex >= sortedAlbums.length) state.selectedAlbumIndex = 0;

    const kpis = window.Analytics.computeArtistKpis({ ...artist, albums: sortedAlbums });
    const selectedAlbum = sortedAlbums[state.selectedAlbumIndex];

    state.selectedEvaluators = new Set(artist.evaluators.map((e) => e.name));

    els.viewArtist.innerHTML = `
      <header class="page-header">
        <h1>${sheetName}</h1>
        <p>${sortedAlbums.length} ${t("albumCount", state.lang).toLowerCase()} · ${artist.evaluators.length} ${t("evaluatorCount", state.lang).toLowerCase()}</p>
      </header>
      <section class="kpi-grid" aria-label="Key metrics">
        <div class="kpi-card">
          <div class="kpi-label">${t("bestAlbum", state.lang)}</div>
          <div class="kpi-albums">${kpis.bestAlbums.map((a) => buildKpiAlbumHtml(a, sheetName)).join("") || `<span class="kpi-value">—</span>`}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("worstAlbum", state.lang)}</div>
          <div class="kpi-albums">${kpis.worstAlbums.map((a) => buildKpiAlbumHtml(a, sheetName)).join("") || `<span class="kpi-value">—</span>`}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("albumCount", state.lang)}</div>
          <div class="kpi-value">${kpis.albumCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${t("evaluatorCount", state.lang)}</div>
          <div class="kpi-value">${kpis.evaluatorCount}</div>
        </div>
      </section>
      <section class="kpi-ratings-section chart-card" aria-label="${t("albumRatingsChart", state.lang)}">
        <div class="kpi-ratings-header">
          <h2 class="section-title">${t("albumRatingsChart", state.lang)}</h2>
          <label class="album-rating-category">
            <span class="album-rating-category-label">${t("albumRatingsCategory", state.lang)}</span>
            <select id="album-rating-category" class="album-rating-select" aria-label="${t("albumRatingsCategory", state.lang)}">
              <option value="">${t("albumRatingsOverall", state.lang)}</option>
              ${artist.numericCategories
                .map(
                  (cat) =>
                    `<option value="${cat.replace(/"/g, "&quot;")}"${state.albumRatingCategory === cat ? " selected" : ""}>${cat}</option>`
                )
                .join("")}
            </select>
          </label>
        </div>
        <div id="album-ratings-chart"></div>
      </section>
      <section class="carousel-wrap">
        <h2 class="section-title">${t("albumsSection", state.lang)}</h2>
        <div class="carousel" id="album-carousel" role="listbox" aria-label="${t("albumsSection", state.lang)}"></div>
      </section>
      <section id="album-detail"></section>
    `;

    hydrateImages(els.viewArtist);

    document.getElementById("album-rating-category").addEventListener("change", (e) => {
      state.albumRatingCategory = e.target.value;
      renderAlbumRatingsChart(artist, sortedAlbums);
    });
    renderAlbumRatingsChart(artist, sortedAlbums);

    const carousel = document.getElementById("album-carousel");
    sortedAlbums.forEach((album, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "carousel-item" + (index === state.selectedAlbumIndex ? " selected" : "");
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", index === state.selectedAlbumIndex ? "true" : "false");
      btn.innerHTML = `<img alt="" data-artist="${encodeURIComponent(sheetName)}" data-album="${encodeURIComponent(album.rawName)}" width="120" height="120" /><span>${album.rawName}</span>`;
      btn.addEventListener("click", () => {
        if (state.selectedAlbumIndex === index) return;
        state.selectedAlbumIndex = index;
        updateCarouselSelection(carousel, index);
        renderAlbumDetail(sheetName, artist, sortedAlbums[index]);
      });
      carousel.appendChild(btn);
    });
    hydrateImages(carousel);
    scheduleCarouselHeightSync(carousel);

    renderAlbumDetail(sheetName, artist, selectedAlbum);
  }

  function renderAlbumDetail(sheetName, artist, album) {
    const detail = document.getElementById("album-detail");
    if (!album) {
      detail.innerHTML = "";
      return;
    }

    detail.innerHTML = `
      <div class="charts-grid">
        <div class="chart-card chart-radar-wrap">
          <h3>${t("radarChart", state.lang)}</h3>
          <div class="evaluator-toggles" id="evaluator-toggles"></div>
          <div class="chart-canvas-wrap"><canvas id="radar-canvas"></canvas></div>
        </div>
        <div class="chart-tracks-sidebar">
          <div class="chart-card">
            <h3>${t("bestTracks", state.lang)}</h3>
            <div id="best-tracks-chart"></div>
          </div>
          <div class="chart-card">
            <h3>${t("worstTracks", state.lang)}</h3>
            <div id="worst-tracks-chart"></div>
          </div>
        </div>
      </div>
      <section class="comments-section">
        <h2 class="section-title">${t("comments", state.lang)}</h2>
        <div id="comments-threads"></div>
      </section>
    `;

    const toggles = document.getElementById("evaluator-toggles");
    artist.evaluators.forEach((ev, i) => {
      const label = document.createElement("label");
      label.className = "evaluator-toggle";
      const color = window.Charts.EVALUATOR_COLORS[i % window.Charts.EVALUATOR_COLORS.length];
      label.innerHTML = `<input type="checkbox" checked data-evaluator="${ev.name}" /><span style="color:${color}">${ev.name}</span>`;
      label.querySelector("input").addEventListener("change", (e) => {
        if (e.target.checked) state.selectedEvaluators.add(ev.name);
        else state.selectedEvaluators.delete(ev.name);
        redrawRadar(artist, album);
      });
      toggles.appendChild(label);
    });

    redrawRadar(artist, album);

    const evaluatorNames = artist.evaluators.map((e) => e.name);
    const bestVotes = window.Analytics.aggregateTrackVotes(album, "Melhor Faixa", evaluatorNames);
    const worstVotes = window.Analytics.aggregateTrackVotes(album, "Faixa Mais Fraca", evaluatorNames);
    window.Charts.buildBarChart(document.getElementById("best-tracks-chart"), bestVotes, t("noData", state.lang));
    window.Charts.buildBarChart(document.getElementById("worst-tracks-chart"), worstVotes, t("noData", state.lang));

    renderComments(album);
  }

  function redrawRadar(artist, album) {
    const canvas = document.getElementById("radar-canvas");
    if (!canvas) return;
    window.Charts.drawRadarChart(
      canvas,
      artist.numericCategoryDetails || artist.numericCategories.map((name) => ({ name, description: "" })),
      artist.evaluators,
      state.selectedEvaluators,
      album
    );
  }

  function renderComments(album) {
    const container = document.getElementById("comments-threads");
    const byEvaluator = new Map();
    for (const c of album.comments) {
      if (!byEvaluator.has(c.evaluator)) byEvaluator.set(c.evaluator, []);
      byEvaluator.get(c.evaluator).push(c);
    }

    const evaluators = [...byEvaluator.keys()].sort((a, b) => a.localeCompare(b));
    if (!evaluators.length) {
      container.innerHTML = `<p class="chart-empty">${t("noData", state.lang)}</p>`;
      return;
    }

    container.innerHTML = "";
    for (const ev of evaluators) {
      const thread = document.createElement("div");
      thread.className = "comment-thread";
      thread.innerHTML = `<div class="comment-thread-header">${ev}</div>`;

      for (const entry of byEvaluator.get(ev)) {
        const entryEl = document.createElement("div");
        entryEl.className = "comment-entry";
        const catLabel = entry.source === "Qualidade Geral" ? t("qualidadeGeral", state.lang) : entry.source;
        const textEl = document.createElement("div");
        textEl.className = "comment-text collapsed";
        textEl.textContent = entry.text;

        const needsTruncate = entry.text.length > 220;
        entryEl.innerHTML = `<div class="comment-category">${catLabel}</div>`;
        entryEl.appendChild(textEl);

        if (needsTruncate) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "read-more";
          btn.textContent = t("readMore", state.lang);
          btn.addEventListener("click", () => {
            const expanded = textEl.classList.toggle("collapsed");
            btn.textContent = expanded ? t("readMore", state.lang) : t("readLess", state.lang);
          });
          entryEl.appendChild(btn);
        }
        thread.appendChild(entryEl);
      }
      container.appendChild(thread);
    }
  }

  async function loadData() {
    showLoading();
    state.warnings = [];
    try {
      if (!window.SheetsAPI || !window.Parser) {
        throw new Error(
          "App scripts failed to load. Ensure src/js/sheets.js and src/js/parser.js are reachable (use make serve, not file://)."
        );
      }
      const config = await window.loadConfig();
      const raw = await window.SheetsAPI.loadAllSheetData(config.spreadsheetId);
      const parsed = window.Parser.parseAllData(
        raw.categoriesTable,
        raw.artistSheetNames,
        raw.artistTables,
        state.warnings
      );
      if (!Object.keys(parsed.artists).length) {
        throw new Error(t("errorGeneric", state.lang));
      }
      state.data = parsed;
      showApp();
      renderWarnings();
      route();
    } catch (err) {
      console.error(err);
      const detail = err?.message || String(err);
      const msg =
        detail.includes("file://") || detail.includes("make serve")
          ? detail
          : detail.includes("fetch") ||
              detail.includes("Sheet") ||
              detail.includes("sheet") ||
              detail.includes("config")
            ? `${t("errorSheetPrivate", state.lang)}\n\n${detail}`
            : `${t("errorGeneric", state.lang)}\n\n${detail}`;
      showError(msg);
    }
  }

  function navigateHome() {
    state.selectedAlbumIndex = 0;
    window.location.hash = "#/";
  }

  function resolveArtistSheetName(name) {
    const artists = state.data.artists;
    if (artists[name]) return name;
    const stripped = name.replace(/^Artist:\s*/i, "").trim();
    if (artists[stripped]) return stripped;
    return null;
  }

  function route() {
    if (!state.data) return;
    applyLangUi();
    const hash = window.location.hash || "#/";
    state.lastRouteArtist = hash.startsWith("#/artist/");
    if (hash === "#/" || hash === "#") {
      renderHome();
      return;
    }
    const match = hash.match(/^#\/artist\/(.+)$/);
    if (match) {
      const sheetName = resolveArtistSheetName(decodeURIComponent(match[1]));
      if (!sheetName) {
        navigateHome();
        return;
      }
      renderArtist(sheetName);
      return;
    }
    navigateHome();
  }

  els.menuToggle.addEventListener("click", () => {
    if (els.sidebar.classList.contains("open")) closeSidebar();
    else openSidebar();
  });
  els.backdrop.addEventListener("click", closeSidebar);
  els.langToggle.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "pt" : "en";
    localStorage.setItem("oscar-lang", state.lang);
    applyLangUi();
    route();
  });
  els.themeToggle.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
    const hash = window.location.hash;
    if (hash.match(/^#\/artist\//)) {
      const sheetName = resolveArtistSheetName(decodeURIComponent(hash.replace(/^#\/artist\//, "")));
      if (sheetName) renderArtist(sheetName);
    }
  });
  els.errorRetry.addEventListener("click", () => loadData());
  window.addEventListener("hashchange", () => {
    const hash = window.location.hash || "#/";
    const isArtist = hash.startsWith("#/artist/");
    const wasArtist = state.lastRouteArtist;
    state.lastRouteArtist = isArtist;
    if (state.data && wasArtist !== undefined && wasArtist !== isArtist) {
      loadData();
      return;
    }
    if (state.data) route();
    else loadData();
  });

  applyTheme();
  applyLangUi();
  loadData();
})();
