const EVALUATOR_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7", "#ec4899"];

function drawRadarChart(canvas, categories, evaluators, selectedEvaluators, album) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const size = Math.min(canvas.parentElement.clientWidth, 420);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.32;
  const n = categories.length;
  if (n === 0) return;

  const angles = categories.map((_, i) => (Math.PI * 2 * i) / n - Math.PI / 2);

  const styles = getComputedStyle(document.documentElement);
  const border = styles.getPropertyValue("--border").trim() || "rgba(255,255,255,0.08)";
  const textMuted = styles.getPropertyValue("--text-muted").trim() || "#8b92a5";

  // Grid rings 1-5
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
  }

  // Axes + labels
  ctx.font = "11px Inter, sans-serif";
  ctx.fillStyle = textMuted;
  categories.forEach((cat, i) => {
    const x = cx + maxR * Math.cos(angles[i]);
    const y = cy + maxR * Math.sin(angles[i]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = border;
    ctx.stroke();

    const lx = cx + (maxR + 14) * Math.cos(angles[i]);
    const ly = cy + (maxR + 14) * Math.sin(angles[i]);
    ctx.textAlign = Math.abs(Math.cos(angles[i])) < 0.1 ? "center" : Math.cos(angles[i]) > 0 ? "left" : "right";
    ctx.textBaseline = Math.abs(Math.sin(angles[i])) < 0.1 ? "middle" : Math.sin(angles[i]) > 0 ? "top" : "bottom";
    const label = cat.length > 18 ? cat.slice(0, 16) + "…" : cat;
    ctx.fillText(label, lx, ly);
  });

  const active = evaluators.filter((e) => selectedEvaluators.has(e.name));
  active.forEach((ev, idx) => {
    const evData = album.evaluations[ev.name] || {};
    const color = EVALUATOR_COLORS[idx % EVALUATOR_COLORS.length];
    const points = [];

    categories.forEach((cat, i) => {
      const val = evData[cat];
      if (typeof val !== "number") return;
      const r = (maxR * val) / 5;
      points.push({
        x: cx + r * Math.cos(angles[i]),
        y: cy + r * Math.sin(angles[i]),
      });
    });

    if (points.length < 2) return;

    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = color + "33";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    points.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
  });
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

window.Charts = {
  EVALUATOR_COLORS,
  drawRadarChart,
  buildBarChart,
};
