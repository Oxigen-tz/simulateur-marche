/* Courtier FICTIF : exécute les ordres de l'agent trading-trader aux vrais prix Yahoo Finance, surveille les stops,
   tient les comptes du portefeuille et génère portefeuille.html / portefeuille.md. Argent fictif, aucun ordre réel.
   Lancement : node portefeuille/courtier.js portefeuille/ordres.json  (GitHub Actions, toutes les 5 min environ ;
   sans fichier d'ordres : vérification des stops, exécution des ordres en attente et valorisation)
   Prix des actifs pris tels quels en € (pas de conversion de devise : simplification). */
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const ETAT = path.join(DIR, 'portefeuille.json');
const DEST = process.env.TRADING_DEST || (process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'OneDrive', 'Documents', 'Trading Simulateur') : null);
const CAPITAL = 100;                 // mise fictive de départ (€)
const EXPIRE_JOURS = 4;              // un ordre en attente (marché fermé) expire après ce délai
const { UNIVERS, PAR_SYM } = require('../scripts/univers.js'); // 96 marchés : indices, matières premières, devises, cryptos, actions
const NOMS = Object.fromEntries(UNIVERS.map(u => [u.sym, u.nom]));
const FRAIS = Object.fromEntries(UNIVERS.map(u => [u.sym, u.frais])); // % par passage d'ordre
const CAP = sym => PAR_SYM[sym] && PAR_SYM[sym].type === 'crypto' ? 0.05 : 0.10; // montant max par position (fraction du capital)
const EXPO_MAX = 1.0;  // somme des montants engagés ≤ 100 % du capital : aucun effet de levier
const MAX_POS = 12;

const now = new Date(), nowIso = now.toISOString();
const eur = v => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const num = v => Math.abs(v) < 1 ? v.toLocaleString('fr-FR', { maximumSignificantDigits: 4 }) : v.toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(v) < 10 ? 4 : 2 });
const pct = v => (v >= 0 ? '+' : '') + (v * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function charger() {
  if (fs.existsSync(ETAT)) return JSON.parse(fs.readFileSync(ETAT, 'utf8'));
  return { capitalDepart: CAPITAL, depart: nowIso.slice(0, 10), cash: CAPITAL, pic: CAPITAL, positions: [], attente: [], historique: [], journal: [], courbe: [], maj: null, cours: {} };
}
const etat = charger();
const NOTIF = [];
const log = (type, msg) => { etat.journal.push({ t: nowIso, type, msg }); console.log(`[${type}] ${msg}`); if (['entrée', 'sortie', 'réduction', 'stop', 'refus'].includes(type)) NOTIF.push({ type, msg }) };
const RISQUE_MAX = 0.06;          // risque total ouvert ≤ 6 % du capital (somme des pertes si tous les stops sont touchés)
const FINANCEMENT_JOUR = 0.0002;  // 0,02 % du montant engagé par nuit, comme le financement d'un CFD gardé plusieurs jours
const NTFY = process.env.NTFY_TOPIC; // notifications téléphone via ntfy.sh (application gratuite, sans compte)
async function notifier() {
  if (!NTFY || !NOTIF.length) return;
  const titre = { 'entrée': 'Trade ouvert', 'sortie': 'Trade fermé', 'réduction': 'Trade réduit', 'stop': 'Stop déplacé', 'refus': 'Ordre refusé', 'erreur': 'Erreur du courtier' };
  for (const n of NOTIF.slice(0, 10)) {
    try { await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: NTFY, title: titre[n.type] || 'Portefeuille fictif', message: n.msg + '\nArgent fictif.', tags: [n.type === 'sortie' ? 'checkered_flag' : n.type === 'entrée' ? 'chart_with_upwards_trend' : 'information_source'], click: 'https://oxigen-tz.github.io/simulateur-marche/trades.html' }) }) } catch (e) { console.error('Notification impossible :', e.message) }
  }
}
const risqueOuvert = p => { const pr = (etat.cours[p.sym] || {}).prix ?? p.entree; return Math.max(0, p.sens * (pr - p.stop)) * p.qty };

