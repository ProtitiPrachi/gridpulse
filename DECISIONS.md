# Decisions

Small choices made while building, newest last.

1. **Now is 20 Dec 2026, 00:00**, the end of the export's stated period. The latest timestamps run past it (two faults carry fix times on 20 Dec), so the maximum timestamp is not a safe clock.
2. **The first range is the whole export (30 days).** The heatmap needs several of each weekday to mean anything.
3. **A charger is "down" only when it has gone silent.** The export has no charger status field, and most chargers with an open fault keep selling, so an open fault alone is not proof of an outage.
4. **tsx added** to run `scripts/audit.ts`. It is the only package beyond the agreed set.
5. **One silent charger is a warning, a fully silent station is critical.** Checked against every earlier day: single chargers gave 19 false alarms in 3,956 checks, whole stations gave none.
6. **Areas are ranked by share of time unused, not by unused hours.** Hours mostly follow how many chargers an area has.
7. **Silent stations are left out of spare capacity.** They are broken, not idle.
8. **"N records set aside" counts only the excluded duplicates.** Corrected and marked records are still in the totals and are explained in the same menu.
9. **`?demo=` states are made in one place, `useDataState`,** so the pages do not know about them.
10. **The Demand map has its own colour scale.** Single stations reach 55% in use, areas together only 30%, so sharing one scale would wash out either the map or the heatmap. Each shows its own ends.
11. **Only the first spare capacity bar says "unused".** The unit is clear from there, and it keeps the first screen under 90 words.
12. **Fault markers on the station trend sit in one lane per charger,** under the line. One station has 18 faults, which would pile up on a single axis.
13. **The station page counts chargers that are "selling",** not "working": a charger with an open fault can still sell.
14. **Rings are pushed apart on the map when they would overlap,** with a thin line back to the true place.
15. **Nothing is drawn from the data until the browser takes over.** This keeps the server's page and the first browser render the same.
