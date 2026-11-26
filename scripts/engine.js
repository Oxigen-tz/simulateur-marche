/* Moteur du simulateur (copie de la page Simulateur de marché, 26/11/2026). Règles : fiche trading-stratege du 26/11/2026. */

/* ======== Contenu produit par les agents ======== */
let AGENT; /* rempli par agent-content.js (window.AGENT_CONTENT et A_STRATS) */

/* ======== Indicateurs ======== */
const nul=n=>new Array(n).fill(null);
function sma(a,n){const o=nul(a.length);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
function ema(a,n){const o=nul(a.length),k=2/(n+1);let e=null,s=0;for(let i=0;i<a.length;i++){if(i<n){s+=a[i];if(i===n-1){e=s/n;o[i]=e}}else{e=a[i]*k+e*(1-k);o[i]=e}}return o}
function wilder(src,n,start){const o=nul(src.length);let s=0,v=null;for(let i=start;i<src.length;i++){const k=i-start;if(k<n){s+=src[i];if(k===n-1){v=s/n;o[i]=v}}else{v=(v*(n-1)+src[i])/n;o[i]=v}}return o}
function rsi(c,n){const up=nul(c.length),dn=nul(c.length);for(let i=1;i<c.length;i++){const d=c[i]-c[i-1];up[i]=Math.max(d,0);dn[i]=Math.max(-d,0)}const g=wilder(up,n,1),l=wilder(dn,n,1);return c.map((_,i)=>g[i]==null?null:(l[i]===0?100:100-100/(1+g[i]/l[i])))}
function atr(h,l,c,n){const tr=c.map((_,i)=>i===0?h[i]-l[i]:Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1])));return wilder(tr,n,0)}
function stdev(a,n){const o=nul(a.length);for(let i=n-1;i<a.length;i++){let m=0;for(let j=i-n+1;j<=i;j++)m+=a[j];m/=n;let v=0;for(let j=i-n+1;j<=i;j++)v+=(a[j]-m)**2;o[i]=Math.sqrt(v/n)}return o}
function hiPrev(h,n){const o=nul(h.length);for(let i=n;i<h.length;i++){let m=-Infinity;for(let j=i-n;j<i;j++)m=Math.max(m,h[j]);o[i]=m}return o}
function loPrev(l,n){const o=nul(l.length);for(let i=n;i<l.length;i++){let m=Infinity;for(let j=i-n;j<i;j++)m=Math.min(m,l[j]);o[i]=m}return o}
function roc(c,n){return c.map((v,i)=>i>=n?v/c[i-n]-1:null)}
function makeInd(s){const cache={};return (name,...p)=>{const key=name+p.join(',');if(cache[key])return cache[key];let r;
  switch(name){case'sma':r=sma(s.c,p[0]);break;case'ema':r=ema(s.c,p[0]);break;case'rsi':r=rsi(s.c,p[0]);break;case'atr':r=atr(s.h,s.l,s.c,p[0]);break;
  case'bbUp':{const m=sma(s.c,p[0]),d=stdev(s.c,p[0]);r=m.map((x,i)=>x==null?null:x+p[1]*d[i]);break}
  case'bbLo':{const m=sma(s.c,p[0]),d=stdev(s.c,p[0]);r=m.map((x,i)=>x==null?null:x-p[1]*d[i]);break}
  case'hi':r=hiPrev(s.h,p[0]);break;case'lo':r=loPrev(s.l,p[0]);break;case'roc':r=roc(s.c,p[0]);break;
  case'smaOf':{r=sma(s.c,p[0]);break}
  default:throw new Error('indicateur inconnu '+name)}
  return cache[key]=r}}

