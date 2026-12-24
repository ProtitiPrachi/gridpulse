import { z } from "zod";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timestamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);

/** Shape of the raw export. It checks structure only: wrong values are clean.ts's job, so they can be explained. */
export const exportSchema = z.object({
  meta: z.object({ period: z.string().regex(/^\d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}$/) }),
  stations: z.array(z.object({
    station_id: z.string(),
    name: z.string(),
    area: z.string(),
    lat: z.number(),
    lng: z.number(),
    opened_on: day,
    price_per_kwh_bdt: z.number().positive(),
  })).min(1),
  chargers: z.array(z.object({
    charger_id: z.string(),
    station_id: z.string(),
    type: z.string().regex(/\d+kW$/),
  })).min(1),
  sessions: z.array(z.object({
    session_id: z.string(),
    charger_id: z.string(),
    station_id: z.string(),
    start: timestamp,
    end: timestamp,
    energy_kwh: z.number(),
    revenue_bdt: z.number().nullable(),
    payment: z.string(),
  })),
  faults: z.array(z.object({
    fault_id: z.string(),
    charger_id: z.string(),
    station_id: z.string(),
    code: z.string(),
    severity: z.enum(["critical", "high", "medium", "low"]),
    reported_at: timestamp,
    resolved_at: timestamp.nullable(),
  })),
  tickets: z.array(z.object({
    ticket_id: z.string(),
    fault_id: z.string(),
    technician: z.string(),
    status: z.enum(["open", "in_progress", "closed"]),
    created_at: timestamp,
  })),
});

export type RawExport = z.infer<typeof exportSchema>;
export type RawSession = RawExport["sessions"][number];
export type RawFault = RawExport["faults"][number];

export function parseExport(json: unknown): RawExport {
  const result = exportSchema.safeParse(json);
  if (result.success) return result.data;
  const { path, message } = result.error.issues[0];
  throw new Error(`The data file is not in the expected shape at "${path.join(".") || "the top level"}": ${message}`);
}
