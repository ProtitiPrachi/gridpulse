# Notes

## How the layout answers the three questions

**Is the network healthy, and who needs help first?** The page opens with a sentence, not a set of totals: "Five stations need a technician today. Start with Dhanmondi Plaza 18." The map shows where they are and the list beside it says why. Each station is drawn as a ring with one segment per charger, so a broken charger is a visible break. The same ring appears on the map, in the list and on the station page. Stations that can wait are one line until you open it.

**How is this week against last week?** Revenue is the only large number on the page (৳4.88M, up 3.4%). Two lines show which days made the difference.

**Where and when is demand highest, and what is unused?** A weekday by hour grid shows the evening peak. Pressing a cell shows that hour on the map. Bars list the areas with the most unused charger time.

## Two decisions

**A map with a short list, not a row of number cards.** Cards give every number the same weight, and the manager's first question is "where do I send someone?". I also set aside a table-first page, which hides geography, and a dark control room, which is tiring for a morning read.

**A charger is "silent" when it stops selling, not when it has a fault.** The export has no charger status, and 40 of the 41 chargers with an open fault kept selling after it was reported. Calling them all offline would send people to the wrong places. A station is critical when every charger is silent or a critical fault has no technician. The simpler rule, 24 hours without a sale, would have wrongly flagged 73 chargers that later started selling again.

## Data problems found

| Problem | Count | What I did |
|---|---|---|
| Exact duplicate sessions | 12 | Left out |
| Negative energy | 6 | Sign corrected: the bill matches the positive value |
| Missing revenue | 9 | Worked out as energy × price, which every other session follows |
| Zero duration | 4 | Kept as sales, adds no charging time |
| Fault fixed after the export ends | 2 | Treated as still open |
| Sessions overlapping on one charger | 3,239 | Kept, but shared time counts once, so utilization is 16.3%, not 18.8% |

"Now" is the end of the export, 20 December 00:00. Health is always now and the week is always the last 14 days; the date filter changes demand, faults history and sessions.

## How I used AI

DRAFT: to be completed at the end, then rewritten by the candidate.