/* ======== Stratégies ======== */
/* signal(i, I, s, pos) est appelé à la clôture du jour i et renvoie la position voulue : 1 (achat), -1 (vente à découvert), 0 (rien), ou null (ne rien changer). */
const CLASSICS=[
  {id:'bh',name:'Acheter et garder (référence)',desc:'Achète le premier jour et ne vend jamais.',alloc:1,signal:(i,I,s,pos)=>1,overlays:[]},
  {id:'ma',name:'Croisement de moyennes 50/200 jours',desc:'Acheté quand la moyenne 50 jours est au-dessus de la 200 jours, sinon hors marché.',alloc:1,
    signal:(i,I)=>{const a=I('sma',50)[i],b=I('sma',200)[i];if(a==null||b==null)return 0;return a>b?1:0},overlays:[['sma',[50],'MM 50'],['sma',[200],'MM 200']]},
  {id:'donch',name:'Cassure de canal 20/10 jours',desc:'Achète quand le prix dépasse le plus haut des 20 derniers jours ; sort sous le plus bas des 10 derniers jours. Stop à 2 ATR.',risk:0.01,stopATR:2,
    signal:(i,I,s,pos)=>{const h=I('hi',20)[i],l=I('lo',10)[i];if(h==null)return 0;if(pos===0&&s.c[i]>h)return 1;if(pos>0&&s.c[i]<l)return 0;return null},overlays:[['hi',[20],'Plus haut 20 j'],['lo',[10],'Plus bas 10 j']]},
  {id:'rsi2',name:'Retour à la moyenne RSI(2)',desc:'Achète une forte baisse de 2 jours (RSI 2 < 10) si le prix est au-dessus de sa moyenne 200 jours ; revend dès que le prix repasse sa moyenne 5 jours.',alloc:1,
    signal:(i,I,s,pos)=>{const r=I('rsi',2)[i],m200=I('sma',200)[i],m5=I('sma',5)[i];if(r==null||m200==null)return 0;if(pos===0&&r<10&&s.c[i]>m200)return 1;if(pos>0&&s.c[i]>m5)return 0;return null},overlays:[['sma',[200],'MM 200'],['sma',[5],'MM 5']]},
  {id:'boll',name:'Rebond sur bande de Bollinger',desc:'Achète une clôture sous la bande basse (20 jours, 2 écarts-types), revend au retour à la moyenne 20 jours.',alloc:1,
    signal:(i,I,s,pos)=>{const lo=I('bbLo',20,2)[i],m=I('sma',20)[i];if(lo==null)return 0;if(pos===0&&s.c[i]<lo)return 1;if(pos>0&&s.c[i]>m)return 0;return null},overlays:[['bbUp',[20,2],'Bande haute'],['sma',[20],'MM 20'],['bbLo',[20,2],'Bande basse']]},
  {id:'mom',name:'Momentum 6 mois',desc:'Une fois par mois : acheté si le prix a monté sur 6 mois, sinon hors marché.',alloc:1,
    signal:(i,I,s,pos,ctx)=>{const r=I('roc',126)[i];if(r==null)return 0;if((i-ctx.start)%21!==0)return null;return r>0?1:0},overlays:[]},
  {id:'manual',name:'Moi (mode manuel)',desc:'Tu passes les ordres toi-même avec les boutons.',alloc:1,manual:true,signal:()=>null,overlays:[]},
];

