import moment from 'moment-timezone';

const exchangeMarketTimings: {
  [key: string]: {
    timezone: string;
    open: string;
    close: string;
    days: number[];
  };
} = {
  NSE: { timezone: "Asia/Kolkata", open: "09:15", close: "15:30", days: [1, 2, 3, 4, 5] },
  MCX: { timezone: "Asia/Kolkata", open: "09:00", close: "23:30", days: [1, 2, 3, 4, 5] },
  COMEX: { timezone: "America/New_York", open: "18:00", close: "17:00", days: [0, 1, 2, 3, 4] },
  FOREX: { timezone: "Etc/UTC", open: "00:00", close: "23:59", days: [1, 2, 3, 4, 5] },
  GLOBAL: { timezone: "Etc/UTC", open: "00:00", close: "23:59", days: [1, 2, 3, 4, 5] },
  MOPT: { timezone: "Asia/Singapore", open: "09:00", close: "17:00", days: [1, 2, 3, 4, 5] },
  NCDS: { timezone: "Asia/Kolkata", open: "09:00", close: "17:00", days: [1, 2, 3, 4, 5] },
};

export function isMarketOpen(exchange?: string): boolean {
  if (!exchange || typeof exchange !== 'string') {
    console.warn('[isMarketOpen] Invalid exchange provided:', exchange);
    return false;
  }

  const config = exchangeMarketTimings[exchange.toUpperCase()];
  if (!config) {
    console.warn('[isMarketOpen] Unknown exchange:', exchange);
    return false;
  }

  const now = moment().tz(config.timezone);
  const day = now.day();
  if (!config.days.includes(day)) return false;

  const open = moment.tz(`${now.format("YYYY-MM-DD")} ${config.open}`, config.timezone);
  const close = moment.tz(`${now.format("YYYY-MM-DD")} ${config.close}`, config.timezone);

  return now.isBetween(open, close);
}
