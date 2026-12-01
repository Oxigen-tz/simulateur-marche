/* Décide, après le courtier et le calcul des données, s'il faut enregistrer (commit) et republier la page.
   But : éviter des centaines d'enregistrements identiques par jour.
   - portefeuille : enregistré seulement si quelque chose d'important a changé (trades, stops, ordres, journal, cash, nouvelle journée) ;
   - indicateurs : enregistrés au plus une fois par heure (les agents les lisent la nuit) ;
   - page : republiée s'il y a un changement important, ou toutes les 15 minutes environ pour les prix.
   Écrit commit=true|false et deploy=true|false dans $GITHUB_OUTPUT. */
const fs = require('fs'), { execSync } = require('child_process');
const head = f => { try { return JSON.parse(execSync(`git show HEAD:${f}`, { encoding: 'utf8', maxBuffer: 64e6 })) } catch (e) { return null } };
const now = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const stable = p => p && JSON.stringify({ cash: +p.cash.toFixed(6), positions: p.positions.map(x => ({ ...x, verif: 0 })), attente: p.attente, historique: p.historique, journal: p.journal, jours: p.courbe.length, valeur10c: p.courbe.length ? Math.round(p.courbe[p.courbe.length - 1][1] * 10) : 0, resume: p.dernierResume });

const a = head('portefeuille/portefeuille.json'), b = now('portefeuille/portefeuille.json');
const portefeuille = stable(a) !== stable(b);
const ordresTraites = execSync('git status --porcelain portefeuille/ordres-traites portefeuille/ordres.json', { encoding: 'utf8' }).trim() !== '';
const ih = head('donnees/indicateurs.json');
const indicateurs = !ih || Date.now() - new Date(ih.genere) > 55 * 60e3;
const commit = portefeuille || ordresTraites || indicateurs;
const deploy = portefeuille || ordresTraites || new Date().getUTCMinutes() % 15 < 5;
console.log(`portefeuille changé : ${portefeuille}, ordres : ${ordresTraites}, indicateurs à enregistrer : ${indicateurs} → enregistrer ${commit}, publier ${deploy}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `commit=${commit}\ndeploy=${deploy}\n`);
