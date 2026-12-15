(() => {
  const KEY = "aviator-tracker-v1";
  const $ = id => document.getElementById(id);
  let state = { rounds: [], currency: "KES", bankroll: 0, limit: "" };
  let filter = "All";
  if (!state.sessionStart) state.sessionStart = Date.now();
  const CRASH = ["Aviator", "JetX", "Aviatrix", "Other crash"];
  const view = () => state.rounds.filter(r => filter === "All" || (r.game || "Aviator") === filter);

  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  const net = () => (state.ledger || []).reduce((a, x) => a + (x.type === "deposit" ? x.amount : -x.amount), 0);
  const bank = () => Number(state.bankroll || 0) + net() + state.rounds.reduce((a, r) => a + profitOf(r), 0);
  const profitOf = r => r.result === "won" ? r.stake * (r.mult - 1) : -r.stake;
  const fmt = n => (n < 0 ? "-" : "") + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const money = n => fmt(n) + " " + state.currency;
  const cls = n => n > 0 ? "pos" : n < 0 ? "neg" : "";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function computeStats() {
    const rs = view();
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
      balance: bank(),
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
  }

  const dur = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + "h " : "") + m + "m " + String(s % 60).padStart(2, "0") + "s"; };
  function renderLive() {
    const rs = state.rounds.filter(r => r.t >= state.sessionStart);
    const p = rs.reduce((a, r) => a + profitOf(r), 0);
    const wins = rs.filter(r => r.result === "won").length;
    const staked = rs.reduce((a, r) => a + r.stake, 0);
    const cell = (l, v, c = "") => `<div><span>${l}</span><b class="${c}">${esc(v)}</b></div>`;
    $("livegrid").innerHTML = cell("Session time", dur(Date.now() - state.sessionStart)) + cell("Session P/L", money(p), cls(p)) +
      cell("Rounds", rs.length) + cell("Win rate", rs.length ? (wins / rs.length * 100).toFixed(0) + "%" : "-") +
      cell("Staked", money(staked)) + cell("Balance", money(bank()));
    const lim = Number(state.limit), w = $("warn"), bar = $("limitbar");
    if (lim > 0) {
      const used = Math.max(0, -p) / lim;
      bar.hidden = false; $("limitfill").style.width = Math.min(100, used * 100) + "%";
      $("limitfill").style.background = used >= 1 ? "var(--red)" : used >= .7 ? "#f5a623" : "var(--green)";
      w.hidden = used < 1;
      w.textContent = `You have reached your session loss limit (${money(lim)}). Consider stopping for now.`;
    } else { bar.hidden = true; w.hidden = true; }
    $("strip").innerHTML = rs.slice(-20).map(r => r.result === "won" ? `<span class="chip w">${r.mult.toFixed(2)}x</span>` : `<span class="chip l">${r.crash ? r.crash.toFixed(2) + "x" : "lost"}</span>`).join("") || `<span style="color:var(--mute);font-size:13px">Your session rounds will appear here.</span>`;
  }
  $("newSession").addEventListener("click", () => { if (confirm("Start a new session? Past rounds stay in your history.")) { state.sessionStart = Date.now(); save(); render(); } });
  setInterval(() => { const g = $("livegrid").firstChild; if (g) g.querySelector("b").textContent = dur(Date.now() - state.sessionStart); }, 1000);

  function renderRows() {
    const rows = state.rounds.map((r, i) => ({ r, i })).filter(({ r }) => filter === "All" || (r.game || "Aviator") === filter).reverse();
    $("rows").innerHTML = rows.map(({ r, i }) => {
      const p = profitOf(r);
      return `<tr><td>${i + 1}</td><td>${new Date(r.t).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td><td>${esc(r.game || "Aviator")}${r.site ? " · " + esc(r.site) : ""}</td>
        <td>${fmt(r.stake)}</td><td>${r.result === "won" ? "Won" : "Lost"}</td>
        <td>${r.result === "won" ? r.mult.toFixed(2) + "x" : "-"}</td><td>${r.crash ? r.crash.toFixed(2) + "x" : "-"}</td>
        <td class="${cls(p)}">${fmt(p)}</td><td>${esc(r.note || "")}</td>
        <td><button data-del="${i}" title="Delete">✕</button></td></tr>`;
    }).join("") || `<tr><td colspan="10" style="color:var(--mute)">No rounds yet.</td></tr>`;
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
    const pts = [0, ...view().map(r => (cum += profitOf(r)))];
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

  function renderGames() {
    const games = [...new Set(state.rounds.map(r => r.game || "Aviator"))].sort();
    const f = $("filter");
    if (filter !== "All" && !games.includes(filter)) filter = "All";
    f.innerHTML = ["All", ...games].map(g => `<option${g === filter ? " selected" : ""}>${esc(g)}</option>`).join("");
    $("bygame").innerHTML = games.map(g => {
      const rs = state.rounds.filter(r => (r.game || "Aviator") === g);
      const p = rs.reduce((x, r) => x + profitOf(r), 0);
      return `<tr><td>${esc(g)}</td><td>${rs.length}</td><td>${(rs.filter(r => r.result === "won").length / rs.length * 100).toFixed(0)}%</td><td>${fmt(rs.reduce((x, r) => x + r.stake, 0))}</td><td class="${cls(p)}">${fmt(p)}</td></tr>`;
    }).join("") || `<tr><td colspan="5" style="color:var(--mute)">No rounds yet.</td></tr>`;
  }
  const render = () => { if (window.App && App.extra) App.extra(); renderLive(); renderStats(); renderGames(); renderRows(); renderChart(); };
  $("filter").addEventListener("change", e => { filter = e.target.value; render(); });
  const syncGame = () => { $("crashWrap").style.display = CRASH.includes($("game").value) ? "" : "none"; };
  $("game").addEventListener("change", syncGame);
  try { const g = localStorage.getItem(KEY + "-game"); if (g) $("game").value = g; } catch (e) {}
  syncGame();
  $("chips").addEventListener("click", e => { if (e.target.dataset.m) $("mult").value = e.target.dataset.m; });
  try {
    const s = localStorage.getItem(KEY + "-site"); if (s !== null) $("site").value = s;
    const st = localStorage.getItem(KEY + "-stake"); if (st) $("stake").value = st;
  } catch (e) {}

  // settings
  const bind = (id, key, num) => {
    $(id).value = state[key];
    $(id).addEventListener("input", e => { state[key] = num ? e.target.value : e.target.value.toUpperCase(); save(); render(); });
  };
  bind("currency", "currency"); bind("bankroll", "bankroll", true); bind("limit", "limit", true); bind("target", "target", true);

  $("result").addEventListener("change", e => { $("multWrap").style.display = e.target.value === "won" ? "" : "none"; });

  $("form").addEventListener("submit", e => {
    e.preventDefault();
    const stake = parseFloat($("stake").value), won = $("result").value === "won";
    const mult = parseFloat($("mult").value), crash = parseFloat($("crash").value);
    if (!(stake > 0) || (won && !(mult >= 1))) return;
    const game = $("game").value;
    try { localStorage.setItem(KEY + "-game", game); localStorage.setItem(KEY + "-site", $("site").value.trim()); localStorage.setItem(KEY + "-stake", String(stake)); } catch (e) {}
    state.rounds.push({ t: Date.now(), game, site: $("site").value.trim(), stake, result: won ? "won" : "lost", mult: won ? mult : 0, crash: crash >= 1 && CRASH.includes(game) ? crash : 0, note: $("note").value.trim() });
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
    const lines = [["time", "game", "site", "stake", "result", "multiplier_x", "crash_x", "profit", "note"].join(",")];
    state.rounds.forEach(r => lines.push([new Date(r.t).toISOString(), r.game || "Aviator", '"' + (r.site || "").replace(/"/g, '""') + '"', r.stake, r.result, r.mult || "", r.crash || "", profitOf(r), '"' + (r.note || "").replace(/"/g, '""') + '"'].join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "betting-rounds.csv"; a.click();
  });

  window.App = { bankNow: bank, state: () => state, save, render, money, fmt, cls, esc, profitOf, bind: null };
  window.addEventListener("resize", renderChart);
  render();
})();

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
