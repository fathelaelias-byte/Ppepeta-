(() => {
  const host = document.getElementById("tab-tools");
  if (!host) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const card = document.createElement("section");
  card.id = "valuecheck";
  card.style.cssText = "margin:12px 0;padding:12px 14px;border:1px solid #8884;border-radius:12px";
  card.innerHTML = '<h3 style="margin:0 0 6px">Odds value check</h3>' +
    '<div style="font-size:13px;opacity:.75;margin-bottom:8px">Compare Betika\'s odds with the model chance. It cannot predict the winner.</div>' +
    '<label>Match<br><select id="vcMatch" style="width:100%;padding:8px"></select></label><br>' +
    '<label>Pick<br><select id="vcPick" style="width:100%;padding:8px"><option value="0">Home win</option><option value="1">Draw</option><option value="2">Away win</option></select></label><br>' +
    '<label>Betika odds<br><input id="vcOdds" type="number" step="0.01" inputmode="decimal" placeholder="e.g. 1.45" style="width:100%;padding:8px"></label><br>' +
    '<label>Chance of winning (%)<br><input id="vcChance" type="number" step="0.1" inputmode="decimal" placeholder="filled from model, or type your own" style="width:100%;padding:8px"></label>' +
    '<div id="vcOut" style="margin-top:10px;line-height:1.6">Enter the odds to see the result.</div>';
  const fx = document.getElementById("fixtures");
  if (fx && fx.nextSibling) host.insertBefore(card, fx.nextSibling); else if (fx) host.appendChild(card); else host.insertBefore(card, host.firstChild);
  const $ = id => card.querySelector("#" + id);
  let ms = [];
  const fill = () => {
    const m = ms[+$("vcMatch").value], k = +$("vcPick").value;
    $("vcChance").value = m && m.p ? m.p[k] : "";
    calc();
  };
  function calc() {
    const o = parseFloat($("vcOdds").value), c = parseFloat($("vcChance").value), out = $("vcOut");
    if (!(o > 1)) { out.textContent = "Enter odds above 1.00."; return; }
    if (!(c > 0 && c < 100)) { out.innerHTML = "Betika's odds imply a <b>" + (100 / o).toFixed(1) + "%</b> chance. Enter your chance (0 to 100) to compare."; return; }
    const imp = 100 / o, ev = c / 100 * o * 100 - 100, edge = c - imp;
    let v;
    if (ev <= 0) v = '<b style="color:#b91c1c">Poor value.</b> Over time this bet loses money at these numbers.';
    else if (ev < 5) v = "<b>Small edge on paper.</b> Too small to trust, since the chance is a rough estimate.";
    else v = "<b>Looks like value on paper,</b> but check the chance is realistic. Stake small and within your limit.";
    $("vcOut").innerHTML = "Odds imply: <b>" + imp.toFixed(1) + "%</b><br>Chance used: <b>" + c.toFixed(1) + "%</b> (" + (edge >= 0 ? "+" : "") + edge.toFixed(1) + " pts)<br>Expected result per 100 staked: <b>" + (ev >= 0 ? "+" : "") + ev.toFixed(1) + "</b><br>" + v + '<div style="font-size:12px;opacity:.7;margin-top:6px">Even a 70% chance loses 3 times in 10. Bet only what you can afford to lose.</div>';
  }
  fetch("fixtures.json?v=" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(d => {
    const now = Date.now() - 2 * 3600e3;
    ms = (d.matches || []).filter(m => new Date(m.t).getTime() > now).sort((a, b) => new Date(a.t) - new Date(b.t));
    $("vcMatch").innerHTML = ms.map((m, i) => '<option value="' + i + '">' + esc(m.home) + " vs " + esc(m.away) + "</option>").join("") || '<option value="-1">No matches listed</option>';
    fill();
  }).catch(() => { $("vcMatch").innerHTML = '<option value="-1">No matches loaded</option>'; });
  $("vcMatch").addEventListener("change", fill);
  $("vcPick").addEventListener("change", fill);
  $("vcOdds").addEventListener("input", calc);
  $("vcChance").addEventListener("input", calc);
})();