const EVALUATOR_COLORS = ["#14b8a6", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7", "#ec4899"];

const RADAR_LABEL_MARGIN = 58;

function categoryName(cat) {
  return typeof cat === "string" ? cat : cat.name;
}

function evaluatorColor(evaluators, evName) {
  const index = evaluators.findIndex((e) => e.name === evName);
  return EVALUATOR_COLORS[(index >= 0 ? index : 0) % EVALUATOR_COLORS.length];
}

function labelAnchor(angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let tx = -50;
  let ty = -50;
  if (cos > 0.25) tx = 0;
  else if (cos < -0.25) tx = -100;
  if (sin > 0.25) ty = 0;
  else if (sin < -0.25) ty = -100;
  return { tx, ty };
}

function ensureRadarStage(wrap, canvas) {
  let stage = wrap.querySelector(".radar-stage");
  if (!stage) {
    stage = document.createElement("div");
    stage.className = "radar-stage";
    wrap.insertBefore(stage, canvas);
    stage.appendChild(canvas);
  }
  return stage;
}

function buildRadarLabelsOverlay(stage, categoryDetails, cx, cy, maxR, angles, size) {
  let overlay = stage.querySelector(".radar-labels");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "radar-labels";
    overlay.setAttribute("aria-hidden", "true");
    stage.appendChild(overlay);
  }
  overlay.innerHTML = "";

  categoryDetails.forEach((cat, i) => {
    const angle = angles[i];
    const lx = cx + (maxR + 18) * Math.cos(angle);
    const ly = cy + (maxR + 18) * Math.sin(angle);
    const pctX = (lx / size) * 100;
    const pctY = (ly / size) * 100;
    const { tx, ty } = labelAnchor(angle);

    const el = document.createElement("div");
    el.className = "radar-axis-label";
    el.style.left = `${pctX}%`;
    el.style.top = `${pctY}%`;
    el.style.transform = `translate(${tx}%, ${ty}%)`;

    const name = document.createElement("span");
    name.className = "radar-axis-name";
    name.textContent = cat.name;
    name.title = cat.name;
    el.appendChild(name);

    if (cat.description) {
      const info = document.createElement("button");
      info.type = "button";
      info.className = "radar-info-btn";
      info.setAttribute("aria-label", cat.description);
      info.textContent = "i";

      const tip = document.createElement("span");
      tip.className = "radar-info-tooltip";
      tip.textContent = cat.description;
      info.appendChild(tip);

      el.appendChild(info);
    }

    overlay.appendChild(el);
  });
}

