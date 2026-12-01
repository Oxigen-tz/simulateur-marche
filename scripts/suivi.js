/* Données du simulateur. Lancé par GitHub Actions (node scripts/suivi.js) :
   1. télécharge les prix journaliers Yahoo Finance des 96 marchés de scripts/univers.js
      (5 ans pour les 11 marchés du simulateur, à chaque passage ; 2 ans pour les autres, rafraîchis toutes les ~50 min) ;
   2. construit le site dans site/ (page + market-data.json + univers.json) ;
   3. écrit donnees/indicateurs.json : indicateurs calculés sur les séances TERMINÉES + position « théorique »
      de la stratégie de l'agent sur chaque marché. Les agents lisent ce fichier (le cloud de Claude n'a pas accès à Yahoo).
   Argent fictif, aucun ordre réel. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Sim, setCapital } = require('./engine.js');
const { UNIVERS, PAR_SYM, CORE } = require('./univers.js');
const ROOT = path.join(__dirname, '..'), SITE = path.join(ROOT, 'site'), DONNEES = path.join(ROOT, 'donnees'), FICHIER = path.join(DONNEES, 'indicateurs.json');
vm.runInThisContext('var window = globalThis;\n' + fs.readFileSync(path.join(ROOT, 'web', 'agent-content.js'), 'utf8')); // A_STRATS + AGENT_CONTENT
const r6 = x => x == null || !isFinite(x) ? null : +x.toPrecision(6);

async function load(sym, range) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=1d`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(sym + ' HTTP ' + r.status);
  const j = (await r.json()).chart.result[0], q = j.indicators.quote[0], off = j.meta.gmtoffset || 0;
  const s = { d: [], o: [], h: [], l: [], c: [], v: [], prix: j.meta.regularMarketPrice, heure: (j.meta.regularMarketTime || 0) * 1000, devise: j.meta.currency };
  (j.timestamp || []).forEach((t, i) => {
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
// Cotations détaillées Yahoo (dates de résultats des entreprises, VIX…) : nécessitent un cookie et un « crumb » publics.
async function yahooQuotes(symbols) {
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36' };
  const r1 = await fetch('https://fc.yahoo.com', { headers: UA, redirect: 'manual' });
  const cookie = (r1.headers.getSetCookie ? r1.headers.getSetCookie() : [r1.headers.get('set-cookie')]).filter(Boolean).map(c => c.split(';')[0]).join('; ');
  const crumb = await (await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { ...UA, Cookie: cookie } })).text();
  const out = {};
  for (let k = 0; k < symbols.length; k += 40) {
    const r = await fetch(`https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols.slice(k, k + 40).join(','))}&crumb=${encodeURIComponent(crumb)}`, { headers: { ...UA, Cookie: cookie } });
    if (!r.ok) throw new Error('quote HTTP ' + r.status);
    for (const q of (await r.json()).quoteResponse.result) out[q.symbol] = q;
  }
  return out;
}
async function parallele(items, n, f) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()) })) }

function indicateurs(sym, s, prix, heure) {
  const [trend, rsi2] = A_STRATS();
  const n = s.c.length, i = n - 1;
  if (n < 260) return null;
  const sim = new Sim(s, trend, Math.max(260, n - 500), 0); sim.sym = sym; sim.sizing = 'full'; while (sim.step());
  const I = sim.I, a = I('atr', 20);
  let sA = 0, kA = 0; for (let k = Math.max(0, i - 249); k <= i; k++) if (a[k] != null) { sA += a[k]; kA++ }
  const m50 = I('sma', 50)[i], m200 = I('sma', 200)[i], c = s.c[i], h20 = I('hi', 20), l20 = I('lo', 20);
  const signalLong = c > h20[i] && s.c[i - 1] <= h20[i - 1] && m50 > m200 && c > m200;
  const signalShort = c < l20[i] && s.c[i - 1] >= l20[i - 1] && m50 < m200 && c < m200;
  const alt = new Sim(s, rsi2, Math.max(260, n - 60), 0); alt.sym = sym; while (alt.step());
  const u = PAR_SYM[sym];
  return {
    nom: u.nom, type: u.type, frais: u.frais, derniereSeance: s.d[i], cloture: r6(c), prixDuMoment: r6(prix), heurePrix: new Date(heure).toISOString(),
    dernieresClotures: s.d.slice(-5).map((d, k) => [d, r6(s.c[n - 5 + k])]),
    sma5: r6(I('sma', 5)[i]), sma50: r6(m50), sma200: r6(m200),
    donchianHaut20: r6(h20[i]), donchianBas20: r6(l20[i]), donchianHaut55: r6(I('hi', 55)[i]), donchianBas55: r6(I('lo', 55)[i]),
    atr20: r6(a[i]), atrMoy250: r6(sA / kA), rsi2: r6(I('rsi', 2)[i]),
    alignement: m50 > m200 && c > m200 ? 'haussier' : m50 < m200 && c < m200 ? 'baissier' : 'contradictoire',
    distanceCassureEnATR: r6(m50 > m200 && c > m200 ? (h20[i] - c) / a[i] : m50 < m200 && c < m200 ? (c - l20[i]) / a[i] : null),
    signalEntreeDuJour: signalLong ? 'achat' : signalShort ? 'vente' : null,
    theorique: sim.pos ? { sens: sim.pos > 0 ? 'achat' : 'vente', dateEntree: s.d[sim.entry.i], prixEntree: r6(sim.entry.p), stopSuiveur: r6(sim.stop), distanceStopEnATR: r6(Math.abs(c - sim.stop) / a[i]), sortiePrevue: sim.pending === 0 } : null,
    alternativeRSI2: alt.pos ? (alt.pos > 0 ? 'achat en cours' : 'vente en cours') : (alt.pending === 1 ? 'signal achat' : alt.pending === -1 ? 'signal vente' : 'aucun'),
    // Ce qu'aurait donné la stratégie actuelle sur la période (100 € engagés à chaque trade, frais compris), face à « acheter et garder »
    testPasse: { debut: s.d[sim.start], fin: s.d[i], resultat: r6(sim.eq[sim.eq.length - 1] / 100 - 1), acheterGarder: r6(sim.bh[sim.bh.length - 1] / 100 - 1), trades: sim.trades.length, gagnants: sim.trades.filter(t => t.pnl > 0).length, pireChute: r6(sim.maxDD) },
    maj: new Date().toISOString(),
  };
}

(async () => {
  setCapital(100);
  let ancien = { marches: {} }; try { ancien = JSON.parse(fs.readFileSync(FICHIER, 'utf8')) } catch (e) { }
  const vieux = sym => { const m = ancien.marches[sym]; return !m || !m.maj || Date.now() - new Date(m.maj) > 50 * 60e3 };
  const raw = {}, out = { genere: new Date().toISOString(), note: 'Indicateurs sur séances terminées (clôture). Donchian = fenêtre des N séances précédentes, sans le jour. ATR de Wilder. distanceCassureEnATR = écart entre la clôture et la cassure du canal 20 jours dans le sens de la tendance (en ATR). Calculés par scripts/suivi.js à partir de Yahoo Finance.', nbMarches: UNIVERS.length, marches: {} };
  const aCharger = UNIVERS.filter(u => u.core || vieux(u.sym));
  await parallele(aCharger, 8, async u => { try { raw[u.sym] = await load(u.sym, u.core ? '5y' : '2y') } catch (e) { console.error('Données indisponibles pour', u.sym, e.message) } });
  if (CORE.filter(s => raw[s]).length < 8) { console.error('Trop peu de marchés téléchargés, arrêt.'); process.exit(1) }

  // Site
  fs.mkdirSync(SITE, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'web'))) fs.copyFileSync(path.join(ROOT, 'web', f), path.join(SITE, f));
  const pageData = {};
  for (const sym of CORE) { const x = raw[sym]; if (x) pageData[sym] = { name: PAR_SYM[sym].nom, rows: x.d.map((d, k) => [d, r6(x.o[k]), r6(x.h[k]), r6(x.l[k]), r6(x.c[k]), x.v[k]]) } }
  fs.writeFileSync(path.join(SITE, 'market-data.json'), JSON.stringify(pageData));
  fs.writeFileSync(path.join(SITE, 'univers.json'), JSON.stringify(UNIVERS));

  // Indicateurs pour les agents (anciennes valeurs conservées pour les marchés non rafraîchis ce passage)
  for (const u of UNIVERS) {
    const x = raw[u.sym];
    if (x) { try { const m = indicateurs(u.sym, completed(u.sym, x), x.prix, x.heure); if (m) { out.marches[u.sym] = m; continue } } catch (e) { console.error('Calcul impossible pour', u.sym, e.message) } }
    if (ancien.marches[u.sym]) out.marches[u.sym] = ancien.marches[u.sym];
  }

  // Contexte (VIX, taux US 10 ans, dollar) et dates des prochains résultats des entreprises
  out.contexte = ancien.contexte || {};
  try {
    const actions = UNIVERS.filter(u => u.type === 'action').map(u => u.sym);
    const Q = await yahooQuotes(['^VIX', '^TNX', 'DX-Y.NYB', ...actions]);
    const ctx = (s, nom) => Q[s] ? { nom, valeur: r6(Q[s].regularMarketPrice), variationJour: r6((Q[s].regularMarketChangePercent || 0) / 100), heure: new Date((Q[s].regularMarketTime || 0) * 1000).toISOString() } : null;
    out.contexte = { vix: ctx('^VIX', 'VIX (indice de la peur)'), taux10ansUS: ctx('^TNX', 'Taux US à 10 ans (%)'), dollarIndex: ctx('DX-Y.NYB', 'Indice dollar (DXY)'), maj: new Date().toISOString() };
    for (const s of actions) {
      const m = out.marches[s], q = Q[s]; if (!m || !q) continue;
      const futurs = [q.earningsTimestamp, q.earningsTimestampStart, q.earningsTimestampEnd].filter(t => t && t * 1000 > Date.now() - 864e5).sort((a, b) => a - b);
      m.prochainsResultats = futurs.length ? new Date(futurs[0] * 1000).toISOString().slice(0, 10) : null;
      m.resultatsDans5Jours = futurs.length ? futurs[0] * 1000 - Date.now() < 5 * 864e5 : false;
    }
  } catch (e) { console.error('Contexte / résultats indisponibles :', e.message) }

  // Test de la stratégie actuelle sur le passé, résumé par famille (page Performance et garde-fou du stratège)
  const fam = {};
  for (const m of Object.values(out.marches)) {
    const t = m.testPasse; if (!t) continue;
    const f = fam[m.type] = fam[m.type] || { marches: 0, somme: 0, sommeBH: 0, trades: 0, gagnants: 0, meilleurs: [] };
    f.marches++; f.somme += t.resultat; f.sommeBH += t.acheterGarder; f.trades += t.trades; f.gagnants += t.gagnants; f.meilleurs.push([m.nom, t.resultat]);
  }
  const tous = Object.values(fam).reduce((a, f) => ({ marches: a.marches + f.marches, somme: a.somme + f.somme, sommeBH: a.sommeBH + f.sommeBH, trades: a.trades + f.trades, gagnants: a.gagnants + f.gagnants }), { marches: 0, somme: 0, sommeBH: 0, trades: 0, gagnants: 0 });
  const resume = f => ({ marches: f.marches, resultatMoyen: r6(f.somme / f.marches), acheterGarderMoyen: r6(f.sommeBH / f.marches), trades: f.trades, tauxGagnants: f.trades ? r6(f.gagnants / f.trades) : null });
  out.testPasse = { note: 'Stratégie actuelle rejouée sur environ 1 à 2 ans de vrais prix, 100 € engagés à chaque trade, frais compris. Résultat moyen par marché, comparé à « acheter et garder ».', strategie: A_STRATS()[0].name, total: resume(tous), parFamille: Object.fromEntries(Object.entries(fam).map(([k, f]) => [k, { ...resume(f), meilleurs: f.meilleurs.sort((a, b) => b[1] - a[1]).slice(0, 3), pires: f.meilleurs.slice(-3).reverse() }])) };
  fs.writeFileSync(path.join(SITE, 'test-passe.json'), JSON.stringify(out.testPasse));

  // Comparatif de stratégies sur la même année de vrais prix (100 € engagés par marché, frais compris).
  // Recalculé quand les 96 marchés ont été téléchargés à ce passage (environ une fois par heure), sinon l'ancien est gardé.
  out.comparatif = ancien.comparatif || null;
  if (Object.keys(raw).length === UNIVERS.length) {
    const [trend, rsi2] = A_STRATS();
    const trendN = n => ({ ...trend, name: `Suivi de tendance Donchian ${n}/20`, signal(i, I, s, pos, sim) {
      const hN = I('hi', n), lN = I('lo', n), m50 = I('sma', 50)[i], m200 = I('sma', 200)[i], a = I('atr', 20)[i];
      if (m200 == null || hN[i - 1] == null || a == null) return null;
      if (pos > 0) { if (s.c[i] < I('lo', 20)[i]) { sim.pendingReason = 'Canal 20 j'; return 0 } return null }
      if (pos < 0) { if (s.c[i] > I('hi', 20)[i]) { sim.pendingReason = 'Canal 20 j'; return 0 } return null }
      if (s.h[i] - s.l[i] > 3 * a) return null;
      if (s.c[i] > hN[i] && s.c[i - 1] <= hN[i - 1] && m50 > m200 && s.c[i] > m200) return 1;
      if (s.c[i] < lN[i] && s.c[i - 1] >= lN[i - 1] && m50 < m200 && s.c[i] < m200) return -1;
      return null } });
    const variantes = [
      { id: 'actuelle', nom: 'Stratégie actuelle (Donchian 20/20, filtre 50/200, stops ATR)', strat: trend },
      { id: 'lente', nom: 'Même stratégie, plus lente (cassure de 55 jours, la version d’origine du stratège)', strat: trendN(55) },
      { id: 'rsi2', nom: 'Retour à la moyenne RSI(2) (l’alternative du stratège)', strat: rsi2 },
    ];
    const res = {}, parMarche = {};
    for (const u of UNIVERS) {
      const s = completed(u.sym, raw[u.sym]), n = s.c.length; if (n < 500) continue;
      const start = n - 250; parMarche[u.sym] = { type: u.type };
      for (const v of variantes) {
        const sm = new Sim(s, v.strat, start, u.frais / 100); sm.sym = u.sym; sm.sizing = 'full'; while (sm.step());
        parMarche[u.sym][v.id] = { r: sm.eq[sm.eq.length - 1] / 100 - 1, dd: sm.maxDD, tr: sm.trades.length, g: sm.trades.filter(t => t.pnl > 0).length };
        if (v.id === 'actuelle') parMarche[u.sym].bh = { r: sm.bh[sm.bh.length - 1] / 100 - 1, dd: (() => { let pk = -Infinity, d = 0; for (const x of sm.bh) { pk = Math.max(pk, x); d = Math.min(d, x / pk - 1) } return d })(), tr: 1, g: sm.bh[sm.bh.length - 1] > 100 ? 1 : 0 };
      }
      const A = parMarche[u.sym].actuelle, B = parMarche[u.sym].bh;
      parMarche[u.sym].coeur = { r: (A.r + B.r) / 2, dd: (A.dd + B.dd) / 2, tr: A.tr, g: A.g };
      parMarche[u.sym].familles = ['crypto', 'matiere', 'devise'].includes(u.type) ? A : { r: 0, dd: 0, tr: 0, g: 0 };
    }
    const lignes = [...variantes.map(v => [v.id, v.nom]),
      ['coeur', 'Cœur + satellite : moitié achetée et gardée, moitié avec la stratégie actuelle'],
      ['familles', 'Stratégie actuelle sur cryptos, matières premières et devises seulement (le reste reste en cash) — choix fait après coup, résultat flatté'],
      ['bh', 'Acheter et garder (référence)']];
    const agr = (ids, cle) => { const L = ids.map(s => parMarche[s][cle]); const m = k => L.reduce((a, x) => a + x[k], 0) / L.length; const tr = L.reduce((a, x) => a + x.tr, 0), g = L.reduce((a, x) => a + x.g, 0); return { resultatMoyen: r6(m('r')), pireChuteMoyenne: r6(m('dd')), trades: tr, tauxGagnants: tr ? r6(g / tr) : null, marchesGagnants: L.filter(x => x.r > 0).length, marches: L.length } };
    const syms = Object.keys(parMarche), types = [...new Set(syms.map(s => parMarche[s].type))];
    out.comparatif = { genere: new Date().toISOString(), periode: 'environ 1 an (250 dernières séances terminées)', note: '100 € engagés sur chaque marché pour chaque stratégie, frais compris, sans financement de nuit. Résultat moyen par marché. Les chiffres passés ne garantissent rien pour la suite.',
      strategies: lignes.map(([id, nom]) => ({ id, nom, total: agr(syms, id), parFamille: Object.fromEntries(types.map(t => [t, agr(syms.filter(s => parMarche[s].type === t), id)])) })) };
  }
  if (out.comparatif) fs.writeFileSync(path.join(SITE, 'comparatif.json'), JSON.stringify(out.comparatif));

  // Derniers cours de tous les marchés pour la page des trades (repli quand le relais en direct ne répond pas)
  const cours = {};
  for (const u of UNIVERS) { const x = raw[u.sym]; if (x) cours[u.sym] = { prix: r6(x.prix), prev: r6(x.c.length > 1 ? (x.d[x.d.length - 1] === new Date(x.heure).toISOString().slice(0, 10) ? x.c[x.c.length - 2] : x.c[x.c.length - 1]) : null), heure: new Date(x.heure).toISOString() } }
  fs.writeFileSync(path.join(SITE, 'cours.json'), JSON.stringify({ maj: new Date().toISOString(), cours }));
  fs.mkdirSync(DONNEES, { recursive: true });
  fs.writeFileSync(FICHIER, JSON.stringify(out, null, 1));
  const M = Object.values(out.marches);
  console.log(`Site et indicateurs à jour : ${M.length}/${UNIVERS.length} marchés (${aCharger.length} téléchargés). Tendance nette : ${M.filter(m => m.alignement !== 'contradictoire').length}. Signaux du jour : ${M.filter(m => m.signalEntreeDuJour).map(m => m.nom + ' ' + m.signalEntreeDuJour).join(', ') || 'aucun'}. Positions théoriques : ${M.filter(m => m.theorique).map(m => m.nom + ' ' + m.theorique.sens).join(', ') || 'aucune'}.`);
})();
