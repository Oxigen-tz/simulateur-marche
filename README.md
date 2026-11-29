# Simulateur de marché

Simulateur de trading en **argent fictif** sur les vrais prix (Yahoo Finance) de 96 marchés : 21 indices, 13 matières premières, 10 devises, 7 cryptos et 45 actions de grandes entreprises (liste dans `scripts/univers.js`).

- **Page** (`web/index.html`) : rejoue jour par jour la stratégie, classe les marchés et affiche le portefeuille fictif.
- **Courtier fictif** (`portefeuille/courtier.js`) : toutes les 5 minutes environ, GitHub Actions exécute les ordres du trader aux vrais prix, surveille les stops, valorise le portefeuille de 100 € et redéploie la page sur GitHub Pages.
- **Données** (`scripts/suivi.js`) : prix Yahoo Finance des 96 marchés et `donnees/indicateurs.json` (indicateurs + positions théoriques de la stratégie), lu par les agents.
- **Agents Claude** (`.claude/agents/`), lancés chaque soir par une tâche Claude programmée dans le cloud :
  - `trading-stratege` choisit la stratégie (`strategie/strategie-du-moment.md`) ;
  - `trading-analyste-marche` l'applique au marché du jour (`analyses/`) ;
  - `trading-trader` décide des ordres (`portefeuille/ordres.json`), que le courtier exécute.

Aucun ordre réel n'est passé, aucun effet de levier.

**Ceci n'est pas un conseil financier. Le trading comporte un risque de perte en capital.**
