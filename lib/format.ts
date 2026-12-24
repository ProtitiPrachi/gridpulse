import { DAY, HOUR } from "./time";
import type { Interval } from "./types";

const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
const dayMonth = utc({ day: "numeric", month: "short" });
const clock = utc({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** A true minus for negatives, and a plus when asked for. */
const sign = (value: number, plus = ""): string => (value < 0 ? "−" : value > 0 ? plus : "");

/** 49358 to "49,358". */
export const formatNumber = (value: number): string => whole.format(value);

/** 4881617 to "৳4.88M", 49358 to "৳49.4k", 812 to "৳812". */
export function formatTaka(value: number): string {
  const size = Math.abs(value);
  if (size >= 999_500) return `${sign(value)}৳${(size / 1e6).toFixed(2)}M`;
  if (size >= 99_950) return `${sign(value)}৳${whole.format(size / 1e3)}k`;
  if (size >= 999.5) return `${sign(value)}৳${(size / 1e3).toFixed(1)}k`;
  return `${sign(value)}৳${whole.format(size)}`;
}
export const formatTakaExact = (value: number): string => `${sign(value)}৳${whole.format(Math.abs(value))}`;

/** 0.163 to "16%", or "16.3%" with one digit. */
export const formatPercent = (share: number, digits = 0): string => `${(share * 100).toFixed(digits)}%`;

/** 0.035 to "+3.5%". Rounds first, so a tiny change reads "0.0%" and not "+0.0%". */
export function formatChange(share: number): string {
  const percent = Math.round(share * 1000) / 10;
  return `${sign(percent, "+")}${Math.abs(percent).toFixed(1)}%`;
}

export const formatDay = (ms: number): string => dayMonth.format(ms);
export const formatTime = (ms: number): string => clock.format(ms);
export const formatDateTime = (ms: number): string => `${formatDay(ms)}, ${formatTime(ms)}`;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Takes a weekday number (0 is Sunday), not a timestamp: "Sun", or "Sunday" when long. */
export function formatWeekday(weekday: number, style: "short" | "long" = "short"): string {
  const name = WEEKDAYS[weekday] ?? "";
  return style === "long" ? name : name.slice(0, 3);
}

const hour = (value: number): string => `${String(value).padStart(2, "0")}:00`;
/** Two-hour block 9 to "18:00 to 20:00". */
export const formatBlock = (block: number): string => `${hour(block * 2)} to ${hour(block * 2 + 2)}`;

/** The end is exclusive: 13 Dec to 20 Dec 00:00 reads "13 Dec to 19 Dec". */
export function formatRange(range: Interval): string {
  const last = range.end - DAY;
  return last <= range.start ? formatDay(range.start) : `${formatDay(range.start)} to ${formatDay(last)}`;
}

/** Length of time in its largest sensible unit, rounded down: "3 days", "1 day", "16 hours". */
export function formatElapsed(ms: number): string {
  if (ms >= DAY) return plural(Math.floor(ms / DAY), "day");
  if (ms >= HOUR) return plural(Math.floor(ms / HOUR), "hour");
  return "under an hour";
}

const FAULT_NAMES: Record<string, string> = {
  NETWORK_LOSS: "Network loss",
  CONNECTOR_FAULT: "Connector fault",
  GROUND_FAULT: "Ground fault",
  OVERHEAT: "Overheating",
  PAYMENT_TERMINAL: "Payment terminal fault",
};
export const formatFault = (code: string): string => FAULT_NAMES[code] ?? code;

/** "1 day", "3 days". */
export const plural = (count: number, one: string, many = `${one}s`): string =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** 5 to "five", 13 to "13". */
export const numberWord = (count: number): string => WORDS[count] ?? String(count);

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** ["C1", "C2", "C3"] to "C1, C2 and C3". */
export const joinWords = (words: string[]): string =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