/* ======== Moteur de simulation ======== */
let CAPITAL=100;
class Sim{
  constructor(s,strat,start,fee){Object.assign(this,{s,strat,start,fee,I:makeInd(s)});this.cash=CAPITAL;this.qty=0;this.pos=0;this.pending=undefined;this.stop=null;this.target=null;this.entry=null;
    this.trades=[];this.eq=[];this.bh=[];this.feesPaid=0;this.daysIn=0;this.peak=CAPITAL;this.maxDD=0;this.i=start-1;this.markers=[];this.bhQty=CAPITAL*(1-fee)/s.o[start]}
  equityAt(p){return this.cash+this.qty*p}
  close(p,i,reason){if(this.pos===0)return;const val=this.qty*p,fee=Math.abs(val)*this.fee;this.cash+=val-fee;this.feesPaid+=fee;
    const e=this.entry,pnl=this.cash-e.eqBefore;this.trades.push({dir:this.pos,d0:this.s.d[e.i],p0:e.p,d1:this.s.d[i],p1:p,pnl,pct:pnl/e.eqBefore,reason});
    this.markers.push({i,p,type:'exit'});this.qty=0;this.pos=0;this.stop=null;this.target=null;this.entry=null}
  open(dir,p,i){const st=this.strat,E=this.cash;let qty;const a=this.I('atr',14)[i-1];
    if(this.sizing==='full')qty=E/p;
    else if(st.size)qty=st.size(this,i,p,dir);
    else if(st.risk&&st.stopATR&&a){qty=E*st.risk/(st.stopATR*a);qty=Math.min(qty,E*(st.maxExpo||1)/p)}else qty=E*(st.alloc||1)/p;
    if(!(qty>0))return;qty=Math.min(qty,E/p);
    const fee=qty*p*this.fee;this.feesPaid+=fee;this.cash-=dir*qty*p+fee;this.qty=dir*qty;this.pos=dir;
    this.entry={i,p,eqBefore:E,ext:p};this.stop=st.initStop?st.initStop(this,i,p,dir):(st.stopATR&&a?p-dir*st.stopATR*a:null);this.target=st.targetATR&&a?p+dir*st.targetATR*a:null;
    this.markers.push({i,p,type:dir>0?'buy':'short'})}
  step(){const i=this.i+1,s=this.s;if(i>=s.c.length)return false;this.i=i;
    if(this.pending!==undefined&&this.pending!==this.pos){if(this.pos!==0)this.close(s.o[i],i,this.pendingReason||'Signal');
      if(this.pending!==0&&(!this.strat.allowEntry||this.strat.allowEntry(this,i,this.pending)))this.open(this.pending,s.o[i],i)}
    this.pending=undefined;this.pendingReason=null;
    if(this.pos!==0&&this.stop!=null){if(this.pos>0&&s.l[i]<=this.stop)this.close(Math.min(s.o[i],this.stop),i,'Stop');else if(this.pos<0&&s.h[i]>=this.stop)this.close(Math.max(s.o[i],this.stop),i,'Stop')}
    if(this.pos!==0&&this.target!=null){if(this.pos>0&&s.h[i]>=this.target)this.close(Math.max(s.o[i],this.target),i,'Objectif');else if(this.pos<0&&s.l[i]<=this.target)this.close(Math.min(s.o[i],this.target),i,'Objectif')}
    if(this.pos!==0){this.entry.ext=this.pos>0?Math.max(this.entry.ext,s.h[i]):Math.min(this.entry.ext,s.l[i]);if(this.strat.onBar)this.strat.onBar(this,i)}
    if(this.pos!==0&&this.strat.trailATR){const a=this.I('atr',14)[i];if(a){const t=s.c[i]-this.pos*this.strat.trailATR*a;this.stop=this.stop==null?t:(this.pos>0?Math.max(this.stop,t):Math.min(this.stop,t))}}
    if(this.pos!==0&&this.strat.maxHold&&i-this.entry.i>=this.strat.maxHold){this.pending=0;this.pendingReason='Durée max'}
    if(this.pos!==0)this.daysIn++;
    const eq=this.equityAt(s.c[i]);this.eq.push(eq);this.bh.push(this.bhQty*s.c[i]);this.peak=Math.max(this.peak,eq);this.maxDD=Math.min(this.maxDD,eq/this.peak-1);
    if(!this.strat.manual&&this.pending===undefined){const w=this.strat.signal(i,this.I,s,this.pos,this);if(w!=null&&w!==this.pos)this.pending=w}
    return true}
  order(dir){this.pending=dir;this.pendingReason='Ordre manuel'}
}


/* Contenu produit par les agents trading-stratege et trading-analyste-marche (26/11/2026).
   Source : ~/.claude/trading/strategie-du-moment.md et ~/.claude/trading/analyses/2026-11-26.md */
const AGENT_CONTENT = {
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

module.exports={Sim,A_STRATS,CLASSICS,AGENT_CONTENT,setCapital:v=>{CAPITAL=v},getCapital:()=>CAPITAL};
