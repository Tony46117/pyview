// Built-in instrument catalog.
//
// The symbol picker must never depend on the backend or on Yahoo being up: a
// trader should always be able to open the list and switch instrument. This
// catalog mirrors STATIC_INSTRUMENTS / POPULAR_SYMBOLS in app.py, answers the
// search locally, and is merged with server results when the data service
// responds.

export type Instrument = {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
};

const CATALOG: [string, string, string, string][] = [
  ['XAUUSD', 'Gold / U.S. Dollar', 'FX', 'Commodity'],
  ['EURUSD', 'Euro / U.S. Dollar', 'FX', 'Currency'],
  ['GBPUSD', 'British Pound / U.S. Dollar', 'FX', 'Currency'],
  ['USDJPY', 'U.S. Dollar / Japanese Yen', 'FX', 'Currency'],
  ['AUDUSD', 'Australian Dollar / U.S. Dollar', 'FX', 'Currency'],
  ['USDCAD', 'U.S. Dollar / Canadian Dollar', 'FX', 'Currency'],
  ['USDCHF', 'U.S. Dollar / Swiss Franc', 'FX', 'Currency'],
  ['NZDUSD', 'New Zealand Dollar / U.S. Dollar', 'FX', 'Currency'],
  ['AUDCAD', 'Australian Dollar / Canadian Dollar', 'FX', 'Currency'],
  ['AUDCHF', 'Australian Dollar / Swiss Franc', 'FX', 'Currency'],
  ['AUDJPY', 'Australian Dollar / Japanese Yen', 'FX', 'Currency'],
  ['AUDNZD', 'Australian Dollar / New Zealand Dollar', 'FX', 'Currency'],
  ['CADCHF', 'Canadian Dollar / Swiss Franc', 'FX', 'Currency'],
  ['CADJPY', 'Canadian Dollar / Japanese Yen', 'FX', 'Currency'],
  ['CHFJPY', 'Swiss Franc / Japanese Yen', 'FX', 'Currency'],
  ['EURAUD', 'Euro / Australian Dollar', 'FX', 'Currency'],
  ['EURCAD', 'Euro / Canadian Dollar', 'FX', 'Currency'],
  ['EURCHF', 'Euro / Swiss Franc', 'FX', 'Currency'],
  ['EURGBP', 'Euro / British Pound', 'FX', 'Currency'],
  ['EURNZD', 'Euro / New Zealand Dollar', 'FX', 'Currency'],
  ['GBPAUD', 'British Pound / Australian Dollar', 'FX', 'Currency'],
  ['GBPCAD', 'British Pound / Canadian Dollar', 'FX', 'Currency'],
  ['GBPCHF', 'British Pound / Swiss Franc', 'FX', 'Currency'],
  ['GBPNZD', 'British Pound / New Zealand Dollar', 'FX', 'Currency'],
  ['NZDCAD', 'New Zealand Dollar / Canadian Dollar', 'FX', 'Currency'],
  ['NZDCHF', 'New Zealand Dollar / Swiss Franc', 'FX', 'Currency'],
  ['NZDJPY', 'New Zealand Dollar / Japanese Yen', 'FX', 'Currency'],
  ['USDSGD', 'U.S. Dollar / Singapore Dollar', 'FX', 'Currency'],
  ['USDZAR', 'U.S. Dollar / South African Rand', 'FX', 'Currency'],
  ['USDMXN', 'U.S. Dollar / Mexican Peso', 'FX', 'Currency'],
  ['XAGUSD', 'Silver / U.S. Dollar', 'FX', 'Commodity'],
  ['WTI', 'WTI Crude Oil', 'NYM', 'Commodity'],
  ['UKOIL', 'Brent Crude Oil', 'ICE', 'Commodity'],
  ['NGAS', 'Natural Gas', 'NYM', 'Commodity'],
  ['COPPER', 'Copper', 'COMEX', 'Commodity'],
  ['XAUUSD247', 'Gold 24/7', 'OTC', 'Commodity'],
  ['BTC-USD', 'Bitcoin USD', 'CCC', 'Cryptocurrency'],
  ['ETH-USD', 'Ethereum USD', 'CCC', 'Cryptocurrency'],
  ['SPX', 'S&P 500', 'SNP', 'Index'],
  ['NAS100', 'Nasdaq 100', 'NASDAQ', 'Index'],
  ['US30', 'Dow Jones 30', 'DJI', 'Index'],
  ['GER40', 'DAX 40', 'XETRA', 'Index'],
  ['UK100', 'FTSE 100', 'LSE', 'Index'],
  ['JP225', 'Nikkei 225', 'TSE', 'Index'],
  ['AUS200', 'Australia 200', 'ASX', 'Index'],
  ['HK50', 'Hong Kong 50', 'HKEX', 'Index'],
  ['FRA40', 'France 40', 'EURONEXT', 'Index'],
  ['ESTX50', 'Euro Stoxx 50', 'EUREX', 'Index'],
  ['US2000', 'Russell 2000', 'NYSE', 'Index'],
  ['VIX', 'CBOE Volatility Index', 'CBOE', 'Index'],
  ['SOL-USD', 'Solana USD', 'CCC', 'Cryptocurrency'],
  ['XRP-USD', 'XRP USD', 'CCC', 'Cryptocurrency'],
  ['ADA-USD', 'Cardano USD', 'CCC', 'Cryptocurrency'],
  ['DOGE-USD', 'Dogecoin USD', 'CCC', 'Cryptocurrency'],
  ['LTC-USD', 'Litecoin USD', 'CCC', 'Cryptocurrency'],
  ['BCH-USD', 'Bitcoin Cash USD', 'CCC', 'Cryptocurrency'],
  ['LINK-USD', 'Chainlink USD', 'CCC', 'Cryptocurrency'],
  ['DOT-USD', 'Polkadot USD', 'CCC', 'Cryptocurrency'],
  ['AVAX-USD', 'Avalanche USD', 'CCC', 'Cryptocurrency'],
  ['XLM-USD', 'Stellar USD', 'CCC', 'Cryptocurrency'],
  ['TRX-USD', 'TRON USD', 'CCC', 'Cryptocurrency'],
  ['SHIB-USD', 'Shiba Inu USD', 'CCC', 'Cryptocurrency'],
  ['ATOM-USD', 'Cosmos USD', 'CCC', 'Cryptocurrency'],
  ['AAPL', 'Apple Inc.', 'NASDAQ', 'Equity'],
  ['NVDA', 'NVIDIA Corporation', 'NASDAQ', 'Equity'],
  ['TSLA', 'Tesla, Inc.', 'NASDAQ', 'Equity'],
];

