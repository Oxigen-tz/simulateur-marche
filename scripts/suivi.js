/* Données du simulateur. Lancé par GitHub Actions (node scripts/suivi.js) :
   1. télécharge 5 ans de prix journaliers Yahoo Finance pour 11 marchés ;
   2. construit le site dans site/ (page + market-data.json) ;
   3. écrit donnees/indicateurs.json : indicateurs calculés sur les séances TERMINÉES + position « théorique »
      de la stratégie de l'agent sur chaque marché. Les agents lisent ce fichier (le cloud de Claude n'a pas accès à Yahoo).
   Argent fictif, aucun ordre réel. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Sim, setCapital } = require('./engine.js');
const ROOT = path.join(__dirname, '..'), SITE = path.join(ROOT, 'site'), DONNEES = path.join(ROOT, 'donnees');
vm.runInThisContext('var window = globalThis;\n' + fs.readFileSync(path.join(ROOT, 'web', 'agent-content.js'), 'utf8')); // A_STRATS + AGENT_CONTENT
const SYMS = { '^GSPC': 'S&P 500', '^FCHI': 'CAC 40', '^IXIC': 'Nasdaq', '^NDX': 'Nasdaq-100', '^GDAXI': 'DAX', '^STOXX50E': 'Euro Stoxx 50', 'BTC-USD': 'Bitcoin', 'ETH-USD': 'Ethereum', 'GC=F': 'Or', 'CL=F': 'Pétrole WTI', 'EURUSD=X': 'EUR/USD' };
const r6 = x => x == null ? null : +x.toPrecision(6);

async function load(sym) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5y&interval=1d`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(sym + ' HTTP ' + r.status);
  const j = (await r.json()).chart.result[0], q = j.indicators.quote[0], off = j.meta.gmtoffset || 0;
  const s = { d: [], o: [], h: [], l: [], c: [], v: [], prix: j.meta.regularMarketPrice, heure: (j.meta.regularMarketTime || 0) * 1000 };
  j.timestamp.forEach((t, i) => {
    if ([q.open[i], q.high[i], q.low[i], q.close[i]].some(x => x == null)) return;
    const d = new Date((t + off) * 1000).toISOString().slice(0, 10);
    if (s.d.length && s.d[s.d.length - 1] === d) ['d', 'o', 'h', 'l', 'c', 'v'].forEach(k => s[k].pop());
    s.d.push(d); s.o.push(q.open[i]); s.h.push(q.high[i]); s.l.push(q.low[i]); s.c.push(q.close[i]); s.v.push(q.volume[i] || 0);
  });
  return s;
}
// Séances terminées seulement : la bougie du jour en cours est provisoire.
function completed(sym, s) {
  const now = new Date(), today = now.toISOString().slice(0, 10), last = s.d[s.d.length - 1];
  const drop = sym.endsWith('-USD') ? last >= today : (last >= today && now.getUTCHours() < 22);
  if (!drop) return s;
  const n = s.d.length - 1, o = {}; for (const k of ['d', 'o', 'h', 'l', 'c', 'v']) o[k] = s[k].slice(0, n); return o;
}

(async () => {
  setCapital(100);
  const raw = {}, done = {};
  for (const sym of Object.keys(SYMS)) { try { raw[sym] = await load(sym); done[sym] = completed(sym, raw[sym]) } catch (e) { console.error('Données indisponibles pour', sym, e.message) } }
  if (Object.keys(raw).length < 8) { console.error('Trop peu de marchés téléchargés, arrêt.'); process.exit(1) }

  // Site
  fs.mkdirSync(SITE, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'web'))) fs.copyFileSync(path.join(ROOT, 'web', f), path.join(SITE, f));
  const pageData = {};
  for (const sym of Object.keys(raw)) { const x = raw[sym]; pageData[sym] = { name: SYMS[sym], rows: x.d.map((d, k) => [d, r6(x.o[k]), r6(x.h[k]), r6(x.l[k]), r6(x.c[k]), x.v[k]]) } }
  fs.writeFileSync(path.join(SITE, 'market-data.json'), JSON.stringify(pageData));

  // Indicateurs pour les agents
  const [trend, rsi2] = A_STRATS();
  const out = { genere: new Date().toISOString(), note: 'Indicateurs sur séances terminées (clôture). Donchian = fenêtre des N séances précédentes, sans le jour. ATR de Wilder. Calculés par scripts/suivi.js à partir de Yahoo Finance.', marches: {} };
  for (const sym of Object.keys(done)) {
    const s = done[sym], n = s.c.length, i = n - 1;
    const sim = new Sim(s, trend, Math.max(260, n - 500), 0); sim.sym = sym; sim.sizing = 'full'; while (sim.step());
    const I = sim.I, a = I('atr', 20);
    let sA = 0, kA = 0; for (let k = Math.max(0, i - 249); k <= i; k++) if (a[k] != null) { sA += a[k]; kA++ }
    const m50 = I('sma', 50)[i], m200 = I('sma', 200)[i], c = s.c[i];
    const h20 = I('hi', 20), l20 = I('lo', 20);
    const signalLong = c > h20[i] && s.c[i - 1] <= h20[i - 1] && m50 > m200 && c > m200;
    const signalShort = c < l20[i] && s.c[i - 1] >= l20[i - 1] && m50 < m200 && c < m200;
    const alt = new Sim(s, rsi2, Math.max(260, n - 60), 0); alt.sym = sym; while (alt.step());
    out.marches[sym] = {
      nom: SYMS[sym], derniereSeance: s.d[i], cloture: r6(c), prixDuMoment: r6(raw[sym].prix), heurePrix: new Date(raw[sym].heure).toISOString(),
      dernieresClotures: s.d.slice(-5).map((d, k) => [d, r6(s.c[n - 5 + k])]),
      sma5: r6(I('sma', 5)[i]), sma50: r6(m50), sma200: r6(m200),
      donchianHaut20: r6(h20[i]), donchianBas20: r6(l20[i]), donchianHaut55: r6(I('hi', 55)[i]), donchianBas55: r6(I('lo', 55)[i]),
      atr20: r6(a[i]), atrMoy250: r6(sA / kA), rsi2: r6(I('rsi', 2)[i]),
      alignement: m50 > m200 && c > m200 ? 'haussier' : m50 < m200 && c < m200 ? 'baissier' : 'contradictoire',
      signalEntreeDuJour: signalLong ? 'achat' : signalShort ? 'vente' : null,
      theorique: sim.pos ? { sens: sim.pos > 0 ? 'achat' : 'vente', dateEntree: s.d[sim.entry.i], prixEntree: r6(sim.entry.p), stopSuiveur: r6(sim.stop), distanceStopEnATR: r6(Math.abs(c - sim.stop) / a[i]), sortiePrevue: sim.pending === 0 } : null,
      alternativeRSI2: alt.pos ? (alt.pos > 0 ? 'achat en cours' : 'vente en cours') : (alt.pending === 1 ? 'signal achat' : alt.pending === -1 ? 'signal vente' : 'aucun'),
    };
  }
  fs.mkdirSync(DONNEES, { recursive: true });
  fs.writeFileSync(path.join(DONNEES, 'indicateurs.json'), JSON.stringify(out, null, 1));
  const resume = Object.values(out.marches).map(m => `${m.nom}: ${m.alignement}${m.signalEntreeDuJour ? ', SIGNAL ' + m.signalEntreeDuJour : ''}${m.theorique ? ', théorique ' + m.theorique.sens + ' (stop ' + m.theorique.stopSuiveur + ')' : ''}`).join(' | ');
  console.log('Site et indicateurs à jour. ' + resume);
})();
