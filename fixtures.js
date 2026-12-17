(() => {
  const host = document.getElementById("tab-tools");
  if (!host) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const card = document.createElement("section");
  card.id = "fixtures";
  card.style.cssText = "margin:12px 0;padding:12px 14px;border:1px solid #8884;border-radius:12px";
  card.innerHTML = "<h3 style='margin:0 0 6px'>Upcoming matches</h3><div id='fxBody'>Loading...</div>";
  host.insertBefore(card, host.firstChild);
  const body = card.querySelector("#fxBody");
  fetch("fixtures.json?v=" + Date.now(), { cache: "no-store" })
    .then(r => r.json())
    .then(d => {
      const now = Date.now() - 2 * 3600e3;
      const ms = (d.matches || []).filter(m => new Date(m.t).getTime() > now).sort((a, b) => new Date(a.t) - new Date(b.t));
      if (!ms.length) { body.textContent = "No upcoming matches in the list. It updates daily."; return; }
      let day = "", h = "";
      ms.forEach(m => {
        const dt = new Date(m.t), k = dt.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
        if (k !== day) { day = k; h += `<div style="margin:10px 0 4px;font-weight:600">${esc(k)}</div>`; }
        const pr = m.p ? `<div style="font-size:13px;opacity:.75">Home ${m.p[0].toFixed(0)}% · Draw ${m.p[1].toFixed(0)}% · Away ${m.p[2].toFixed(0)}%</div>` : "";
        h += `<div style="padding:6px 0;border-top:1px solid #8883"><b>${esc(m.home)}</b> vs <b>${esc(m.away)}</b> <span style="opacity:.75">· ${dt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>${pr}</div>`;
      });
      h += `<div style="margin-top:8px;font-size:12px;opacity:.7">${esc(d.league || "")} · updated ${new Date(d.updated).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}. Favourites still lose often. Bet only within your limits.</div>`;
      body.innerHTML = h;
    })
    .catch(() => { body.textContent = "Could not load matches."; });
})();const vc = document.createElement("script"); vc.src = "value.js"; document.body.appendChild(vc);const lv = document.createElement("script"); lv.src = "live.js"; document.body.appendChild(lv);