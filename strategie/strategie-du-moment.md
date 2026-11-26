# Stratégie du moment
Date de l'analyse : 2026-11-26
Valable tant que : VIX > 20 OU (pour au moins 3 des 6 actifs cibles) SMA50 et SMA200 alignées dans le même sens que le prix (tendances directionnelles franches). À réviser si le VIX repasse durablement sous 18 (10 séances consécutives) avec le S&P 500 revenu au-dessus de sa SMA200 : régime de « bull calme » où le buy & hold et le retour à la moyenne long-only redeviennent plus adaptés. Révision obligatoire après la Fed du 8-9 décembre 2026 et la BCE du 17 décembre 2026.

## Régime de marché constaté
Données des séances du 23 au 25 novembre 2026 (marché US fermé le 26/11, Thanksgiving).

- **Actions US : correction en volatilité élevée.** Le S&P 500 a clôturé sous sa SMA200 le 17/11 (7 340,53 contre 7 346,64), sa première clôture sous ce niveau depuis le 7 avril. Le 20/11, le S&P 500 et le Dow ont clôturé en correction (plus de 10 % sous leurs records), avec un plus bas de clôture à 6 910. Le 23/11, l'indice a rebondi de +4,7 % (7 237), puis il a clôturé à 7 201,09 le 24/11 (8e baisse en 9 séances) et à 7 182,78 le 25/11, après une baisse intraday de 3,2 %. Niveaux techniques au 23/11 : SMA50 7 618, SMA200 7 361, RSI14 41. La SMA50 reste donc au-dessus de la SMA200, mais le prix est sous les deux : la structure est **mixte, sans tendance exploitable**.
- **Nasdaq-100 / semi-conducteurs : tendance baissière.** Le Nasdaq-100 était à −14,3 % de son record du 6 octobre et 5 % sous sa SMA200 (au 23/11). La semaine du 20/11 a été la pire pour le Nasdaq depuis mars 2020 (−10 %). Nvidia a perdu environ 27 à 40 % en novembre (démission du CEO, enquête de la SEC). Le marché tourne vers la value, la santé et l'equal-weight.
- **Europe : plus résistante.** Le DAX est revenu au-dessus de sa SMA200 (25 337 contre 24 980 le 23/11), à environ 5 % de son record du 12/11. Le CAC 40 a clôturé à 7 980,57 le 25/11 (−0,75 %).
- **Volatilité élevée.** VIX à 26,36 le 24/11, puis 28,29 le 25/11 après un passage au-dessus de 30 en séance. Le VIX a pris +67 % sur la semaine du 20/11.
- **Taux : cycle de hausse.** Une hausse de 25 pb de la Fed le 9 décembre est quasi certaine (CME FedWatch environ 97,8 %). La Fed a déjà monté ses taux en septembre. Le PCE d'octobre est à 3,8 % sur un an (3,3 % en core). Le 10 ans US est à 4,85 % après être passé au-dessus de 5 %, le 2 ans à 4,61 %. Le taux de dépôt de la BCE est à 2,50 % (hausses en juin et septembre), avec une hausse attendue le 17 décembre et une inflation de 4,0 % en zone euro. De nouveaux droits de douane Section 301 sont proposés.
- **Dollar fort.** L'EUR/USD a touché un plus bas de 19 mois vers 1,095-1,096 (18-20/11), contre un plus haut de 1,2067 en janvier. Le DXY est à environ 103,7.
- **Or : tendance baissière marquée.** Environ 3 535 $, plus bas de 14 mois, contre un pic proche de 5 600 $ en janvier. Il a perdu environ 9 % sur la semaine du 20/11.
- **Pétrole : élevé et soumis aux chocs géopolitiques.** Brent à 94,61 $ et WTI à 83,68 $ le 25/11 (Iran, détroit d'Ormuz, frappe houthie sur Ras Tanura).
- **Bitcoin : tendance baissière.** Environ 60 000 $, sous sa SMA200 depuis le 11-12/11. La SMA200 était proche de 72 270 $ le 22/11. Un double sommet a été cassé le 5/11.
- **Corrélations.** On observe une liquidation transversale (actions, métaux et crypto baissent ensemble). La corrélation entre le S&P 500 et le 10 ans US est passée de −70 % à +40 % en un mois (Cboe, 2/11). Les obligations ont toutefois joué leur rôle de refuge la semaine du 20/11.
- **Suivi de tendance (CTA).** Le SG Trend Index est à −2,79 % en novembre mais à +11,21 % depuis le début de l'année (au 20/11). Les positions courtes sur les métaux précieux, le bitcoin et certaines devises ont gagné. Les positions longues sur actions et cuivre ont subi des retournements.

**Classement du régime :** volatilité haute, aversion au risque, taux en hausse et dollar fort. Les tendances sont **directionnelles et persistantes sur plusieurs classes d'actifs** (or, bitcoin et EUR/USD en baisse, dollar en hausse) et **en transition ou en whipsaw sur les indices actions** (prix sous la SMA200 mais SMA50 encore au-dessus de la SMA200, rebonds violents de +4 à +5 % en une séance).

## Stratégie retenue
- **Nom :** Suivi de tendance multi-actifs « Donchian 55/20 + filtre SMA50/200 + stops ATR + taille de position ajustée à la volatilité » (proche des Turtles et du trend following CTA).
- **Famille :** suivi de tendance / time-series momentum, long et short.
- **Horizon :** moyen terme. Durée typique d'une position de quelques semaines à quelques mois. Calcul en clôture journalière, exécution à l'ouverture suivante.
- **Marchés / actifs cibles (symboles Yahoo Finance) :**
  1. `^GSPC` : S&P 500
  2. `^FCHI` : CAC 40
  3. `GC=F` : or (future continu)
  4. `EURUSD=X` : EUR/USD
  5. `BTC-USD` : Bitcoin
  6. `CL=F` : pétrole WTI (future continu)

**Pourquoi cette stratégie :**
1. **Niveau de preuve le plus élevé** parmi les stratégies applicables avec des données OHLC seules. Le time-series momentum est documenté sur 58 instruments liquides (Moskowitz, Ooi et Pedersen, 2012) et sur plus d'un siècle (Hurst, Ooi et Pedersen, 2017).
2. **Le régime actuel s'y prête.** Des tendances nettes existent dans plusieurs classes d'actifs décorrélées (or, bitcoin, EUR/USD), et les CTA sont à environ +11 % sur l'année 2026. Historiquement, le suivi de tendance a bien performé lors des marchés baissiers prolongés (« crisis alpha »), car il peut être vendeur.
3. **Il traite le principal danger actuel, le whipsaw sur les indices actions.** Le double filtre (cassure de Donchian 55 ET alignement SMA50/SMA200 ET prix du bon côté de la SMA200) bloque les entrées tant que la structure est contradictoire, ce qui est le cas aujourd'hui du S&P 500.
4. **Il est adapté à la haute volatilité.** La taille de position est ajustée par l'ATR et réduite quand l'ATR s'emballe (gestion de la volatilité, Moreira et Muir, 2017 ; Harvey et al., 2018).
5. **Il coûte peu.** Les transactions sont peu nombreuses (quelques allers-retours par actif et par an), donc les frais et le slippage pèsent peu. Les paramètres sont standards (55/20, 50/200), sans optimisation sur 2026, ce qui limite le risque d'overfitting.

## Règles précises
Toutes les valeurs sont calculées sur la **clôture du jour J**. Les ordres sont exécutés à l'**ouverture de J+1**, sauf les stops, qui sont exécutés en séance. Pour le bitcoin, on utilise son propre calendrier de 7 jours sur 7. Chaque actif est traité indépendamment.

**Indicateurs (définitions exactes) :**
- `SMA50`, `SMA200` : moyennes arithmétiques des clôtures sur 50 et 200 séances.
- `DonchianHaut55` : plus haut des `High` des 55 séances **précédentes** (J−55 à J−1, sans J). `DonchianBas55` : plus bas des `Low` sur la même fenêtre.
- `DonchianHaut20` / `DonchianBas20` : idem sur les 20 séances précédentes.
- `ATR20` : Average True Range de Wilder sur 20 séances, avec TR = max(High−Low, |High−Close(J−1)|, |Low−Close(J−1)|).
- `ATRmoy250` : moyenne simple d'`ATR20` sur les 250 dernières séances.
- Il faut au moins 250 séances d'historique avant le premier signal.

**Conditions d'entrée :**
- **Achat (long)** si, à la clôture de J, les trois conditions suivantes sont réunies :
  1. `Close > DonchianHaut55`
  2. `SMA50 > SMA200`
  3. `Close > SMA200`

  L'achat a lieu à l'ouverture de J+1.
- **Vente à découvert (short)** si, à la clôture de J, les trois conditions suivantes sont réunies :
  1. `Close < DonchianBas55`
  2. `SMA50 < SMA200`
  3. `Close < SMA200`

  La vente a lieu à l'ouverture de J+1.
- Une seule position par actif, sans pyramidage.
- Après une sortie, une nouvelle entrée dans le même sens exige une **nouvelle** cassure du canal à 55 jours, survenue après la date de sortie.

**Conditions de sortie (la première condition remplie s'applique) :**
1. **Stop initial (en séance) :**
   - Long : stop = prix d'entrée − 2,5 × ATR20 (ATR20 de J, le jour du signal).
   - Short : stop = prix d'entrée + 2,5 × ATR20.
   - Exécution : si le Low (pour un long) ou le High (pour un short) touche le stop, la sortie se fait au niveau du stop. Si l'ouverture se fait déjà au-delà du stop (gap), la sortie se fait au prix d'ouverture.
2. **Stop suiveur (chandelier, en séance) :**
   - Long : stop = max(stop précédent, plus haut des High depuis l'entrée − 3 × ATR20).
   - Short : stop = min(stop précédent, plus bas des Low depuis l'entrée + 3 × ATR20).
   - Le stop ne peut que se resserrer. Il est recalculé chaque soir et actif le lendemain.
3. **Sortie de canal :**
   - Long : si `Close < DonchianBas20`, sortie à l'ouverture de J+1.
   - Short : si `Close > DonchianHaut20`, sortie à l'ouverture de J+1.
4. **Sortie temporelle :** si, après 30 séances en position, le gain latent (à la clôture) est inférieur à +1 × ATR20 d'entrée, sortie à l'ouverture suivante.
5. **Objectif de gain :** aucun. On laisse courir les gains, ce qui est le principe du suivi de tendance.

**Gestion du risque :**
- **Risque par trade :** 0,5 % du capital courant. Taille = (0,005 × capital) / (2,5 × ATR20 au signal), arrondie à l'unité inférieure (ou à la fraction minimale négociable).
- **Réduction en volatilité extrême :** si `ATR20 > 1,5 × ATRmoy250` le jour du signal, le risque par trade passe à 0,25 %.
- **Plafond par position :** la valeur notionnelle est limitée à 25 % du capital (15 % pour `BTC-USD`).
- **Plafond global :** exposition brute (somme des notionnels longs et courts en valeur absolue) ≤ 100 % du capital, et risque ouvert total (somme des distances aux stops × tailles) ≤ 3 % du capital. Si une nouvelle entrée dépasse un plafond, on réduit sa taille jusqu'à respecter le plafond. Si la taille obtenue est inférieure à 25 % de la taille théorique, on n'entre pas.
- **Stop maximum :** la perte sur un trade ne doit jamais dépasser 2,5 × ATR20 d'entrée, hors gap. En cas de gap, on accepte la perte à l'ouverture.
- **Coupe-circuit :** si la courbe de capital recule de 15 % depuis son plus haut, toutes les tailles de nouvelles positions sont divisées par 2 jusqu'à un nouveau plus haut de capital.
- **Coûts à simuler :**
  - `^GSPC`, `^FCHI`, `EURUSD=X` : 0,05 % par côté.
  - `GC=F`, `CL=F` : 0,08 % par côté.
  - `BTC-USD` : 0,15 % par côté.
  - Slippage supplémentaire de 0,02 % (0,10 % pour BTC).
  - Coût de portage des shorts et des contrats futures : non modélisé. C'est une limite à garder en tête.

**Filtres (quand NE PAS ouvrir de nouvelle position) :**
- **Gap à l'ouverture :** si |Open(J+1) − Close(J)| > 1 × ATR20, on n'entre pas ce jour-là. On réévalue le signal le lendemain : il doit toujours être valide.
- **Bougie extrême :** si la séance du signal a une amplitude (High − Low) > 3 × ATR20, on attend une séance de confirmation. L'entrée se fait si la clôture de J+1 est toujours au-delà du canal de 55 jours.
- **Signaux contradictoires :** si les SMA ne sont pas alignées avec le prix, on ne trade pas. C'est la situation actuelle du `^GSPC` : prix sous la SMA200 mais SMA50 au-dessus.
- **Filtres macro facultatifs, non requis par le simulateur :** ne pas ouvrir de nouvelle position la veille ou le jour d'une décision de la Fed (9/12/2026) ou de la BCE (17/12/2026). Les positions déjà ouvertes sont conservées avec leur stop.

## Données nécessaires pour l'appliquer
- **Données :** OHLC journalier et volume pour les 6 symboles Yahoo (`^GSPC`, `^FCHI`, `GC=F`, `EURUSD=X`, `BTC-USD`, `CL=F`), avec au moins 300 séances d'historique (idéalement plus de 10 ans pour le backtest).
- **Calculs :** SMA50, SMA200, Donchian 55 et 20 (fenêtres excluant le jour courant), ATR20 de Wilder, moyenne d'ATR20 sur 250 séances, RSI(2) et SMA5 pour l'alternative.
- **Le volume n'est pas utilisé** par les règles. Il sert seulement à écarter les jours sans cotation (volume nul sur un indice, ou séance avec High = Low).
- **Précautions de données :**
  - `GC=F` et `CL=F` sont des futures continus Yahoo, avec des sauts au moment des rolls. Il faut vérifier les gaps de roll avant de les interpréter comme des signaux.
  - `EURUSD=X` a un volume nul ou peu fiable.
  - Le marché US était fermé le 26/11/2026 et la séance du 27/11 est raccourcie.
- **Facultatif, pour les filtres macro :** VIX (`^VIX`) et calendrier de la Fed et de la BCE.

## Stratégie alternative
**Retour à la moyenne court terme « RSI(2) » sur indices actions (style Connors), avec filtre de tendance SMA200.**
- **Famille et horizon :** retour à la moyenne, de 2 à 10 jours.
- **Actifs (Yahoo) :** `^GSPC`, `^FCHI`, `^GDAXI`, `^NDX`.
- **Quand la préférer :** si les indices actions continuent d'osciller sans tendance (alternance de baisses de −3 % et de rebonds de +4 %). Le suivi de tendance subit alors des faux signaux, alors que le retour à la moyenne en profite. Elle diversifie bien la stratégie principale car ses performances sont faiblement corrélées aux siennes.

**Règles :**
- **Indicateurs :** RSI(2) de Wilder sur les clôtures, SMA5, SMA200, ATR20.
- **Long :** si `Close > SMA200` ET `RSI(2) < 10`, achat à l'ouverture de J+1.
- **Short (taille divisée par 2) :** si `Close < SMA200` ET `RSI(2) > 95`, vente à l'ouverture de J+1.
- **Sorties :**
  - Long : sortie à l'ouverture de J+1 si `Close > SMA5`.
  - Short : sortie à l'ouverture de J+1 si `Close < SMA5`.
  - Sortie temporelle : 10 séances pour un long, 5 séances pour un short.
  - Stop catastrophe en séance : 2,5 × ATR20 depuis le prix d'entrée.
- **Taille :** risque de 0,5 % du capital par trade, avec Taille = 0,005 × capital / (2,5 × ATR20). Plafond notionnel de 30 % par indice, au plus 2 positions simultanées. Réduction à 0,25 % si `ATR20 > 1,5 × ATRmoy250`.
- **Filtres :**
  - Pas d'entrée si le gap d'ouverture dépasse 1 × ATR20.
  - Pas d'entrée longue si la clôture a perdu plus de 3 × ATR20 sur les 3 dernières séances (chute en cascade).
- **Coûts :** 0,05 % par côté, plus 0,02 % de slippage. Les trades sont nombreux, donc les coûts pèsent beaucoup : il faut toujours backtester avec les frais.
- **État actuel :**
  - `^GSPC` et `^NDX` sont sous leur SMA200 : seul le côté short peut se déclencher.
  - `^GDAXI` est au-dessus de sa SMA200 (au 23/11) : le côté long est possible.
- **Niveau de preuve :** **plausible**, inférieur à celui de la stratégie principale. Le retour à la moyenne à très court terme sur indices est bien documenté par des praticiens (Connors et Alvarez) et par l'autocorrélation négative des rendements journaliers d'indices observée depuis les années 2000. En revanche, il existe peu d'études académiques hors échantillon, et l'avantage s'est réduit après publication (McLean et Pontiff, 2016). La version short est la moins étayée. Ce type de stratégie a une asymétrie défavorable : beaucoup de petits gains et des pertes rares mais lourdes en cas de krach prolongé.

## Limites et risques
- **Whipsaw :** le suivi de tendance perd sur les retournements en V. Le SG Trend Index est déjà à −2,8 % sur novembre 2026. Le rebond de +4,7 % du 23/11 est typique de ces pièges. Une partie des trades sera perdante : un taux de réussite de 35 à 45 % est normal pour cette famille, car la rentabilité vient des quelques grosses tendances.
- **Risque de retournement des tendances actuelles :** l'or (−37 % depuis janvier), le bitcoin et l'EUR/USD sont très étendus. Une pause de la Fed, une désescalade au Moyen-Orient ou une surprise désinflationniste pourrait provoquer des rallyes de « short squeeze ». Les stops ATR limitent la perte unitaire, pas la série de pertes.
- **Gaps et événements :** décision de la Fed (9/12), BCE (17/12), chocs pétroliers (Ormuz, Houthis), nouveaux droits de douane. Les stops ne protègent pas contre les gaps d'ouverture. Le pétrole et le bitcoin sont les plus exposés.
- **Petit univers :** 6 actifs offrent une diversification bien moindre que celle des CTA, qui en traitent 50 à 100. Les résultats seront plus irréguliers que ceux du SG Trend Index.
- **Limites du simulateur :** les données OHLC Yahoo comportent des rolls de futures, il n'y a ni coût de financement ni dividendes (`^GSPC` et `^FCHI` sont des indices de prix), et les shorts sont supposés possibles sans contrainte.
- **Overfitting :** ne pas optimiser les paramètres (55/20/50/200/2,5/3) sur la période 2025-2026. Les tester tels quels sur un historique long. Pour toute variante, se référer à Bailey et López de Prado (Deflated Sharpe Ratio).
- **Données de diagnostic :** certaines sources divergent légèrement (SMA200 du S&P citée à 7 346, 7 348 ou 7 361 selon la date et la source). Le simulateur doit recalculer tous les indicateurs lui-même.
- **Performance passée :** rien ne garantit les performances futures. La prime de tendance a connu de longues phases plates (par exemple 2012-2018, ainsi que le premier semestre 2025).

Ceci n'est pas un conseil financier. Le trading comporte un risque de perte en capital.

## Sources
Marché (données datées) :
- Closing Look, 24/11/2026 : https://cappnotes.substack.com/p/closing-look-tuesday-november-24
- Closing Look, 25/11/2026 : https://cappnotes.substack.com/p/closing-look-wednesday-november-25
- Motley Fool, Stock Market Today 24/11/2026 : https://www.fool.com/coverage/stock-market-today/2026/11/24/stock-market-today-nov-24-tech-sell-off-drags-nasdaq-as-dow-gains-on-value-rotation/
- Motley Fool, 25/11/2026 : https://www.fool.com/coverage/stock-market-today/2026/11/25/stock-market-today-nov-25-dow-erases-1-100-point-loss-as-wall-street-stages-dramatic-late-day-comeback/
- IG, niveaux techniques S&P 500 / Nasdaq-100 / DAX, 25/11/2026 : https://www.ig.com/en-ch/news-and-trade-ideas/sp500-nasdaq-100-dax-semiconductors-technical-analysis-261125
- CNBC, S&P 500 sous la SMA200, 18/11/2026 : https://www.cnbc.com/2026/11/18/sp-500-falls-below-200-day-moving-average.html
- CNBC, cinq causes de la correction, 20/11/2026 (mis à jour le 23/11) : https://www.cnbc.com/2026/11/20/sp-500-correction-market-sell-off.html
- Cboe, Week of 11/2/2026 : https://www.cboe.com/insights/posts/week-of-11-2-2026-tech-rout-muted-vol-bullish-positioning-unwinds
- Cboe, Week of 11/9/2026 : https://www.cboe.com/insights/posts/week-of-11-9-2026-no-contagion-yet-equity-vol-spikes-macro-vol-fades
- Cboe, Week of 11/16/2026 : https://www.cboe.com/insights/posts/week-of-11-16-2026-retail-turns-bearish-on-nvda-ahead-of-earnings/
- MoneyVox, CAC 40 au 25/11/2026 : https://www.moneyvox.fr/bourse/actualites/111425/le-nasdaq-plonge-le-cac-40-limite-la-casse-les-infos-bourse-du-mercredi-25-novembre-2026
- Boursorama, BCE 29/10/2026 : https://www.boursorama.com/bourse/actualites-amp/la-bce-laisse-ses-taux-inchanges-l-inflation-pourrait-peser-sur-la-croissance-9ff96a59ee53fb73018e56ccc8595e20
- FXStreet, EUR/USD sous 1,10, 19/11/2026 : https://www.fxstreet.com/news/euro-stuck-under-110-as-weak-us-data-fails-to-slow-the-dollar-202611192225
- FXStreet, or proche du plus bas de 14 mois, 25/11/2026 : https://www.fxstreet.com/news/gold-hovers-near-14-month-low-as-traders-brace-for-us-pce-inflation-data-202611251104
- Mitrade, bitcoin sous la SMA200, 11/11/2026 : https://www.mitrade.com/insights/crypto-analysis/bitcoin/btc-double-top-neckline-20261111J1122
- TipRanks, analyse technique BTC-USD (consultée le 22/11/2026) : https://www.tipranks.com/cryptocurrency/btc-usd/technical-analysis
- Top Traders Unplugged, Trend Following Week in Review 20/11/2026 : https://www.toptradersunplugged.com/trend-following-week-in-review-november-20-2026/

Recherche académique :
- Moskowitz, Ooi, Pedersen (2012), « Time Series Momentum », JFE : https://doi.org/10.1016/j.jfineco.2011.11.003
- Hurst, Ooi, Pedersen (2017), « A Century of Evidence on Trend-Following Investing », AQR : https://www.aqr.com/Insights/Research/Journal-Article/A-Century-of-Evidence-on-Trend-Following-Investing
- Garg, Goulding, Harvey, Mazzoleni (2021), « Momentum Turning Points » : https://ssrn.com/abstract=3489539
- Moreira, Muir (2017), « Volatility-Managed Portfolios », JF : https://doi.org/10.1111/jofi.12513
- Harvey et al. (2018), « The Impact of Volatility Targeting » : https://ssrn.com/abstract=3175538
- Brock, Lakonishok, LeBaron (1992), « Simple Technical Trading Rules », JF : https://doi.org/10.1111/j.1540-6261.1992.tb04681.x
- Faber (2007), « A Quantitative Approach to Tactical Asset Allocation » : https://ssrn.com/abstract=962461
- McLean, Pontiff (2016), « Does Academic Research Destroy Stock Return Predictability? », JF : https://doi.org/10.1111/jofi.12365
- Bailey, López de Prado (2014), « The Deflated Sharpe Ratio » : https://ssrn.com/abstract=2460551
- Connors, Alvarez (2009), *Short Term Trading Strategies That Work*, TradingMarkets (ouvrage de praticiens, sans lien)
