# Data audit

Source: `public/data/gridpulse-data.json`, 20 Nov to 19 Dec 2026. 40 stations in 8 areas, 172 chargers, 16,562 session rows, 127 faults, 92 tickets. Run `npm run audit` to reproduce every number here. The rules are in `lib/clean.ts`.

## Found and handled

| Anomaly | Count | Example | Decision | Reason |
|---|---|---|---|---|
| Duplicate sessions | 12 | S006362 | Copy excluded | Every field is identical, so counting both would inflate revenue |
| Negative energy | 6 | S004297 | Sign corrected | The amount billed equals the positive energy times the station price |
| Blank amount | 9 | S013848 | Worked out as energy x price | Every other session matches that formula |
| Zero duration | 4 | S000221 | Kept and flagged | Billed normally, so the sale counts; it adds no charging time |
| Fixed after the export ends | 2 | F0053 | Treated as still open | The fix is dated 20 Dec, after the data stops. Both tickets say "closed", so the technician counts as assigned |
| Overlaps another session on the same charger | 3,239 | S012745 | Kept; occupied time merged | One charger cannot be used twice at once. Adding the sessions up would give 18.8% utilization this week, not 16.3% |
| Same charger, start and end, different id | 1 pair | S010270, S010274 | Both kept | Energy and amount differ, so it is not a copy. Counted among the overlaps |
| Runs past the end of the period | 20 | S016112 | Kept; occupied time cut at the end | The sale belongs to the day it started |

Only duplicates leave the totals. The first five rows produce one `Issue` per record, 33 in all.

## Worth knowing

- There is no charger status field. Status has to be worked out.
- 41 chargers have an open fault and 40 of them kept selling after it was reported (example: ST-002-C4). A fault is not proof of an outage.
- 16 open faults have no ticket (example: F0004).
- 3 chargers are silent, all at ST-018 Dhanmondi Plaza 18.

## Checked and clean

Duplicate station, charger, fault or ticket ids. Two tickets for one fault. Sessions ending before they start, or longer than 12 hours (the longest is 4). Zero energy. Energy above what the charger can deliver in the time. Zero or negative amounts. Amounts that differ from energy x price. Unknown or mismatched stations, chargers and faults. Stations without chargers. Chargers without sessions. Mixed date formats or time zones. Sessions or faults starting outside the period. Area name variants. Coordinates missing, swapped or outside Dhaka. Faults fixed, or tickets created, before the fault was reported. Fixed faults with an open ticket.

## Station status

Now is 20 Dec 2026, 00:00, the end of the stated period.

| Status | Rule | Stations |
|---|---|---|
| Critical | Every charger is silent, or a critical fault has no technician | 5 |
| Warning | A critical fault is assigned, a high-severity fault is open, or some chargers are silent | 13 |
| Healthy | None of these. Medium and low faults may be open | 22 |

**Silent** means no session has started for more than 24 hours and for more than 1.5 times the charger's longest earlier gap.

- 24 hours alone is too eager: 73 chargers would have been called silent at some point and then started selling again.
- With both conditions, no whole station was flagged and later resumed on any earlier day (tested in `tests/status.test.ts`).
- Single chargers are less certain: 19 of 3,956 daily checks were false alarms. That is why one silent charger is a warning and only a fully silent station is critical.
- Nothing is called silent in the first 7 days, when there is too little history to compare with.

At ST-018 the last session began on 16 Dec at 23:19 and ended at 00:38; the network fault was reported at 02:14.
