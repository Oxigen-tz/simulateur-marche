/* Suivi fictif quotidien : 100 € d'argent FICTIF, stratégie de l'agent trading-stratege, vrais prix Yahoo Finance.
   Lancement : node scripts/suivi.js → construit le site dans site/ (page + données du jour), déployé par GitHub Actions sur GitHub Pages.
   Aucun ordre réel n'est passé. */
const fs = require('fs'), path = require('path');
const { Sim, A_STRATS, setCapital } = require('./engine.js');

const CONFIG = {
  marche: 'GC=F',            // choisi le 26/11/2026 : 1er du classement sur 1 an. Fixe, pour ne pas courir après les performances passées.
  strategie: 'agent-trend',  // suivi de tendance Donchian 55/20 (fiche du 26/11/2026)
  depart: '2026-11-26',
  mise: 100,
  taille: 'full',            // toute la mise à chaque trade
};
const SYMS = { '^GSPC': 'S&P 500', '^FCHI': 'CAC 40', '^IXIC': 'Nasdaq', '^NDX': 'Nasdaq-100', '^GDAXI': 'DAX', '^STOXX50E': 'Euro Stoxx 50', 'BTC-USD': 'Bitcoin', 'ETH-USD': 'Ethereum', 'GC=F': 'Or', 'CL=F': 'Pétrole WTI', 'EURUSD=X': 'EUR/USD' };
const FEES = { '^GSPC': 0.05, '^FCHI': 0.05, '^GDAXI': 0.05, '^NDX': 0.05, '^IXIC': 0.05, '^STOXX50E': 0.05, 'EURUSD=X': 0.05, 'GC=F': 0.08, 'CL=F': 0.08, 'BTC-USD': 0.15, 'ETH-USD': 0.15 };
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'site'), FICHE = path.join(ROOT, 'strategie', 'strategie-du-moment.md');

async function load(sym) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5y&interval=1d`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(sym + ' HTTP ' + r.status);
  const j = (await r.json()).chart.result[0], q = j.indicators.quote[0], off = j.meta.gmtoffset || 0;
  const s = { d: [], o: [], h: [], l: [], c: [], v: [] };
  j.timestamp.forEach((t, i) => {
    if ([q.open[i], q.high[i], q.low[i], q.close[i]].some(x => x == null)) return;
    const d = new Date((t + off) * 1000).toISOString().slice(0, 10);
    if (s.d.length && s.d[s.d.length - 1] === d) { ['d', 'o', 'h', 'l', 'c', 'v'].forEach(k => s[k].pop()) }
    s.d.push(d); s.o.push(q.open[i]); s.h.push(q.high[i]); s.l.push(q.low[i]); s.c.push(q.close[i]); s.v.push(q.volume[i] || 0);
  });
  return s;
}
const strat = id => A_STRATS().find(x => x.id === id);
const PAGE = DIR;
// Ne garde que les séances terminées : la bougie du jour en cours est provisoire et ne doit rien déclencher.
function completed(sym, s) {
  const now = new Date(), today = now.toISOString().slice(0, 10), last = s.d[s.d.length - 1];
  const crypto = sym.endsWith('-USD');
  const drop = crypto ? last >= today : (last >= today && now.getUTCHours() < 22);
  if (!drop) return s;
  const n = s.d.length - 1, o = {}; for (const k of Object.keys(s)) o[k] = s[k].slice(0, n); return o;
}
const r6 = x => +x.toPrecision(6);
function run(s, sym, st, startIdx) {
  const sim = new Sim(s, st, startIdx, FEES[sym] / 100); sim.sym = sym; sim.sizing = CONFIG.taille; while (sim.step()); return sim;
}
const eur = v => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const pct = v => (v >= 0 ? '+' : '') + (v * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %';
const posTxt = p => p > 0 ? 'Acheteur' : p < 0 ? 'Vendeur (pari à la baisse)' : 'Hors marché';

(async () => {
  setCapital(CONFIG.mise);
  const data = {};
  const raw = {};
  for (const sym of Object.keys(SYMS)) { try { raw[sym] = await load(sym); data[sym] = completed(sym, raw[sym]) } catch (e) { console.error('Données indisponibles pour', sym, e.message) } }
  // Données de la page (toutes les bougies, y compris celle du jour, provisoire)
  fs.mkdirSync(PAGE, { recursive: true });
  const pageData = {}; for (const sym of Object.keys(raw)) { const x = raw[sym]; pageData[sym] = { name: SYMS[sym], rows: x.d.map((d, k) => [d, r6(x.o[k]), r6(x.h[k]), r6(x.l[k]), r6(x.c[k]), x.v[k]]) } }
  if (Object.keys(pageData).length < 8) { console.error('Trop peu de marchés téléchargés, déploiement annulé.'); process.exit(1) }
  fs.writeFileSync(path.join(PAGE, 'market-data.json'), JSON.stringify(pageData));
  for (const f of fs.readdirSync(path.join(ROOT, 'web'))) fs.copyFileSync(path.join(ROOT, 'web', f), path.join(PAGE, f));
  const s = data[CONFIG.marche]; if (!s) { console.error('Pas de données pour le marché suivi, arrêt.'); process.exit(1) }

  // 1. Portefeuille fictif suivi depuis le départ
  const startIdx = s.d.findIndex(d => d >= CONFIG.depart);
  if (startIdx < 0) {
    const live = { config: CONFIG, nom: SYMS[CONFIG.marche], majUtc: new Date().toISOString(), date: s.d[s.d.length - 1], valeur: CONFIG.mise, bh: CONFIG.mise, position: 0, stop: null, ordrePrevu: 'aucun (le suivi démarre à la clôture du ' + CONFIG.depart + ')', trades: [], classement: [] };
    fs.writeFileSync(path.join(DIR, 'suivi-fictif.json'), JSON.stringify(live, null, 1));
    fs.writeFileSync(path.join(PAGE, 'suivi-fictif.json'), JSON.stringify(live));
    console.log(`Le suivi démarre à la clôture du ${CONFIG.depart} : séance pas encore terminée. Mise : ${eur(CONFIG.mise)}.`);
    return;
  }
  const sim = run(s, CONFIG.marche, strat(CONFIG.strategie), startIdx);
  const last = s.d.length - 1, eq = sim.eq[sim.eq.length - 1];
  const pending = sim.pending === undefined ? 'aucun' : sim.pending > 0 ? 'ACHAT à l\'ouverture de la prochaine séance' : sim.pending < 0 ? 'VENTE À DÉCOUVERT à l\'ouverture de la prochaine séance' : 'CLÔTURE à l\'ouverture de la prochaine séance';

  // 2. Classement de tous les marchés sur 1 an (info seulement, le marché suivi ne change pas)
  const rank = Object.keys(data).map(sym => { const x = data[sym]; const r = run(x, sym, strat(CONFIG.strategie), Math.max(210, x.c.length - 252)); return { sym, eq: r.eq[r.eq.length - 1], bh: r.bh[r.bh.length - 1], pos: r.pos } }).sort((a, b) => b.eq - a.eq);

  // 3. Fraîcheur de la fiche de l'agent
  let ficheMsg = 'Fiche introuvable : lancer l\'agent trading-stratege.';
  try { const m = fs.readFileSync(FICHE, 'utf8').match(/Date de l'analyse\s*:\s*\**\s*(\d{4}-\d{2}-\d{2})/); if (m) { const age = Math.floor((Date.now() - new Date(m[1])) / 864e5); ficheMsg = `Fiche du ${m[1]} (${age} j)` + (age > 7 ? ' : TROP ANCIENNE, relancer trading-stratege.' : '.') } } catch (e) { }

  const hist = sim.eq.map((v, k) => `| ${s.d[startIdx + k]} | ${s.c[startIdx + k].toFixed(2)} | ${eur(v)} |`).reverse().slice(0, 30);
  const trades = sim.trades.map(t => `| ${t.dir > 0 ? 'Achat' : 'Vente'} | ${t.d0} | ${t.p0.toFixed(2)} | ${t.d1} | ${t.p1.toFixed(2)} | ${eur(t.pnl)} | ${t.reason} |`);
  const md = `# Suivi fictif — ${SYMS[CONFIG.marche]} — mise de ${eur(CONFIG.mise)}
