/* Contenu produit par les agents trading-stratege et trading-analyste-marche.
   Source : strategie/strategie-du-moment.md et analyses/AAAA-MM-JJ.md du dépôt. */
window.AGENT_CONTENT = {
  date: '28/11/2026',
  assets: ['^GSPC', '^FCHI', 'GC=F', 'EURUSD=X', 'BTC-USD', 'CL=F', '^GDAXI', '^NDX'],
  fees: { '^GSPC': 0.05, '^FCHI': 0.05, '^GDAXI': 0.05, '^NDX': 0.05, '^IXIC': 0.05, '^STOXX50E': 0.05, 'EURUSD=X': 0.05, 'GC=F': 0.08, 'CL=F': 0.08, 'BTC-USD': 0.15, 'ETH-USD': 0.15 },
  regime: "Samedi : aucune séance depuis la clôture écourtée du 27/11, seul le bitcoin cote. Après le fort rebond de la semaine, le S&P 500 reste sous sa moyenne 200 jours (≈ 7 349) avec une MM 50 au-dessus : structure contradictoire. La volatilité reste élevée (VIX 23,8, au-dessus de 20). Taux en hausse (10 ans US vers 4,9 %), hausse attendue à la Fed (9/12) et à la BCE (17/12), dollar fort. L'or, le bitcoin et l'EUR/USD gardent une tendance de fond baissière. Aucun seuil d'invalidation atteint : stratégie inchangée.",
  main: {
    name: 'Suivi de tendance Donchian 20/20, filtre 50/200 jours, stops ATR',
    why: "C'est la famille de stratégies la mieux documentée (Moskowitz-Ooi-Pedersen 2012, un siècle de données chez AQR) parmi celles qu'on peut calculer avec les seuls prix journaliers. Le régime n'a pas bougé depuis vendredi : les tendances baissières de fond tiennent sur l'or, le bitcoin et l'EUR/USD, et le double filtre évite d'entrer sur les indices actions et le pétrole, dont la structure reste contradictoire. Paramètres standards, non optimisés.",
    rules: [
      ['Achat', 'Clôture au-dessus du plus haut des 20 séances précédentes (nouvelle cassure), MM 50 > MM 200 et clôture > MM 200.'],
      ['Vente', 'Vente à découvert dans le cas symétrique : cassure du plus bas 20 jours, MM 50 < MM 200 et clôture < MM 200.'],
      ['Rattrapage', "Une tendance déjà en cours peut être prise au prix du moment, avec son stop suiveur actuel, si ce stop est à 4 ATR au plus et que les moyennes restent alignées."],
      ['Sortie', "Stop initial à 2,5 ATR. Stop suiveur à 3 ATR depuis l'extrême atteint. Clôture qui repasse le canal 20 jours opposé. Après 30 séances si le gain est inférieur à 1 ATR."],
      ['Risque', '1 % du capital par trade (0,5 % si la volatilité est extrême), 25 % du capital maximum par position (15 % pour le bitcoin), sans effet de levier, tailles divisées par 2 si le capital a perdu plus de 15 %.'],
      ['Filtres', "Pas d'entrée si l'ouverture saute de plus de 1 ATR, ni après une bougie de plus de 3 ATR."],
    ],
  },
  alt: {
    name: 'Retour à la moyenne RSI(2) sur indices',
    why: "à préférer si les indices continuent d'alterner chutes et rebonds sans direction. Achat si RSI(2) < 10 au-dessus de la MM 200, revente au-dessus de la MM 5 ou après 10 séances ; vente à découvert à demi-taille si RSI(2) > 95 sous la MM 200. Niveau de preuve plus faible (sources de praticiens)."
  },
  analysis: {
    date: '28/11/2026',
    intro: "Aucun nouveau signal ni aucune sortie aujourd'hui (samedi : seul le bitcoin a coté, les données des autres actifs sont identiques à la clôture du 27/11). Les deux ventes à découvert ouvertes plus tôt en novembre, sur l'or et l'EUR/USD, restent en cours. Les autres actifs n'ont aucun signal, ni avec la stratégie principale ni avec l'alternative RSI(2).",
    rows: [
      { asset: 'S&P 500', price: '7 297,49', signal: 'Pas de position', cls: 'muted', detail: 'Prix ≈ 0,7 % sous la MM 200 (≈ 7 349), MM 50 au-dessus (≈ 7 576) : signaux contradictoires, on ne trade pas. RSI(2) ≈ 78 : pas de vente RSI(2).' },
      { asset: 'CAC 40', price: '8 156,09', signal: 'Conditions partielles', cls: 'warn', detail: "2 conditions sur 3 pour vendre (MM 50 ≈ 8 016 sous la MM 200 ≈ 8 199). Il manque une clôture sous 7 679 (plus bas 55 j)." },
      { asset: 'Or', price: '3 668,50', signal: 'Vente en cours', cls: 'down', detail: "Entrée le 17/11 vers 3 860. Stop suiveur à 3 770 (≈ 2,8 % au-dessus du cours), gain latent ≈ +191 points." },
      { asset: 'EUR/USD', price: '1,0939', signal: 'Vente en cours', cls: 'down', detail: 'Entrée vers 1,105 mi-novembre. Stop suiveur vers 1,1107, inchangé.' },
      { asset: 'Bitcoin', price: '59 894', signal: 'Pas de position', cls: 'muted', detail: 'MM 50 (≈ 73 800) toujours au-dessus de la MM 200 (≈ 71 700), écart qui continue de fondre. Un short exigerait le croisement et une clôture sous 55 150.' },
      { asset: 'Pétrole WTI', price: '83,08', signal: 'Pas de position', cls: 'muted', detail: 'Prix sous la MM 200 (≈ 88,3) mais MM 50 au-dessus (≈ 92,5) : signaux contradictoires.' },
      { asset: 'DAX (RSI 2)', price: '25 441,24', signal: 'Aucun', cls: 'muted', detail: 'Au-dessus de la MM 200 (≈ 25 000), RSI(2) ≈ 77 : pas de survente.' },
      { asset: 'Nasdaq-100 (RSI 2)', price: '26 726,39', signal: 'Aucun', cls: 'muted', detail: 'Sous la MM 200 (≈ 28 150), RSI(2) ≈ 72 : il faudrait > 95 pour vendre.' },
    ],
    watch: "À surveiller : écart d'ouverture possible lundi 30/11, surtout sur le CAC 40, car aucune source ne confirme encore la décision de S&P sur la note de la France. Emploi US le 4/12, Fed le 9/12, BCE le 17/12. Les stops de l'or (3 770) et de l'EUR/USD (1,1107) seraient exécutés au prix d'ouverture en cas de gap au-delà. Limites : indicateurs de l'analyste repris de la veille faute de nouvelle clôture et en partie estimés (le simulateur, lui, les recalcule sur tout l'historique), bitcoin du 28/11 provisoire (barre en cours), divergence entre bougie (1,0972) et dernier cours (1,0939) sur l'EUR/USD."
  }
};

function A_STRATS() {
  const atrAvg = (sim, i, n) => { const a = sim.I('atr', 20); let s = 0, k = 0; for (let j = Math.max(0, i - n + 1); j <= i; j++) if (a[j] != null) { s += a[j]; k++ } return k ? s / k : null };

  const trend = {
    id: 'agent-trend',
    name: '★ Agent : suivi de tendance Donchian 20/20',
    overlays: [['hi', [20], 'Plus haut 20 j'], ['lo', [20], 'Plus bas 20 j'], ['sma', [200], 'MM 200']],
    signal(i, I, s, pos, sim) {
      const h55 = I('hi', 20), l55 = I('lo', 20), m50 = I('sma', 50)[i], m200 = I('sma', 200)[i], a = I('atr', 20)[i];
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
      let r = 0.01; const avg = atrAvg(sim, i - 1, 250); if (avg && a > 1.5 * avg) r = 0.005;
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
