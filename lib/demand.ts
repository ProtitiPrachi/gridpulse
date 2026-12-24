import { BLOCK_MS, BLOCKS_PER_DAY } from "./definitions";
import { DAY, weekdayOf } from "./time";
import type { Charger, Dataset, Interval, Station } from "./types";
import { chargersOf, sessionsIn } from "./usage";

export interface HeatCell {
  /** 0 is Sunday. */
  weekday: number;
  /** 0 to 11, two hours each. */
  block: number;
  /** Mean share of charger time in use, 0 to 1. */
  utilization: number;
  /** How many of this weekday the range holds. With 0, utilization is 0 and means "no data". */
  days: number;
}

/** weekday null means every day of the week. */
export interface Slot {
  weekday: number | null;
  block: number;
}

export interface Demand {
  sessions: number;
  utilization: number;
}

/** Occupied ms by weekday and block. A session that crosses a boundary is split between the blocks. */
function busyGrid(chargers: Charger[], range: Interval): number[][] {
  const grid = Array.from({ length: 7 }, () => new Array<number>(BLOCKS_PER_DAY).fill(0));
  for (const charger of chargers) {
    for (const busy of charger.busy) {
      const end = Math.min(busy.end, range.end);
      let t = Math.max(busy.start, range.start);
      while (t < end) {
        const boundary = Math.min(end, (Math.floor(t / BLOCK_MS) + 1) * BLOCK_MS);
        grid[weekdayOf(t)][blockOf(t)] += boundary - t;
        t = boundary;
      }
    }
  }
  return grid;
}

const blockOf = (ms: number): number => Math.floor(ms / BLOCK_MS) % BLOCKS_PER_DAY;

/** How many of each weekday the range holds, Sunday first. */
function weekdayCounts(range: Interval): number[] {
  const counts = new Array<number>(7).fill(0);
  for (let day = range.start; day < range.end; day += DAY) counts[weekdayOf(day)] += 1;
  return counts;
}

const share = (busy: number, chargers: number, days: number): number =>
  chargers * days === 0 ? 0 : busy / (chargers * days * BLOCK_MS);

export function heatmap(stations: Station[], range: Interval): HeatCell[] {
  const chargers = chargersOf(stations);
  const counts = weekdayCounts(range);
  return busyGrid(chargers, range).flatMap((row, weekday) => row.map((busy, block): HeatCell => ({
    weekday, block, days: counts[weekday], utilization: share(busy, chargers.length, counts[weekday]),
  })));
}

export interface HourDemand {
  block: number;
  utilization: number;
}

/** The 12 blocks of one weekday or, with null, of an average day in the range. */
export function dayShape(cells: HeatCell[], weekday: number | null): HourDemand[] {
  return Array.from({ length: BLOCKS_PER_DAY }, (_, block) => {
    const same = cells.filter((c) => c.block === block && (weekday === null || c.weekday === weekday));
    const days = same.reduce((sum, c) => sum + c.days, 0);
    const weighted = same.reduce((sum, c) => sum + c.utilization * c.days, 0);
    return { block, utilization: days === 0 ? 0 : weighted / days };
  });
}

/** The busiest block of a day, or null when nothing was sold. */
export function peak(hours: HourDemand[]): number | null {
  const top = hours.reduce((a, b) => (b.utilization > a.utilization ? b : a));
  return top.utilization === 0 ? null : top.block;
}

/** Demand per station, for one slot of the week or, with null, for the whole range. */
export function stationDemand(
  ds: Dataset, stations: Station[], range: Interval, slot: Slot | null,
): Map<string, Demand> {
  const inSlot = (weekday: number, block: number) =>
    slot === null || (block === slot.block && (slot.weekday === null || weekday === slot.weekday));

  const result = new Map(stations.map((station): [string, Demand] => {
    const cells = heatmap([station], range).filter((c) => inSlot(c.weekday, c.block));
    const days = cells.reduce((sum, c) => sum + c.days, 0);
    const weighted = cells.reduce((sum, c) => sum + c.utilization * c.days, 0);
    return [station.id, { sessions: 0, utilization: days === 0 ? 0 : weighted / days }];
  }));
  for (const s of sessionsIn(ds, result.keys(), range)) {
    const demand = result.get(s.stationId);
    if (!demand || !inSlot(weekdayOf(s.start), blockOf(s.start))) continue;
    demand.sessions += 1;
  }
  return result;
}
