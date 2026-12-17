const fs = require("fs");
const nm = n => n.replace(/ (FC|AFC)$/, "").replace("Manchester City", "Man City").replace("Manchester United", "Man United").replace("Nottingham Forest", "Nottm Forest").replace("Tottenham Hotspur", "Tottenham").replace("Newcastle United", "Newcastle").replace("Brighton & Hove Albion", "Brighton").replace("Leeds United", "Leeds");
(async () => {
  const r = await fetch("https://api.football-data.org/v4/competitions/PL/matches?status=IN_PLAY,PAUSED,LIVE", { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_KEY } });
  if (!r.ok) { console.error("API error", r.status, await r.text()); process.exit(1); }
  const j = await r.json();
  const matches = (j.matches || []).map(m => ({ home: nm(m.homeTeam.name), away: nm(m.awayTeam.name), status: m.status, hg: m.score && m.score.fullTime ? m.score.fullTime.home : null, ag: m.score && m.score.fullTime ? m.score.fullTime.away : null }));
  fs.writeFileSync("live.json", JSON.stringify({ updated: new Date().toISOString(), matches }, null, 1));
  console.log("Live matches:", matches.length);
})();