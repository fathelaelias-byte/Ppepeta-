const fs = require("fs");
const names = { "Manchester City FC": "Man City", "Manchester United FC": "Man United", "Nottingham Forest FC": "Nottm Forest", "Tottenham Hotspur FC": "Tottenham", "Newcastle United FC": "Newcastle", "Brighton & Hove Albion FC": "Brighton", "Crystal Palace FC": "Crystal Palace", "Aston Villa FC": "Aston Villa", "AFC Bournemouth": "Bournemouth", "Leeds United FC": "Leeds", "Coventry City FC": "Coventry", "Ipswich Town FC": "Ipswich", "Hull City AFC": "Hull" };
const nm = n => names[n] || n.replace(/ (FC|AFC)$/, "");
(async () => {
  const from = new Date(), to = new Date(Date.now() + 7 * 864e5);
  const f = d => d.toISOString().slice(0, 10);
  const url = `https://api.football-data.org/v4/competitions/PL/matches?dateFrom=${f(from)}&dateTo=${f(to)}`;
  const r = await fetch(url, { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_KEY } });
  if (!r.ok) { console.error("API error", r.status, await r.text()); process.exit(1); }
  const j = await r.json();
  const matches = (j.matches || []).filter(m => ["SCHEDULED", "TIMED"].includes(m.status))
    .map(m => ({ home: nm(m.homeTeam.name), away: nm(m.awayTeam.name), t: m.utcDate }));
  fs.writeFileSync("fixtures.json", JSON.stringify({ updated: new Date().toISOString(), league: "Premier League", matches }, null, 1));
  console.log("Wrote", matches.length, "matches");
})();