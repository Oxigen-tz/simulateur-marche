/* Contenu produit par les agents trading-stratege et trading-analyste-marche (26/11/2026).
   Source : ~/.claude/trading/strategie-du-moment.md et ~/.claude/trading/analyses/2026-11-26.md */
window.AGENT_CONTENT = {
  date: '26/11/2026',
  assets: ['^GSPC', '^FCHI', 'GC=F', 'EURUSD=X', 'BTC-USD', 'CL=F', '^GDAXI', '^NDX'],
  fees: { '^GSPC': 0.05, '^FCHI': 0.05, '^GDAXI': 0.05, '^NDX': 0.05, '^IXIC': 0.05, '^STOXX50E': 0.05, 'EURUSD=X': 0.05, 'GC=F': 0.08, 'CL=F': 0.08, 'BTC-USD': 0.15, 'ETH-USD': 0.15 },
  regime: "Correction en volatilité haute (VIX autour de 28 le 25/11), hausse des taux attendue à la Fed (9/12) et à la BCE (17/12), dollar fort. Tendances baissières nettes sur l'or, le bitcoin et l'EUR/USD. Les indices actions font des allers-retours violents : le S&P 500 est sous sa moyenne 200 jours alors que sa moyenne 50 jours est encore au-dessus, signal contradictoire.",
  main: {
    name: 'Suivi de tendance Donchian 55/20, filtre 50/200 jours, stops ATR',
    why: "C'est la famille de stratégies la mieux documentée (Moskowitz-Ooi-Pedersen 2012, un siècle de données chez AQR) parmi celles qu'on peut calculer avec les seuls prix journaliers. Il y a aujourd'hui des tendances franches sur plusieurs marchés, et le double filtre évite d'entrer sur les indices actions, dont la structure est contradictoire. Paramètres standards, non optimisés.",
    rules: [
      ['Achat', 'Clôture au-dessus du plus haut des 55 séances précédentes (nouvelle cassure), MM 50 > MM 200 et clôture > MM 200.'],
      ['Vente', 'Vente à découvert dans le cas symétrique : cassure du plus bas 55 jours, MM 50 < MM 200 et clôture < MM 200.'],
      ['Sortie', "Stop initial à 2,5 ATR. Stop suiveur à 3 ATR depuis l'extrême atteint. Clôture qui repasse le canal 20 jours opposé. Après 30 séances si le gain est inférieur à 1 ATR."],
      ['Risque', '0,5 % du capital par trade (0,25 % si la volatilité est extrême), 25 % du capital maximum par position (15 % pour le bitcoin), tailles divisées par 2 si le capital a perdu plus de 15 %.'],
      ['Filtres', "Pas d'entrée si l'ouverture saute de plus de 1 ATR, ni après une bougie de plus de 3 ATR."],
    ],
  },
  alt: {
    name: 'Retour à la moyenne RSI(2) sur indices',
    why: "à préférer si les indices continuent d'alterner chutes et rebonds sans direction. Achat si RSI(2) < 10 au-dessus de la MM 200, revente au-dessus de la MM 5 ou après 10 séances ; vente à découvert à demi-taille si RSI(2) > 95 sous la MM 200. Niveau de preuve plus faible (sources de praticiens)."
  },
  analysis: {
    date: '26/11/2026',
    intro: "Aucune nouvelle entrée aujourd'hui, ni avec la stratégie principale ni avec l'alternative RSI(2). Deux ventes à découvert ouvertes plus tôt en novembre restent en cours, sur l'or et l'EUR/USD ; le simulateur les retrouve aussi. Marché américain fermé le 26/11 (Thanksgiving) : clôtures du 25/11 pour les actifs US.",
    rows: [
      { asset: 'S&P 500', price: '7 182,78', signal: 'Pas de position', cls: 'muted', detail: 'Prix sous la MM 200 mais MM 50 au-dessus : signaux contradictoires, on ne trade pas.' },
      { asset: 'CAC 40', price: '8 108,74', signal: 'Conditions partielles', cls: 'warn', detail: '2 conditions sur 3 pour vendre. Il manque une clôture sous 7 679 (plus bas 55 j).' },
      { asset: 'Or', price: '3 535,80', signal: 'Vente en cours', cls: 'down', detail: 'Entrée le 17/11 vers 3 860. Stop suiveur vers 3 770, gain latent ≈ 2,8 ATR.' },
      { asset: 'EUR/USD', price: '1,0962', signal: 'Vente en cours', cls: 'down', detail: 'Entrée vers 1,105 mi-novembre. Stop suiveur vers 1,1117.' },
      { asset: 'Bitcoin', price: '60 378', signal: 'Pas de position', cls: 'muted', detail: 'Vente possible si la MM 50 passe sous la MM 200 et clôture sous 55 150.' },
      { asset: 'Pétrole WTI', price: '83,68', signal: 'Pas de position', cls: 'muted', detail: 'Seul le prix sous la MM 200 est vérifié.' },
      { asset: 'DAX (RSI 2)', price: '25 215,52', signal: 'Aucun', cls: 'muted', detail: 'Au-dessus de la MM 200 (marge ≈ 0,9 %), RSI(2) ≈ 66 : pas de survente.' },
      { asset: 'Nasdaq-100 (RSI 2)', price: '26 046,90', signal: 'Aucun', cls: 'muted', detail: 'Sous la MM 200, RSI(2) ≈ 39 : il faudrait > 95 pour vendre.' },
    ],
    watch: "À surveiller : séance US raccourcie le 27/11, Fed le 9/12, BCE le 17/12. Les ventes sur l'or et l'EUR/USD peuvent être stoppées par un rebond brutal si la Fed surprend. Limites : prix des contrats à terme (or, pétrole) faussés lors des changements d'échéance, bougies EUR/USD peu fiables sur Yahoo."
  }
};

