/* Surveillance du système, lancée à la fin de chaque passage GitHub Actions (même en cas d'échec).
   Envoie une notification ntfy :
   - au premier échec du courtier (puis une seule fois quand il refonctionne) ;
   - si cron-job.org ne déclenche plus le courtier depuis plus de 30 minutes ;
   - si, à 3 h (heure de Paris), les agents de la nuit n'ont rien enregistré.
   Variables : GITHUB_TOKEN, GITHUB_REPOSITORY, JOB_STATUS, EVENT, RUN_URL, NTFY_TOPIC. */
const { GITHUB_TOKEN, GITHUB_REPOSITORY: REPO, JOB_STATUS, EVENT, RUN_URL, NTFY_TOPIC } = process.env;
const api = async p => { const r = await fetch(`https://api.github.com/repos/${REPO}${p}`, { headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(p + ' HTTP ' + r.status); return r.json() };
async function alerte(titre, message, prio = 4) {
  console.log('ALERTE', titre, '-', message);
  if (!NTFY_TOPIC) return;
  try { await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: NTFY_TOPIC, title: titre, message, priority: prio, tags: ['warning'], click: RUN_URL || `https://github.com/${REPO}/actions` }) }) } catch (e) { console.error('ntfy :', e.message) }
}

(async () => {
  const now = new Date();
  // 1. Échec ou retour à la normale du courtier (comparé au passage précédent)
  try {
    const runs = (await api('/actions/workflows/suivi.yml/runs?status=completed&per_page=1')).workflow_runs;
    const precedent = runs[0] && runs[0].conclusion;
    if (JOB_STATUS !== 'success' && precedent === 'success') await alerte('Courtier fictif en panne', `Le dernier passage du courtier a échoué (${JOB_STATUS}). Les stops et les ordres ne sont plus traités tant que ça dure. Ouvre le lien pour voir l'erreur.`, 5);
    if (JOB_STATUS === 'success' && precedent && precedent !== 'success') await alerte('Courtier fictif rétabli', 'Le courtier refonctionne : stops, ordres et pages sont de nouveau à jour.', 3);
  } catch (e) { console.error('Vérification des passages impossible :', e.message) }

  if (EVENT !== 'schedule') return; // les contrôles suivants ne tournent qu'avec le passage de secours (toutes les 30 min)

  // 2. cron-job.org ne déclenche plus le courtier
  try {
    const d = (await api('/actions/workflows/suivi.yml/runs?event=workflow_dispatch&per_page=1')).workflow_runs[0];
    const minutes = d ? (now - new Date(d.created_at)) / 60e3 : Infinity;
    if (minutes > 30 && minutes < 65) await alerte('cron-job.org ne lance plus le courtier', `Aucun déclenchement depuis ${Math.round(minutes)} minutes. Le courtier ne passe plus qu'environ toutes les 30 minutes (secours GitHub). Vérifie l'historique de la tâche sur cron-job.org, ou si la clé GitHub a expiré.`);
  } catch (e) { console.error('Vérification de cron-job.org impossible :', e.message) }

  // 3. Les agents de la nuit n'ont rien enregistré (contrôle une fois par jour, au passage de 2 h 17 UTC)
  if (now.getUTCHours() === 2 && now.getUTCMinutes() < 30) {
    try {
      const depuis = now.toISOString().slice(0, 10) + 'T00:00:00Z';
      const commits = await api(`/commits?since=${depuis}&per_page=100`);
      if (!commits.some(c => c.commit.message.startsWith('Agents du'))) await alerte('Les agents ne sont pas passés cette nuit', "Aucun enregistrement « Agents du … » depuis minuit (UTC). Le stratège, l'analyste et le trader n'ont pas tourné, ou n'ont pas pu enregistrer : pas de nouveaux ordres aujourd'hui. Regarde la tâche « Agents trading » sur claude.ai/code/routines.", 4);
    } catch (e) { console.error('Vérification des agents impossible :', e.message) }
  }
})();