function drawEvaluatorRadar(ctx, vertices, n, color) {
  let segmentCount = 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!vertices[i] || !vertices[j]) continue;
    ctx.beginPath();
    ctx.moveTo(vertices[i].x, vertices[i].y);
    ctx.lineTo(vertices[j].x, vertices[j].y);
    ctx.stroke();
    segmentCount += 1;
  }

  const allPresent = vertices.length > 0 && vertices.every((v) => v !== null);
  if (allPresent && vertices.length >= 3) {
    ctx.beginPath();
    vertices.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = color + "33";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  vertices.forEach((p) => {
    if (!p) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  return segmentCount > 0 || allPresent;
}

function drawRadarChart(canvas, categoryDetails, evaluators, selectedEvaluators, album) {
  const wrap = canvas.parentElement?.classList.contains("radar-stage")
    ? canvas.parentElement.parentElement
    : canvas.parentElement;
  if (!wrap) return;

  const stage = ensureRadarStage(wrap, canvas);
  const overlay = stage.querySelector(".radar-labels");
  if (overlay) overlay.innerHTML = "";

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const size = Math.min(wrap.clientWidth || 420, 440);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  stage.style.width = `${size}px`;
  stage.style.height = `${size}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - RADAR_LABEL_MARGIN;
  const n = categoryDetails.length;
  if (n === 0) return;

  const angles = categoryDetails.map((_, i) => (Math.PI * 2 * i) / n - Math.PI / 2);

  const styles = getComputedStyle(document.documentElement);
  const border = styles.getPropertyValue("--border").trim() || "rgba(255,255,255,0.08)";
  const textMuted = styles.getPropertyValue("--text-muted").trim() || "#8b92a5";

  ctx.font = "10px Inter, sans-serif";
  ctx.fillStyle = textMuted;

  // Grid rings 1–5 with scale labels on the vertical axis
  for (let level = 1; level <= 5; level++) {
    const r = (maxR * level) / 5;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = cx + r * Math.cos(angles[i]);
      const y = cy + r * Math.sin(angles[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const scaleX = cx + r * Math.cos(angles[0]);
    const scaleY = cy + r * Math.sin(angles[0]);
    ctx.fillText(String(level), scaleX, scaleY);
  }

  // Axes
  categoryDetails.forEach((_, i) => {
    const x = cx + maxR * Math.cos(angles[i]);
    const y = cy + maxR * Math.sin(angles[i]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = border;
    ctx.stroke();
  });

  const active = evaluators.filter((e) => selectedEvaluators.has(e.name));
  active.forEach((ev) => {
    const evData = album.evaluations[ev.name] || {};
    const color = evaluatorColor(evaluators, ev.name);

    const vertices = categoryDetails.map((cat, i) => {
      const val = evData[categoryName(cat)];
      if (typeof val !== "number") return null;
      const r = (maxR * val) / 5;
      return {
        x: cx + r * Math.cos(angles[i]),
        y: cy + r * Math.sin(angles[i]),
      };
    });

    drawEvaluatorRadar(ctx, vertices, n, color);
  });

  buildRadarLabelsOverlay(stage, categoryDetails, cx, cy, maxR, angles, size);
}

function buildBarChart(container, votes, emptyLabel) {
  container.innerHTML = "";
  if (!votes.length) {
    container.innerHTML = `<p class="chart-empty">${emptyLabel}</p>`;
    return;
  }

  const max = Math.max(...votes.map((v) => v.count));
  const chart = document.createElement("div");
  chart.className = "bar-chart";

  for (const vote of votes) {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span class="bar-label" title="${vote.display}">${vote.display}</span>
      <span class="bar-count">${vote.count}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${(vote.count / max) * 100}%"></div></div>
    `;
    chart.appendChild(row);
  }
  container.appendChild(chart);
}

function formatRatingValue(avg) {
  return Number(avg.toFixed(2)).toString();
}

function buildAlbumRatingChart(container, ratedAlbums, emptyLabel) {
  container.innerHTML = "";
  if (!ratedAlbums.length) {
    container.innerHTML = `<p class="chart-empty">${emptyLabel}</p>`;
    return;
  }

  const chart = document.createElement("div");
  chart.className = "album-rating-chart";
  chart.setAttribute("role", "img");
  chart.setAttribute(
    "aria-label",
    ratedAlbums
      .map((entry) => `${entry.album.rawName}: ${formatRatingValue(entry.avg)}`)
      .join("; ")
  );

  for (const entry of ratedAlbums) {
    const pct = (entry.avg / 5) * 100;
    const row = document.createElement("div");
    row.className = "album-rating-row";
    row.innerHTML = `
      <span class="album-rating-label" title="${entry.album.rawName}">${entry.album.rawName}</span>
      <div class="album-rating-bar-track" aria-hidden="true">
        <div class="album-rating-bar-fill" style="width:${pct}%"></div>
      </div>
      <span class="album-rating-value">${formatRatingValue(entry.avg)}</span>
    `;
    chart.appendChild(row);
  }

  const axis = document.createElement("div");
  axis.className = "album-rating-axis";
  axis.setAttribute("aria-hidden", "true");
  axis.innerHTML = "<span></span><div class=\"album-rating-axis-ticks\"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div><span></span>";
  chart.appendChild(axis);

  container.appendChild(chart);
}

window.Charts = {
  EVALUATOR_COLORS,
  drawRadarChart,
  buildBarChart,
  buildAlbumRatingChart,
  formatRatingValue,
};