async function cotation(sym) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1mo&interval=1h`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(sym + ' HTTP ' + r.status);
  const j = (await r.json()).chart.result[0], q = j.indicators.quote[0], m = j.meta;
  const barres = (j.timestamp || []).map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] })).filter(b => [b.o, b.h, b.l, b.c].every(x => x != null));
  const derniere = (m.regularMarketTime || 0) * 1000;
  return { prix: m.regularMarketPrice, heure: derniere, ouvert: Date.now() - derniere < 20 * 60 * 1000, barres };
}

const valeurLatente = (p, prix) => p.sens * p.qty * (prix - p.entree);
function fermer(p, prix, motif, quand) {
  const frais = p.qty * prix * FRAIS[p.sym] / 100, brut = valeurLatente(p, prix);
  etat.cash += brut - frais;
  etat.positions = etat.positions.filter(x => x !== p);
  const fin = p.financement || 0;
  const r = { sym: p.sym, nom: NOMS[p.sym], sens: p.sens, qty: p.qty, entree: p.entree, dateEntree: p.dateEntree, sortie: prix, dateSortie: quand, motif, resultat: brut - frais - p.frais - fin, frais: p.frais + frais, financement: fin };
  etat.historique.push(r);
  log('sortie', `${NOMS[p.sym]} : ${p.sens > 0 ? 'achat' : 'vente'} clôturé à ${num(prix)} (${motif}), résultat ${eur(r.resultat)}.`);
}
function valeur(cours) { return etat.cash + etat.positions.reduce((s, p) => s + valeurLatente(p, (cours[p.sym] || {}).prix ?? p.entree), 0) }

function ouvrir(o, c) {
  const sym = o.symbole, sens = o.sens === 'achat' ? 1 : o.sens === 'vente' ? -1 : 0, prix = c.prix, stop = +o.stop;
  if (!sens) return log('refus', `${sym} : sens « ${o.sens} » inconnu.`);
  if (etat.positions.some(p => p.sym === sym)) return log('refus', `${NOMS[sym]} : position déjà ouverte.`);
  if (etat.positions.length >= MAX_POS) return log('refus', `${NOMS[sym]} : déjà ${MAX_POS} positions ouvertes.`);
  if (!(stop > 0) || sens * (prix - stop) <= 0) return log('refus', `${NOMS[sym]} : stop ${o.stop} du mauvais côté du prix ${num(prix)}.`);
  const E = valeur(etat.cours), risque = Math.min(Math.max(+o.risque_pct || 1, 0.05), 1) / 100;
  const ideal = Math.min(E * risque / Math.abs(prix - stop), E * CAP(sym) / prix);
  const engage = etat.positions.reduce((s, p) => s + p.qty * ((etat.cours[p.sym] || {}).prix ?? p.entree), 0);
  const risqueActuel = etat.positions.reduce((s, p) => s + risqueOuvert(p), 0);
  const qty = Math.min(ideal, Math.max(0, E * EXPO_MAX - engage) / prix, Math.max(0, E * RISQUE_MAX - risqueActuel) / Math.abs(prix - stop));
  if (qty < ideal * 0.25) return log('refus', `${NOMS[sym]} : pas assez de place (${eur(engage)} engagés sur ${eur(E)}, risque ouvert ${eur(risqueActuel)} pour un maximum de ${eur(E * RISQUE_MAX)}).`);
  const frais = qty * prix * FRAIS[sym] / 100;
  etat.cash -= frais;
  etat.positions.push({ sym, sens, qty, entree: prix, dateEntree: new Date(c.heure || Date.now()).toISOString(), stop, stopInitial: stop, frais, financement: 0, dernierFinancement: nowIso.slice(0, 10), raison: o.raison || '', verif: Date.now() });
  log('entrée', `${NOMS[sym]} : ${sens > 0 ? 'ACHAT' : 'VENTE à découvert'} de ${num(qty)} à ${num(prix)}, stop ${num(stop)} (risque ${pct(risque)} du capital). ${o.raison || ''}`);
}
function executer(o, c) {
  const p = etat.positions.find(x => x.sym === o.symbole);
  if (o.action === 'ouvrir') return ouvrir(o, c);
  if (!p) return log('refus', `${NOMS[o.symbole]} : ${o.action} demandé mais aucune position ouverte.`);
  if (o.action === 'fermer') return fermer(p, c.prix, 'ordre du trader : ' + (o.raison || ''), new Date(c.heure || Date.now()).toISOString());
  if (o.action === 'reduire') {
    // Ramène le montant engagé à « montant » € : la partie retirée est clôturée au prix du moment (gain ou perte réalisé).
    const cible = +o.montant, actuel = p.qty * p.entree;
    if (!(cible > 0) || cible >= actuel) return log('refus', `${NOMS[p.sym]} : réduction à ${o.montant} € impossible (montant engagé ${eur(actuel)}).`);
    const part = 1 - cible / actuel, q = p.qty * part, fraisSortie = q * c.prix * FRAIS[p.sym] / 100, fraisEntree = p.frais * part, fin = (p.financement || 0) * part;
    const brut = p.sens * q * (c.prix - p.entree), res = brut - fraisSortie - fraisEntree - fin;
    etat.cash += brut - fraisSortie; p.qty -= q; p.frais -= fraisEntree; p.financement = (p.financement || 0) - fin;
    const quand = new Date(c.heure || Date.now()).toISOString();
    etat.historique.push({ sym: p.sym, nom: NOMS[p.sym], sens: p.sens, qty: q, entree: p.entree, dateEntree: p.dateEntree, sortie: c.prix, dateSortie: quand, motif: 'réduction : ' + (o.raison || ''), resultat: res, frais: fraisEntree + fraisSortie, financement: fin });
    return log('réduction', `${NOMS[p.sym]} : position ramenée de ${eur(actuel)} à ${eur(cible)} engagés à ${num(c.prix)}, résultat de la partie clôturée ${eur(res)}.`);
  }
  if (o.action === 'stop') {
    const s = +o.stop;
    if (!(p.sens * (s - p.stop) > 0)) return log('refus', `${NOMS[p.sym]} : nouveau stop ${o.stop} pas plus serré que ${num(p.stop)}.`);
    if (p.sens * (c.prix - s) <= 0) return log('refus', `${NOMS[p.sym]} : stop ${o.stop} déjà dépassé par le prix ${num(c.prix)}, utiliser « fermer ».`);
    log('stop', `${NOMS[p.sym]} : stop déplacé de ${num(p.stop)} à ${num(s)}. ${o.raison || ''}`); p.stop = s; return;
  }
  log('refus', `Action « ${o.action} » inconnue.`);
}

(async () => {
  // 1. Nouveaux ordres du trader -> file d'attente
  const fichier = process.argv[2];
  if (fichier) {
    if (fs.existsSync(fichier)) {
      try {
        const O = JSON.parse(fs.readFileSync(fichier, 'utf8').replace(/^﻿/, ''));
        // Le fichier n'est lu qu'une fois : il est archivé pour ne pas renvoyer les mêmes ordres au prochain passage.
        const arch = path.join(DIR, 'ordres-traites'); fs.mkdirSync(arch, { recursive: true });
        fs.renameSync(fichier, path.join(arch, `${O.date || nowIso.slice(0, 10)}_${nowIso.slice(11, 16).replace(':', 'h')}.json`));
        etat.dernierResume = { date: O.date, texte: O.resume || '' };
        log('trader', `Décision du ${O.date} : ${O.resume || ''}`);
        for (const o of O.ordres || []) {
          if (!NOMS[o.symbole]) { log('refus', `Symbole inconnu : ${o.symbole}.`); continue }
          etat.attente = etat.attente.filter(a => !(a.symbole === o.symbole && a.action === o.action));
          etat.attente.push({ ...o, recu: nowIso });
        }
      } catch (e) { log('erreur', `ordres.json illisible : ${e.message}`) }
    }
  }
  // 2. Cotations réelles
  const syms = [...new Set([...etat.positions.map(p => p.sym), ...etat.attente.map(a => a.symbole)])];
  const C = {};
  for (const s of syms) { try { C[s] = await cotation(s); etat.cours[s] = { prix: C[s].prix, heure: new Date(C[s].heure).toISOString() } } catch (e) { log('erreur', `Cotation indisponible pour ${s} : ${e.message}`) } }

  // 3. Stops touchés depuis la dernière vérification (barres horaires)
  for (const p of [...etat.positions]) {
    const c = C[p.sym]; if (!c) continue;
    for (const b of c.barres.filter(b => b.t + 3600e3 > p.verif)) {
      const touche = p.sens > 0 ? b.l <= p.stop : b.h >= p.stop;
      if (touche) { const fill = p.sens > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop); fermer(p, fill, 'stop touché', new Date(b.t).toISOString()); break }
    }
    if (etat.positions.includes(p)) p.verif = Date.now();
  }
  // 3 bis. Financement de nuit : 0,02 % du montant engagé par nuit passée en position (déduit du cash)
  const auj = nowIso.slice(0, 10);
  for (const p of etat.positions) {
    const depuis = p.dernierFinancement || p.dateEntree.slice(0, 10);
    const nuits = Math.round((new Date(auj) - new Date(depuis)) / 864e5);
    if (nuits > 0) { const pr = (etat.cours[p.sym] || {}).prix ?? p.entree, cout = nuits * FINANCEMENT_JOUR * p.qty * pr; etat.cash -= cout; p.financement = (p.financement || 0) + cout; p.dernierFinancement = auj }
  }
  // 4. Ordres en attente : exécutés si le marché est ouvert, sinon gardés (expirent après EXPIRE_JOURS)
  for (const a of [...etat.attente]) {
    const c = C[a.symbole];
    if (Date.now() - new Date(a.recu) > EXPIRE_JOURS * 864e5) { log('expiré', `${NOMS[a.symbole]} : ordre « ${a.action} » expiré sans exécution.`); etat.attente = etat.attente.filter(x => x !== a); continue }
    if (!c || !c.ouvert) continue;
    etat.attente = etat.attente.filter(x => x !== a);
    executer(a, c);
  }
  // 5. Valorisation
  const V = valeur(etat.cours); etat.pic = Math.max(etat.pic, V); etat.maj = nowIso;
  const jour = nowIso.slice(0, 10);
  if (etat.courbe.length && etat.courbe[etat.courbe.length - 1][0] === jour) etat.courbe[etat.courbe.length - 1][1] = V; else etat.courbe.push([jour, V]);
  etat.journal = etat.journal.slice(-300);
  fs.writeFileSync(ETAT, JSON.stringify(etat, null, 1));
  sorties(V);
  await notifier();
})().catch(e => { console.error(e); process.exit(1) });

function sorties(V) {
  const perf = V / etat.capitalDepart - 1, dd = V / etat.pic - 1;
  const gagnants = etat.historique.filter(h => h.resultat > 0).length;
  const pos = etat.positions.map(p => { const c = (etat.cours[p.sym] || {}).prix ?? p.entree; return { ...p, prix: c, pl: valeurLatente(p, c) - p.frais - (p.financement || 0) } });
  // Markdown
  const md = [`# Portefeuille fictif — ${eur(V)} (${pct(perf)})`, `Mis à jour le ${etat.maj.replace('T', ' ').slice(0, 16)} UTC · départ ${etat.depart} avec ${eur(etat.capitalDepart)} fictifs · prix réels Yahoo Finance · aucun ordre réel.`, '',
    etat.dernierResume ? `**Dernière décision du trader (${etat.dernierResume.date})** : ${etat.dernierResume.texte}\n` : '',
    '## Positions ouvertes', pos.length ? '| Actif | Sens | Quantité | Entrée | Prix actuel | Stop | Résultat latent |\n|---|---|---|---|---|---|---|\n' + pos.map(p => `| ${NOMS[p.sym]} | ${p.sens > 0 ? 'Achat' : 'Vente'} | ${num(p.qty)} | ${num(p.entree)} | ${num(p.prix)} | ${num(p.stop)} | ${eur(p.pl)} |`).join('\n') : 'Aucune.', '',
    '## Ordres en attente (marché fermé)', etat.attente.length ? etat.attente.map(a => `- ${NOMS[a.symbole]} : ${a.action}${a.sens ? ' ' + a.sens : ''}${a.stop ? ', stop ' + a.stop : ''} (reçu le ${a.recu.slice(0, 16).replace('T', ' ')} UTC)`).join('\n') : 'Aucun.', '',
    '## Trades clôturés', etat.historique.length ? '| Actif | Sens | Entrée | Sortie | Motif | Résultat |\n|---|---|---|---|---|---|\n' + etat.historique.slice().reverse().map(h => `| ${h.nom} | ${h.sens > 0 ? 'Achat' : 'Vente'} | ${num(h.entree)} (${h.dateEntree.slice(0, 10)}) | ${num(h.sortie)} (${h.dateSortie.slice(0, 10)}) | ${h.motif} | ${eur(h.resultat)} |`).join('\n') : 'Aucun pour l\'instant.', '',
    '## Journal (20 derniers événements)', etat.journal.slice(-20).reverse().map(j => `- ${j.t.slice(0, 16).replace('T', ' ')} · ${j.type} · ${j.msg}`).join('\n')].join('\n');
  // HTML autonome
  const pts = etat.courbe.map(x => x[1]), mn = Math.min(...pts, etat.capitalDepart), mx = Math.max(...pts, etat.capitalDepart), W = 600, H = 120;
  const xy = (v, i) => `${pts.length < 2 ? W : (i / (pts.length - 1)) * W},${H - 6 - ((v - mn) / ((mx - mn) || 1)) * (H - 12)}`;
  const yBase = H - 6 - ((etat.capitalDepart - mn) / ((mx - mn) || 1)) * (H - 12);
  const cls = v => v > 0 ? 'up' : v < 0 ? 'down' : '';
  const rows = (arr, f) => arr.length ? arr.map(f).join('') : '';
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portefeuille fictif</title>
<style>:root{--bg:#f7f7f5;--card:#fff;--ink:#1d1d1b;--muted:#6b6b66;--line:#e4e3de;--up:#1a7f4b;--down:#c0392b;--accent:#2d5be3}
@media (prefers-color-scheme:dark){:root{--bg:#141413;--card:#1f1f1d;--ink:#ecebe6;--muted:#9b9a94;--line:#33332f;--up:#4cc38a;--down:#ff6b5b;--accent:#7c9cff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:960px;margin:0 auto;padding:24px 16px 48px}h1{font-size:15px;font-weight:600;color:var(--muted);margin:0 0 4px;text-transform:uppercase;letter-spacing:.04em}
.big{font-size:40px;font-weight:700;font-variant-numeric:tabular-nums}.row{display:flex;gap:12px;flex-wrap:wrap;align-items:baseline}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin-top:16px;overflow-x:auto}h2{font-size:16px;margin:0 0 10px}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);white-space:nowrap}th{color:var(--muted);font-weight:500;font-size:13px}
td.wrap{white-space:normal;min-width:220px}.up{color:var(--up)}.down{color:var(--down)}.muted{color:var(--muted)}.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:16px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px}.kpi b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.kpi span{color:var(--muted);font-size:13px}
svg{width:100%;height:120px;display:block}.note{font-size:13px;color:var(--muted);margin-top:16px}ul{margin:0;padding-left:18px}li{margin:4px 0}</style></head><body><main>
<h1>Portefeuille fictif · prix réels</h1><div class="row"><span class="big">${eur(V)}</span><span class="${cls(perf)}" style="font-size:20px;font-weight:600">${pct(perf)}</span></div>
<div class="muted">Mis à jour le ${etat.maj.replace('T', ' ').slice(0, 16)} UTC · départ le ${etat.depart} avec ${eur(etat.capitalDepart)} fictifs</div>
<div class="kpis"><div class="kpi"><span>Positions ouvertes</span><b>${pos.length}</b></div><div class="kpi"><span>Trades clôturés</span><b>${etat.historique.length}</b></div><div class="kpi"><span>Trades gagnants</span><b>${etat.historique.length ? Math.round(gagnants / etat.historique.length * 100) + ' %' : '–'}</b></div><div class="kpi"><span>Pire recul depuis le sommet</span><b class="${cls(dd)}">${pct(dd)}</b></div></div>
<div class="card"><h2>Évolution</h2><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${yBase}" y2="${yBase}" stroke="var(--line)" stroke-dasharray="4 4"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" points="${pts.map(xy).join(' ')}"/></svg><div class="muted" style="font-size:13px">Valeur en fin de journée · pointillés : mise de départ</div></div>
${etat.dernierResume ? `<div class="card"><h2>Dernière décision du trader · ${esc(etat.dernierResume.date)}</h2><div>${esc(etat.dernierResume.texte)}</div></div>` : ''}
<div class="card"><h2>Positions ouvertes</h2>${pos.length ? `<table><tr><th>Actif</th><th>Sens</th><th>Quantité</th><th>Entrée</th><th>Prix actuel</th><th>Stop</th><th>Résultat latent</th></tr>${rows(pos, p => `<tr><td>${NOMS[p.sym]}</td><td>${p.sens > 0 ? 'Achat' : 'Vente'}</td><td>${num(p.qty)}</td><td>${num(p.entree)}<div class="muted" style="font-size:12px">${p.dateEntree.slice(0, 10)}</div></td><td>${num(p.prix)}</td><td>${num(p.stop)}</td><td class="${cls(p.pl)}">${eur(p.pl)}</td></tr>`)}</table>` : '<div class="muted">Aucune position ouverte.</div>'}</div>
<div class="card"><h2>Ordres en attente</h2>${etat.attente.length ? `<ul>${rows(etat.attente, a => `<li>${NOMS[a.symbole]} : ${esc(a.action)}${a.sens ? ' ' + esc(a.sens) : ''}${a.stop ? ', stop ' + esc(a.stop) : ''} <span class="muted">exécuté à la réouverture du marché</span></li>`)}</ul>` : '<div class="muted">Aucun.</div>'}</div>
<div class="card"><h2>Trades clôturés</h2>${etat.historique.length ? `<table><tr><th>Actif</th><th>Sens</th><th>Entrée</th><th>Sortie</th><th>Motif</th><th>Résultat</th></tr>${rows(etat.historique.slice().reverse(), h => `<tr><td>${h.nom}</td><td>${h.sens > 0 ? 'Achat' : 'Vente'}</td><td>${num(h.entree)} <span class="muted">${h.dateEntree.slice(0, 10)}</span></td><td>${num(h.sortie)} <span class="muted">${h.dateSortie.slice(0, 10)}</span></td><td class="wrap">${esc(h.motif)}</td><td class="${cls(h.resultat)}">${eur(h.resultat)}</td></tr>`)}</table>` : '<div class="muted">Aucun pour l\'instant.</div>'}</div>
<div class="card"><h2>Journal</h2><table>${rows(etat.journal.slice(-40).reverse(), j => `<tr><td class="muted">${j.t.slice(0, 16).replace('T', ' ')}</td><td>${esc(j.type)}</td><td class="wrap">${esc(j.msg)}</td></tr>`)}</table></div>
<p class="note">Argent fictif, aucun ordre réel. Décisions : agent trading-trader, à partir de trading-stratege et trading-analyste-marche. Exécution aux vrais prix Yahoo Finance (prix pris en €, sans conversion de devise), frais simulés, stops vérifiés toutes les heures. Ceci n'est pas un conseil financier.</p>
</main></body></html>`;
  fs.writeFileSync(path.join(DIR, 'portefeuille.md'), md);
  fs.writeFileSync(path.join(DIR, 'portefeuille.html'), html);
  if (process.env.TRADING_DEST) fs.mkdirSync(DEST, { recursive: true });
  if (DEST && fs.existsSync(DEST)) { fs.writeFileSync(path.join(DEST, 'portefeuille.md'), md); fs.writeFileSync(path.join(DEST, 'portefeuille.html'), html) }
  console.log(`Valeur : ${eur(V)} (${pct(perf)}), ${pos.length} position(s), ${etat.attente.length} ordre(s) en attente.`);
}