Mis à jour le ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · dernière séance : ${s.d[last]} · argent FICTIF, aucun ordre réel.

## Situation
- Valeur de la mise : **${eur(eq)}** (${pct(eq / CONFIG.mise - 1)} depuis le ${CONFIG.depart})
- Si on avait acheté et gardé : ${eur(sim.bh[sim.bh.length - 1])}
- Position : **${posTxt(sim.pos)}**${sim.pos ? ` depuis le ${s.d[sim.entry.i]} à ${sim.entry.p.toFixed(2)}, stop à ${sim.stop.toFixed(2)}` : ''}
- Ordre prévu : ${pending}
- Pire chute depuis le départ : ${pct(sim.maxDD)} · frais payés : ${eur(sim.feesPaid)}
- ${ficheMsg}

## Trades clôturés
${trades.length ? '| Sens | Entrée | Prix | Sortie | Prix | Résultat | Raison |\n|---|---|---|---|---|---|---|\n' + trades.join('\n') : 'Aucun pour l\'instant.'}

## Historique (30 dernières séances)
| Date | Clôture | Valeur de la mise |
|---|---|---|
${hist.join('\n')}

## Classement des marchés sur 1 an (même stratégie, 100 €, pour information)
| # | Marché | 100 € deviennent | Acheter et garder | Position |
|---|---|---|---|---|
${rank.map((r, k) => `| ${k + 1} | ${SYMS[r.sym]} | ${eur(r.eq)} | ${eur(r.bh)} | ${posTxt(r.pos)} |`).join('\n')}

Ceci n'est pas un conseil financier. Le trading comporte un risque de perte en capital.
`;
  fs.writeFileSync(path.join(DIR, 'suivi-fictif.md'), md);
  const live = { config: CONFIG, nom: SYMS[CONFIG.marche], majUtc: new Date().toISOString(), date: s.d[last], valeur: eq, bh: sim.bh[sim.bh.length - 1], position: sim.pos, stop: sim.stop, ordrePrevu: pending, trades: sim.trades, classement: rank.map(r => ({ sym: r.sym, valeur: r.eq })) };
  fs.writeFileSync(path.join(DIR, 'suivi-fictif.json'), JSON.stringify(live, null, 1));
  fs.writeFileSync(path.join(PAGE, 'suivi-fictif.json'), JSON.stringify(live));
  console.log(`[${s.d[last]}] ${SYMS[CONFIG.marche]} : mise ${eur(eq)} (${pct(eq / CONFIG.mise - 1)}), ${posTxt(sim.pos)}, ordre prévu : ${pending}. 1er du classement 1 an : ${SYMS[rank[0].sym]} (${eur(rank[0].eq)}). ${ficheMsg}`);
})();
