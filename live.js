(() => {
  const host = document.getElementById("tab-tools");
  if (!host) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const card = document.createElement("section");
  card.id = "livecard";
  card.style.cssText = "margin:12px 0;padding:12px 14px;border:1px solid #8884;border-radius:12px";
  card.innerHTML = '<h3 style="margin:0 0 6px">Live scores</h3><div id="lvBody">Loading...</div>';
  host.insertBefore(card, host.firstChild);
  const body = card.querySelector("#lvBody");
  const load = () => fetch("live.json?v=" + Date.now(), { cache: "no-store" }).then(r => r.json()).then(d => {
    const ms =const lbl = m => m.status === "IN_PLAY" ? "Live" : m.status === "PAUSED" ? "Half time" : m.status === "FINISHED" ? "Full time" : m.date ? new Date(m.date).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }) : "Upcoming";
const ms = (d.matches || []).filter(m => m.status !== "POSTPONED" && m.status !== "CANCELLED").sort((a, b) => (a.date || "").localeCompare(b.date || "")).slice(0, 30); (d.matches || []).filter(m => m.status === "IN_PLAY" || m.status === "PAUSED");    if (d.error) { body.textContent = "Update error: " + d.error; return; }
    const when = d.updated ? new Date(d.updated).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
    body.innerHTML = (ms.length ? ms.map(m => '<div style="padding:6px 0;border-top:1px solid #8883"><b>' + esc(m.home) + "</b> " + (m.hg == null ? "-" : m.hg) + " : " + (m.ag == null ? "-" : m.ag) + " <b>" + esc(m.away) + '</b> <span style="opacity:.7">' + (m.status === "PAUSED" ? "Half time" : "Live") + "</span></div>").join("") : "No live matches right now.") +
      '<div style="margin-top:8px;font-size:12px;opacity:.7">Updated ' + esc(when) + '. Scores can be 10 to 20 minutes behind. Do not rely on them for live betting.</div>';
  }).catch(() => { body.textContent = "Live scores need internet."; });
  load(); setInterval(load, 120000);
})();