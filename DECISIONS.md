# Decisions

Small choices made while building, newest last.

1. **Now is 20 Dec 2026, 00:00**, the end of the export's stated period. The latest timestamps run past it (two faults carry fix times on 20 Dec), so the maximum timestamp is not a safe clock.
2. **The first range is the whole export (30 days).** The heatmap needs several of each weekday to mean anything.
3. **A charger is "down" only when it has gone silent.** The export has no charger status field, and most chargers with an open fault keep selling, so an open fault alone is not proof of an outage.
4. **tsx added** to run `scripts/audit.ts`. It is the only package beyond the agreed set.
