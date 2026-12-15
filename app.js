(() => {
  const KEY = "aviator-tracker-v1";
  const $ = id => document.getElementById(id);
  let state = { rounds: [], currency: "KES", bankroll: 0, limit: "" };

  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  const profitOf = r => r.result === "won" ? r.stake * (r.mult - 1) : -r.stake;
  const fmt = n => (n < 0 ? "-" : "") + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const money = n => fmt(n) + " " + state.currency;
  const cls = n => n > 0 ? "pos" : n < 0 ? "neg" : "";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function computeStats() {
    const rs = state.rounds;
    const profit = rs.reduce((a, r) => a + profitOf(r), 0);
    const staked = rs.reduce((a, r) => a + r.stake, 0);
    const wins = rs.filter(r => r.result === "won");
    let streak = 0, type = null;
    for (let i = rs.length - 1; i >= 0; i--) {
      if (type === null) type = rs[i].result;
      if (rs[i].result === type) streak++; else break;
    }
    return {
      profit, staked, n: rs.length,
      winRate: rs.length ? wins.length / rs.length * 100 : 0,
      avgCash: wins.length ? wins.reduce((a, r) => a + r.mult, 0) / wins.length : 0,
      best: wins.length ? Math.max(...wins.map(r => r.mult)) : 0,
      streak: type ? streak + (type === "won" ? " win" : " loss") + (streak > 1 ? (type === "won" ? "s" : "es") : "") : "-",
      balance: Number(state.bankroll || 0) + profit,
      roi: staked ? profit / staked * 100 : 0,
    };
  }

  function renderStats() {
    const s = computeStats();
    const items = [
      ["Balance", money(s.balance), cls(s.profit)],
      ["Net profit", money(s.profit), cls(s.profit)],
      ["Rounds", s.n, ""],
      ["Win rate", s.winRate.toFixed(1) + "%", ""],
      ["Avg cash-out", s.avgCash ? s.avgCash.toFixed(2) + "x" : "-", ""],
      ["Best cash-out", s.best ? s.best.toFixed(2) + "x" : "-", ""],
      ["Total staked", money(s.staked), ""],
      ["ROI", s.roi.toFixed(1) + "%", cls(s.roi)],
      ["Current streak", s.streak, ""],
    ];
    $("stats").innerHTML = items.map(([l, v, c]) => `<div class="stat"><span>${l}</span><b class="${c}">${esc(v)}</b></div>`).join("");
    const lim = Number(state.limit);
    const w = $("warn");
    if (lim > 0 && -s.profit >= lim) {
      w.hidden = false;
      w.textContent = `You have reached your loss limit (${money(lim)}). Consider stopping for now.`;
    } else w.hidden = true;
  }

  function renderRows() {
    const rows = state.rounds.map((r, i) => ({ r, i })).reverse();
    $("rows").innerHTML = rows.map(({ r, i }) => {
      const p = profitOf(r);
      return `<tr><td>${i + 1}</td><td>${new Date(r.t).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td>
        <td>${fmt(r.stake)}</td><td>${r.result === "won" ? "Cashed out" : "Lost"}</td>
        <td>${r.result === "won" ? r.mult.toFixed(2) + "x" : "-"}</td><td>${r.crash ? r.crash.toFixed(2) + "x" : "-"}</td>
        <td class="${cls(p)}">${fmt(p)}</td><td>${esc(r.note || "")}</td>
        <td><button data-del="${i}" title="Delete">✕</button></td></tr>`;
    }).join("") || `<tr><td colspan="9" style="color:var(--mute)">No rounds yet.</td></tr>`;
  }

  function renderChart() {
    const c = $("chart"), dpr = window.devicePixelRatio || 1;
    const W = c.clientWidth || 600, H = 220;
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    const css = getComputedStyle(document.body);
    const col = n => css.getPropertyValue(n).trim();
    g.clearRect(0, 0, W, H);
    let cum = 0;
    const pts = [0, ...state.rounds.map(r => (cum += profitOf(r)))];
    const pad = 36, min = Math.min(0, ...pts), max = Math.max(0, ...pts), span = (max - min) || 1;
    const x = i => pad + (pts.length > 1 ? i / (pts.length - 1) : 0) * (W - pad - 8);
    const y = v => 10 + (1 - (v - min) / span) * (H - 30);
    g.strokeStyle = col("--line"); g.fillStyle = col("--mute"); g.font = "11px system-ui";
    g.beginPath(); g.moveTo(pad, y(0)); g.lineTo(W - 8, y(0)); g.stroke();
    g.fillText(fmt(max), 2, y(max) + 4); g.fillText(fmt(min), 2, y(min) + 4);
    if (pts.length < 2) { g.fillText("Add rounds to see your chart", W / 2 - 70, H / 2); return; }
    g.strokeStyle = cum >= 0 ? col("--green") : col("--red"); g.lineWidth = 2;
    g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v))); g.stroke();
  }

  const render = () => { renderStats(); renderRows(); renderChart(); };

  // settings
  const bind = (id, key, num) => {
    $(id).value = state[key];
    $(id).addEventListener("input", e => { state[key] = num ? e.target.value : e.target.value.toUpperCase(); save(); render(); });
  };
  bind("currency", "currency"); bind("bankroll", "bankroll", true); bind("limit", "limit", true);

  $("result").addEventListener("change", e => { $("multWrap").style.display = e.target.value === "won" ? "" : "none"; });

  $("form").addEventListener("submit", e => {
    e.preventDefault();
    const stake = parseFloat($("stake").value), won = $("result").value === "won";
    const mult = parseFloat($("mult").value), crash = parseFloat($("crash").value);
    if (!(stake > 0) || (won && !(mult >= 1))) return;
    state.rounds.push({ t: Date.now(), stake, result: won ? "won" : "lost", mult: won ? mult : 0, crash: crash >= 1 ? crash : 0, note: $("note").value.trim() });
    $("note").value = ""; $("crash").value = "";
    save(); render(); $("stake").focus();
  });

  $("rows").addEventListener("click", e => {
    const i = e.target.dataset.del;
    if (i === undefined) return;
    state.rounds.splice(+i, 1); save(); render();
  });

  $("clear").addEventListener("click", () => {
    if (state.rounds.length && confirm("Delete all rounds? This cannot be undone.")) { state.rounds = []; save(); render(); }
  });

  $("export").addEventListener("click", () => {
    const lines = [["time", "stake", "result", "cashout_x", "crash_x", "profit", "note"].join(",")];
    state.rounds.forEach(r => lines.push([new Date(r.t).toISOString(), r.stake, r.result, r.mult || "", r.crash || "", profitOf(r), '"' + (r.note || "").replace(/"/g, '""') + '"'].join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "aviator-rounds.csv"; a.click();
  });

  window.addEventListener("resize", renderChart);
  render();
})();
