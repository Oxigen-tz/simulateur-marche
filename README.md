# Simulateur de marché

Simulateur de trading en **argent fictif** sur les vrais prix journaliers (Yahoo Finance) de 11 marchés : indices, or, pétrole, EUR/USD, Bitcoin, Ethereum.

- **Page** (`web/index.html`) : rejoue jour par jour la stratégie choisie, classe les marchés et affiche le suivi fictif de 100 €.
- **Suivi fictif** (`scripts/suivi.js`) : chaque heure, GitHub Actions télécharge les prix, recalcule le portefeuille de 100 € (or, suivi de tendance Donchian 55/20, départ le 26/11/2026) et redéploie la page sur GitHub Pages.
- **Agents Claude** (`.claude/agents/`) : `trading-stratege` choisit la stratégie (`strategie/strategie-du-moment.md`), `trading-analyste-marche` l'applique au marché du jour (`analyses/`). Ils sont lancés chaque soir par une tâche Claude programmée dans le cloud.

Les ordres sont simulés à l'ouverture du lendemain, frais compris. Aucun ordre réel n'est passé.

**Ceci n'est pas un conseil financier. Le trading comporte un risque de perte en capital.**
