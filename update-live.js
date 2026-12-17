const fs = require("fs");
const nm = n => n.replace(/ (FC|AFC)$/, "").replace("Manchester City", "Man City").replace("Manchester United", "Man United").replace("Nottingham Forest", "Nottm Forest").replace("Tottenham Hotspur", "Tottenham").replace("Newcastle United", "Newcastle").replace("Brighton & Hove Albion", "Brighton").replace("Leeds United", "Leeds");
const save = o => fs.writeFileSync("live.json", JSON.stringify(Object.assign({ updated: new Date().toISOString() }, o), null, 1));
(async () => {
  try {
    if (!process.env.FOOTBALL_DATA_KEY) { save({ matches: [], error: "The secret FOOTBALL_DATA_KEY is missing or empty." }); return; }
    const d1 = new Date(), d2 = new Date(Date.now() + 7*864e5);
const f = x => x.toISOString().slice(0, 10);
const r = await fetch("https://api.football-data.org/v4/matches?dateFrom=" + f(d1) + "&dateTo=" + f(d2), { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_KEY } });
    if (!r.ok) { save({ matches: [], error: "API " + r.status + ": " + (await r.text()).slice(0, 160) }); return; }
    const j = await r.json();
    save({ matches: (j.matches || []).map(m => ({ home: nm(m.homeTeam.name), away: nm(m.awayTeam.name), status: m.status,date: m.utcDate, hg: m.score && m.score.fullTime ? m.score.fullTime.home : null, ag: m.score && m.score.fullTime ? m.score.fullTime.away : null })) });
  } catch (e) { save({ matches: [], error: String(e).slice(0, 160) }); }
})();