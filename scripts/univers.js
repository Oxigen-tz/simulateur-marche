/* Univers des marchés suivis par le portefeuille fictif (symboles Yahoo Finance).
   core = marchés affichés dans le simulateur (historique 5 ans) ; les autres sont analysés par les agents (historique 2 ans).
   frais = % par passage d'ordre simulé. */
const T = { indice: 0.05, devise: 0.03, matiere: 0.08, crypto: 0.15, action: 0.10 };
const L = (type, liste, core = []) => liste.map(([sym, nom]) => ({ sym, nom, type, frais: T[type], core: core.includes(sym) }));
const CORE = ['^GSPC', '^FCHI', '^IXIC', '^NDX', '^GDAXI', '^STOXX50E', 'BTC-USD', 'ETH-USD', 'GC=F', 'CL=F', 'EURUSD=X'];
const UNIVERS = [
  ...L('indice', [
    ['^GSPC', 'S&P 500'], ['^NDX', 'Nasdaq-100'], ['^IXIC', 'Nasdaq'], ['^DJI', 'Dow Jones'], ['^RUT', 'Russell 2000'],
    ['^FCHI', 'CAC 40'], ['^GDAXI', 'DAX'], ['^STOXX50E', 'Euro Stoxx 50'], ['^FTSE', 'FTSE 100'], ['^IBEX', 'IBEX 35'],
    ['FTSEMIB.MI', 'FTSE MIB'], ['^AEX', 'AEX'], ['^SSMI', 'SMI'], ['^N225', 'Nikkei 225'], ['^HSI', 'Hang Seng'],
    ['000001.SS', 'Shanghai'], ['^KS11', 'KOSPI'], ['^AXJO', 'ASX 200'], ['^BSESN', 'Sensex'], ['^BVSP', 'Bovespa'], ['^GSPTSE', 'TSX'],
  ], CORE),
  ...L('matiere', [
    ['GC=F', 'Or'], ['SI=F', 'Argent'], ['PL=F', 'Platine'], ['HG=F', 'Cuivre'], ['CL=F', 'Pétrole WTI'], ['BZ=F', 'Pétrole Brent'],
    ['NG=F', 'Gaz naturel'], ['ZC=F', 'Maïs'], ['ZW=F', 'Blé'], ['ZS=F', 'Soja'], ['KC=F', 'Café'], ['SB=F', 'Sucre'], ['CC=F', 'Cacao'],
  ], CORE),
  ...L('devise', [
    ['EURUSD=X', 'EUR/USD'], ['GBPUSD=X', 'GBP/USD'], ['USDJPY=X', 'USD/JPY'], ['AUDUSD=X', 'AUD/USD'], ['USDCAD=X', 'USD/CAD'],
    ['USDCHF=X', 'USD/CHF'], ['NZDUSD=X', 'NZD/USD'], ['EURGBP=X', 'EUR/GBP'], ['EURJPY=X', 'EUR/JPY'], ['EURCHF=X', 'EUR/CHF'],
  ], CORE),
  ...L('crypto', [
    ['BTC-USD', 'Bitcoin'], ['ETH-USD', 'Ethereum'], ['SOL-USD', 'Solana'], ['XRP-USD', 'XRP'], ['BNB-USD', 'BNB'], ['ADA-USD', 'Cardano'], ['DOGE-USD', 'Dogecoin'],
  ], CORE),
  ...L('action', [
    ['AAPL', 'Apple'], ['MSFT', 'Microsoft'], ['NVDA', 'Nvidia'], ['AMZN', 'Amazon'], ['GOOGL', 'Alphabet'], ['META', 'Meta'], ['TSLA', 'Tesla'],
    ['AVGO', 'Broadcom'], ['AMD', 'AMD'], ['NFLX', 'Netflix'], ['ORCL', 'Oracle'], ['JPM', 'JPMorgan'], ['BAC', 'Bank of America'], ['V', 'Visa'],
    ['MA', 'Mastercard'], ['UNH', 'UnitedHealth'], ['LLY', 'Eli Lilly'], ['JNJ', 'Johnson & Johnson'], ['XOM', 'ExxonMobil'], ['WMT', 'Walmart'],
    ['COST', 'Costco'], ['PG', 'Procter & Gamble'], ['KO', 'Coca-Cola'], ['PEP', 'PepsiCo'], ['HD', 'Home Depot'],
    ['MC.PA', 'LVMH'], ['TTE.PA', 'TotalEnergies'], ['AIR.PA', 'Airbus'], ['OR.PA', "L'Oréal"], ['SAN.PA', 'Sanofi'], ['BNP.PA', 'BNP Paribas'],
    ['SU.PA', 'Schneider Electric'], ['RMS.PA', 'Hermès'], ['SAF.PA', 'Safran'], ['SAP.DE', 'SAP'], ['SIE.DE', 'Siemens'], ['ALV.DE', 'Allianz'],
    ['ASML.AS', 'ASML'], ['NESN.SW', 'Nestlé'], ['NOVN.SW', 'Novartis'], ['SHEL.L', 'Shell'], ['AZN.L', 'AstraZeneca'], ['HSBA.L', 'HSBC'],
    ['TSM', 'TSMC'], ['NVO', 'Novo Nordisk'],
  ]),
];
const PAR_SYM = Object.fromEntries(UNIVERS.map(u => [u.sym, u]));
module.exports = { UNIVERS, PAR_SYM, CORE };
