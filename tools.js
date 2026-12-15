(() => {
  const $ = id => document.getElementById(id);
  const A = window.App, S = () => A.state(), { money, fmt, cls, esc, profitOf } = A;
  const num = id => parseFloat($(id).value);

  // ---- tabs
  const show = t => {
    document.querySelectorAll(".tab").forEach(d => d.hidden = d.id !== "tab-" + t);
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
    try { localStorage.setItem("aviator-tab", t); } catch (e) {}
    A.render(); window.scrollTo(0, 0);
  };
  $("tabs").addEventListener("click", e => { if (e.target.dataset.tab) show(e.target.dataset.tab); });

  // ---- ledger, daily report, target (rendered on every render)
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  function extra() {
    const s = S(), led = s.ledger || [];
    const dep = led.filter(x => x.type === "deposit").reduce((a, x) => a + x.amount, 0);
    const wd = led.filter(x => x.type === "withdraw").reduce((a, x) => a + x.amount, 0);
    $("ledgerSum").textContent = `Deposited ${money(dep)} · Withdrawn ${money(wd)} · Net in/out ${money(dep - wd)}`;
    $("ledgerRows").innerHTML = led.map((x, i) => ({ x, i })).reverse().map(({ x, i }) =>
      `<tr><td>${new Date(x.t).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td><td>${x.type === "deposit" ? "Deposit" : "Withdrawal"}</td><td class="${x.type === "deposit" ? "pos" : "neg"}">${fmt(x.amount)}</td><td>${esc(x.note || "")}</td><td><button data-ld="${i}">✕</button></td></tr>`).join("")
      || `<tr><td colspan="5" class="muted">No deposits or withdrawals yet.</td></tr>`;
    const days = {};
    s.rounds.forEach(r => { const k = dayKey(r.t); (days[k] = days[k] || []).push(r); });
    $("daily").innerHTML = Object.keys(days).sort().reverse().map(k => {
      const rs = days[k], p = rs.reduce((a, r) => a + profitOf(r), 0);
      return `<tr><td>${k}</td><td>${rs.length}</td><td>${(rs.filter(r => r.result === "won").length / rs.length * 100).toFixed(0)}%</td><td>${fmt(rs.reduce((a, r) => a + r.stake, 0))}</td><td class="${cls(p)}">${fmt(p)}</td></tr>`;
    }).join("") || `<tr><td colspan="5" class="muted">No rounds yet.</td></tr>`;
    const tm = $("targetMsg"), tg = Number(s.target), today = (days[dayKey(Date.now())] || []).reduce((a, r) => a + profitOf(r), 0);
    if (tg > 0) { tm.hidden = false; tm.textContent = today >= tg ? `Daily target reached (${money(today)} of ${money(tg)}). A good moment to stop.` : `Today: ${money(today)} of ${money(tg)} target.`; } else tm.hidden = true;
  }
  A.extra = extra;

  $("ledgerForm").addEventListener("submit", e => {
    e.preventDefault();
    const amount = num("lamount"); if (!(amount > 0)) return;
    const s = S(); (s.ledger = s.ledger || []).push({ t: Date.now(), type: $("ltype").value, amount, note: $("lnote").value.trim() });
    $("lamount").value = ""; $("lnote").value = ""; A.save(); A.render();
  });
  $("ledgerRows").addEventListener("click", e => { if (e.target.dataset.ld !== undefined) { S().ledger.splice(+e.target.dataset.ld, 1); A.save(); A.render(); } });

  // ---- backup
  $("bkExport").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S(), null, 1)], { type: "application/json" }));
    a.download = "aviator-tracker-backup-" + dayKey(Date.now()) + ".json"; a.click();
  });
  $("bkImport").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => {
      const d = JSON.parse(t);
      if (!Array.isArray(d.rounds)) throw 0;
      if (!confirm(`Restore backup with ${d.rounds.length} rounds? This replaces the data on this device.`)) return;
      localStorage.setItem("aviator-tracker-v1", JSON.stringify(d)); location.reload();
    }).catch(() => alert("That file is not a valid backup."));
  });

  // ---- calculators
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function frac(d) { let best = [1, 1], err = 9; for (let q = 1; q <= 40; q++) { const n = Math.round((d - 1) * q); if (n > 0 && Math.abs(n / q - (d - 1)) < err - 1e-9) { err = Math.abs(n / q - (d - 1)); best = [n, q]; } if (err < 1e-9) break; } const g = gcd(best[0], best[1]); return best[0] / g + "/" + best[1] / g; }
  function calc() {
    const d = num("oc");
    $("ocOut").innerHTML = d > 1 ? `Fractional: <b>${frac(d)}</b><br>American: <b>${d >= 2 ? "+" + Math.round((d - 1) * 100) : Math.round(-100 / (d - 1))}</b><br>Implied probability: <b>${(100 / d).toFixed(1)}%</b>` : "Enter odds above 1.00";
    const legs = $("acc").value.split(/[ ,;]+/).map(parseFloat).filter(x => x > 1), st = num("accStake");
    if (legs.length && st > 0) { const t = legs.reduce((a, b) => a * b, 1); $("accOut").innerHTML = `${legs.length} legs · total odds <b>${t.toFixed(2)}</b><br>Payout <b>${money(st * t)}</b> · profit if all win <b>${money(st * (t - 1))}</b><br>Chance all win (if odds were fair): <b>${(100 / t).toFixed(2)}%</b>`; } else $("accOut").textContent = "Enter odds above 1.00 and a stake.";
    const m = num("evm"), p = num("evp") / 100;
    if (m > 1 && p >= 0 && p <= 1) { const ev = p * m - 1, rs = S().rounds, w = rs.length ? rs.filter(r => r.result === "won").length / rs.length * 100 : null;
      $("evOut").innerHTML = `To break even at ${m}x you must win <b>${(100 / m).toFixed(1)}%</b> of rounds.<br>Expected result per ${money(1)} staked at ${(p * 100).toFixed(1)}%: <b class="${cls(ev)}">${ev >= 0 ? "+" : ""}${(ev * 100).toFixed(1)}%</b>` + (w === null ? "" : `<br>Your logged win rate: <b>${w.toFixed(1)}%</b> over ${rs.length} rounds`); } else $("evOut").textContent = "Enter a multiplier above 1 and a chance from 0 to 100.";
    const o = num("kodds"), kp = num("kp") / 100;
    if (o > 1 && kp >= 0 && kp <= 1) { const k = (kp * o - 1) / (o - 1);
      const bankroll = A.bankNow ? A.bankNow() : 0;
      $("kOut").innerHTML = k <= 0 ? `<b class="neg">No edge at these numbers.</b> Kelly says stake nothing. Be honest with the win chance: for Aviator-style games it is usually below the break-even point.` : `Kelly fraction: <b>${(k * 100).toFixed(1)}%</b> of bankroll (half-Kelly ${(k * 50).toFixed(1)}%)` + (bankroll > 0 ? `<br>With your balance ${money(bankroll)}: <b>${money(bankroll * k)}</b> (half-Kelly ${money(bankroll * k / 2)})` : ""); } else $("kOut").textContent = "Enter odds above 1 and a win chance.";
    const base = num("mbase"), n = Math.min(15, Math.max(1, parseInt($("mn").value) || 1));
    if (base > 0) { let stake = base, tot = 0, rows = "", bank = A.bankNow ? A.bankNow() : 0, bust = 0;
      for (let i = 1; i <= n; i++) { tot += stake; stake *= 2; if (!bust && bank > 0 && tot + stake > bank) bust = i; rows += `<tr><td>${i}</td><td>${fmt(stake)}</td><td>${fmt(tot)}</td></tr>`; }
      $("mRows").innerHTML = rows;
      $("mOut").innerHTML = `After ${n} losses in a row you would have lost <b class="neg">${money(tot)}</b> and the next stake in the doubling pattern would be <b>${money(stake)}</b>.` + (bust ? `<br><b class="neg">Your balance cannot cover the stake after loss #${bust}.</b>` : "") + `<br>Doubling after losses grows stakes fast and does not change the odds.`; }
  }
  ["oc", "acc", "accStake", "evm", "evp", "kodds", "kp", "mbase", "mn"].forEach(id => $(id).addEventListener("input", calc));


  // ---- safeguards
  const cfg = k => Number(S()[k]) || 0;
  ["maxpct", "lockMin", "breakMin", "breakRounds"].forEach(k => {
    $(k).value = S()[k] || "";
    $(k).addEventListener("input", e => { S()[k] = e.target.value; A.save(); safeguards(); });
  });
  const sessRounds = () => S().rounds.filter(r => r.t >= S().sessionStart);
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function limitsHit() {
    const s = S(), sr = sessRounds(), sp = sr.reduce((a, r) => a + profitOf(r), 0);
    const today = s.rounds.filter(r => dayKey(r.t) === dayKey(Date.now())).reduce((a, r) => a + profitOf(r), 0);
    if (cfg("limit") > 0 && -sp >= cfg("limit")) return "loss limit";
    if (cfg("target") > 0 && today >= cfg("target")) return "daily target";
    return null;
  }
  function safeguards() {
    const s = S(), now = Date.now();
    const lm = $("lockMsg"), locked = (s.lockUntil || 0) > now;
    lm.hidden = !locked;
    if (locked) lm.firstElementChild.textContent = `Cool-off: you reached your ${s.lockReason || "limit"}. Take a break for ${mmss(s.lockUntil - now)}. `;
    const sr = sessRounds(), el = now - s.sessionStart, bm = $("breakMsg");
    if (s.snoozeFor !== s.sessionStart) { s.snoozeFor = s.sessionStart; s.snoozeUntil = 0; s.snoozeRounds = 0; }
    const byTime = cfg("breakMin") > 0 && el >= cfg("breakMin") * 60000 && now >= (s.snoozeUntil || 0);
    const byRounds = cfg("breakRounds") > 0 && sr.length - (s.snoozeRounds || 0) >= cfg("breakRounds");
    bm.hidden = !(byTime || byRounds);
    if (!bm.hidden) bm.firstElementChild.textContent = `Break reminder: ${Math.floor(el / 60000)} min and ${sr.length} rounds this session. Stand up, drink water, check your limits.`;
  }
  $("snooze").addEventListener("click", () => { const s = S(); s.snoozeUntil = Date.now() + (cfg("breakMin") || 15) * 60000; s.snoozeRounds = sessRounds().length; A.save(); safeguards(); });
  $("unlock").addEventListener("click", () => { S().lockUntil = 0; A.save(); safeguards(); });
  setInterval(safeguards, 1000);

  // capture phase: runs before the add-round handler, can block it
  $("form").addEventListener("submit", e => {
    const s = S();
    if ((s.lockUntil || 0) > Date.now()) { e.preventDefault(); e.stopImmediatePropagation(); safeguards(); return; }
    const stake = num("stake"), mp = cfg("maxpct"), bal = A.bankNow();
    if (mp > 0 && bal > 0 && stake > bal * mp / 100 &&
        !confirm(`This stake is ${(stake / bal * 100).toFixed(1)}% of your balance (your limit is ${mp}%). Place it anyway?`)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  // bubble phase: runs after the round is saved
  $("form").addEventListener("submit", () => {
    const s = S(), why = limitsHit(), mins = s.lockMin === undefined || s.lockMin === "" ? 15 : cfg("lockMin");
    if (why && mins > 0 && !((s.lockUntil || 0) > Date.now())) { s.lockUntil = Date.now() + mins * 60000; s.lockReason = why; A.save(); }
    safeguards();
  });

  // ---- weekly review
  function weekly() {
    const s = S(), now = Date.now(), W = 7 * 864e5;
    const cur = s.rounds.filter(r => r.t > now - W), prev = s.rounds.filter(r => r.t <= now - W && r.t > now - 2 * W);
    const P = rs => rs.reduce((a, r) => a + profitOf(r), 0);
    let streak = 0, best = 0; cur.forEach(r => { streak = r.result === "lost" ? streak + 1 : 0; best = Math.max(best, streak); });
    let over = 0; const lim = cfg("limit");
    if (lim > 0) { const byDay = {}; cur.forEach(r => (byDay[dayKey(r.t)] = byDay[dayKey(r.t)] || []).push(r));
      Object.values(byDay).forEach(rs => { let c = 0; rs.forEach(r => { if (-c >= lim) over++; c += profitOf(r); }); }); }
    const c = (l, v, k = "") => `<div><span>${l}</span><b class="${k}">${esc(v)}</b></div>`;
    $("weekly").innerHTML = c("Profit / loss", money(P(cur)), cls(P(cur))) + c("Previous 7 days", money(P(prev)), cls(P(prev))) + c("Rounds", cur.length) +
      c("Win rate", cur.length ? (cur.filter(r => r.result === "won").length / cur.length * 100).toFixed(0) + "%" : "-") +
      c("Biggest stake", cur.length ? fmt(Math.max(...cur.map(r => r.stake))) : "-") + c("Average stake", cur.length ? fmt(cur.reduce((a, r) => a + r.stake, 0) / cur.length) : "-") +
      c("Longest losing run", best) + c("Rounds past daily loss limit", lim > 0 ? over : "set a limit", over > 0 ? "neg" : "");
    $("weeklyNote").textContent = over > 0 ? "You kept playing after losing your daily limit. That is the pattern the limit is there to stop." : "Compare each week with the last. The goal is playing within limits, not winning every day.";
  }

  A.extra = () => { extra(); calc(); weekly(); safeguards(); };
  let t = "track"; try { t = localStorage.getItem("aviator-tab") || "track"; } catch (e) {}
  show(["track", "stats", "money", "tools"].includes(t) ? t : "track");
})();
