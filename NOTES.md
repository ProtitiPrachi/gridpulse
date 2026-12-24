# Notes

## How the layout answers the three questions

**Is the network healthy, and who needs help first?** The page opens with a sentence, not a set of totals: "Five of 40 stations need a technician today. Start with Dhanmondi Plaza 18." The map shows where, and the list beside it says why. Each station is a ring with one segment per charger, so a charger with a serious problem stands out; a cross means the whole station has stopped selling. The list ranks by urgency, then by sales at risk each day.

**How is this week against last week?** Revenue is the only large number (৳4.88M, up 3.4%). Two lines show that Thursday and Friday made most of the difference. The axis starts at ৳600k, not zero, and both ends are labelled.

**Where and when is demand highest, and what is unused?** Bars for an average day show the peak, 18:00 to 20:00, and it is the same on every weekday. Pressing a bar shows those hours on the map. Dots compare all eight areas by share of charger time unused, because total hours mostly follow how many chargers an area has. Bars from zero looked identical; dots show position, so the labelled scale can start at 80%.

## Two decisions

**A map with a short list, not a row of number cards.** Cards give every number the same weight, and the manager's first question is "where do I send someone?". The cost: crowded rings are nudged off their true place. I also set aside a table (hides geography) and a dark theme (tiring).

**A charger counts as down when it stops selling, not when it has a fault.** The export has no charger status, and 40 of the 41 chargers with an open fault kept selling after it was reported. "Stopped selling" means no session for 24 hours and for 1.5 times the charger's longest earlier gap. 24 hours alone would have wrongly flagged 73 chargers that later sold again.

## Data problems found

| Problem | Count | What I did |
|---|---|---|
| Exact duplicate sessions | 12 | Left out |
| Negative energy | 6 | Sign corrected: the bill matches the positive value |
| Missing revenue | 9 | Worked out as energy × price, which every other session follows |
| Zero duration | 4 | Kept as sales, adds no charging time |
| Fault fixed after the export ends | 2 | Treated as still open |
| Sessions overlapping on one charger | 3,239 | Kept, but shared time counts once: utilization this week is 16.3%, not 18.8% |

"Now" is the end of the export, 20 December 00:00. Health is always now. The date filter changes everything else: revenue then compares the chosen days with as many days before them.

## How I used AI

I used three AI tools: Gemini, Muse and Claude Code. After rejecting the first designs from Claude Code, I gave it a written brief with the users, layout, colours and rules. Claude Code wrote the code, tests, data audit and first draft of these notes, with separate agents building and reviewing. The reviews found real mistakes, such as filters lost between pages and a misleading chart title, which were fixed. A unit test recalculates this week's revenue straight from the raw file.