export const INSTRUMENTS: Instrument[] = CATALOG.map(([symbol, name, exchange, type]) => ({
  symbol,
  name,
  exchange,
  type,
}));

const BY_SYMBOL = new Map(INSTRUMENTS.map((item) => [item.symbol, item]));

const POPULAR = [
  'XAUUSD',
  'XAUUSD247',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'BTC-USD',
  'ETH-USD',
  'SOL-USD',
  'XRP-USD',
  'SPX',
  'AAPL',
  'NVDA',
];

export const POPULAR_INSTRUMENTS: Instrument[] = POPULAR.map(
  (symbol) => BY_SYMBOL.get(symbol) as Instrument,
).filter(Boolean);

// What traders type versus the symbol the feed uses.
const ALIASES: Record<string, string> = {
  btcusd: 'BTC-USD',
  btc: 'BTC-USD',
  ethusd: 'ETH-USD',
  eth: 'ETH-USD',
  gold247: 'XAUUSD247',
  gold: 'XAUUSD',
  silver: 'XAGUSD',
  nasdaq: 'NAS100',
  dax: 'GER40',
  dow: 'US30',
  sp500: 'SPX',
  sandp: 'SPX',
};

export function lookupInstrument(symbol: string): Instrument | null {
  if (!symbol) return null;
  return BY_SYMBOL.get(String(symbol).toUpperCase()) || null;
}

/** Local, offline-safe instrument search with the same ranking everywhere. */
export function searchInstruments(query: string): Instrument[] {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return POPULAR_INSTRUMENTS.map((item) => ({ ...item }));

  const scored: { item: Instrument; score: number; order: number }[] = [];
  INSTRUMENTS.forEach((item, order) => {
    const symbol = item.symbol.toLowerCase();
    const name = item.name.toLowerCase();
    let score = 0;
    if (symbol === needle) score = 0;
    else if (symbol.startsWith(needle)) score = 1;
    else if (name.startsWith(needle)) score = 2;
    else if (symbol.includes(needle)) score = 3;
    else if (name.includes(needle)) score = 4;
    else return;
    scored.push({ item, score, order });
  });

  const alias = ALIASES[needle];
  if (alias && !scored.some((entry) => entry.item.symbol === alias)) {
    const item = BY_SYMBOL.get(alias);
    if (item) scored.push({ item, score: 0, order: -1 });
  }

  scored.sort((a, b) => a.score - b.score || a.order - b.order);
  return scored.slice(0, 12).map((entry) => ({ ...entry.item }));
}