function A_STRATS() {
  const atrAvg = (sim, i, n) => { const a = sim.I('atr', 20); let s = 0, k = 0; for (let j = Math.max(0, i - n + 1); j <= i; j++) if (a[j] != null) { s += a[j]; k++ } return k ? s / k : null };

  const trend = {
    id: 'agent-trend',
    name: '★ Agent : suivi de tendance Donchian 55/20',
    overlays: [['hi', [55], 'Plus haut 55 j'], ['lo', [55], 'Plus bas 55 j'], ['sma', [200], 'MM 200']],
    signal(i, I, s, pos, sim) {
      const h55 = I('hi', 55), l55 = I('lo', 55), m50 = I('sma', 50)[i], m200 = I('sma', 200)[i], a = I('atr', 20)[i];
      if (m200 == null || h55[i - 1] == null || a == null) return null;
      if (pos > 0) { if (s.c[i] < I('lo', 20)[i]) { sim.pendingReason = 'Canal 20 j'; return 0 } return null }
      if (pos < 0) { if (s.c[i] > I('hi', 20)[i]) { sim.pendingReason = 'Canal 20 j'; return 0 } return null }
      if (s.h[i] - s.l[i] > 3 * a) return null; // bougie géante : on n'entre pas
      const upX = s.c[i] > h55[i] && s.c[i - 1] <= h55[i - 1];
      const dnX = s.c[i] < l55[i] && s.c[i - 1] >= l55[i - 1];
      if (upX && m50 > m200 && s.c[i] > m200) return 1;
      if (dnX && m50 < m200 && s.c[i] < m200) return -1;
      return null;
    },
    allowEntry(sim, i) { const a = sim.I('atr', 20)[i - 1]; return Math.abs(sim.s.o[i] - sim.s.c[i - 1]) <= a },
    size(sim, i, p) {
      const a = sim.I('atr', 20)[i - 1]; if (!a) return 0; const E = sim.cash;
      let r = 0.005; const avg = atrAvg(sim, i - 1, 250); if (avg && a > 1.5 * avg) r = 0.0025;
      if (E / sim.peak - 1 < -0.15) r /= 2;
      const cap = sim.sym === 'BTC-USD' ? 0.15 : 0.25;
      return Math.min(E * r / (2.5 * a), E * cap / p);
    },
    initStop(sim, i, p, dir) { return p - dir * 2.5 * sim.I('atr', 20)[i - 1] },
    onBar(sim, i) {
      const a = sim.I('atr', 20)[i]; const t = sim.entry.ext - sim.pos * 3 * a;
      sim.stop = sim.pos > 0 ? Math.max(sim.stop, t) : Math.min(sim.stop, t);
      if (i - sim.entry.i >= 30 && sim.pos * (sim.s.c[i] - sim.entry.p) < a) { sim.pending = 0; sim.pendingReason = 'Durée max (30 j)' }
    }
  };

  const rsi2 = {
    id: 'agent-rsi2',
    name: '★ Agent (alternative) : RSI(2) retour à la moyenne',
    overlays: [['sma', [200], 'MM 200'], ['sma', [5], 'MM 5']],
    signal(i, I, s, pos, sim) {
      const r = I('rsi', 2)[i], m200 = I('sma', 200)[i], m5 = I('sma', 5)[i], a = I('atr', 20)[i];
      if (r == null || m200 == null || a == null) return null;
      if (pos > 0) { if (s.c[i] > m5) { sim.pendingReason = 'Retour MM 5'; return 0 } if (i - sim.entry.i >= 10) { sim.pendingReason = 'Durée max (10 j)'; return 0 } return null }
      if (pos < 0) { if (s.c[i] < m5) { sim.pendingReason = 'Retour MM 5'; return 0 } if (i - sim.entry.i >= 5) { sim.pendingReason = 'Durée max (5 j)'; return 0 } return null }
      if (s.c[i] > m200 && r < 10 && !(s.c[i - 3] - s.c[i] > 3 * a)) return 1;
      if (s.c[i] < m200 && r > 95) return -1;
      return null;
    },
    size(sim, i, p, dir) { const a = sim.I('atr', 20)[i - 1]; if (!a) return 0; return sim.cash * (dir > 0 ? 0.005 : 0.0025) / (2.5 * a) },
    initStop(sim, i, p, dir) { return p - dir * 2.5 * sim.I('atr', 20)[i - 1] }
  };

  return [trend, rsi2];
}
