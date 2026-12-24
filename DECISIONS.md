# Decisions

Small choices made while building, newest last.

1. **Now is 20 Dec 2026, 00:00**, the end of the export's stated period. The latest timestamps run past it (two faults carry fix times on 20 Dec), so the maximum timestamp is not a safe clock.
2. **The first range is the whole export (30 days).** The heatmap needs several of each weekday to mean anything.
3. **A charger is "down" only when it has gone silent.** The export has no charger status field, and most chargers with an open fault keep selling, so an open fault alone is not proof of an outage.
4. **Packages.** Added tsx, to run `scripts/audit.ts`, and Noto Sans Bengali, because IBM Plex Sans has no ৳. Removed motion, date-fns and @date-fns/tz: CSS and a few lines in `lib/time.ts` did the job.
5. **One silent charger is a warning, a fully silent station is critical.** Checked against every earlier day: single chargers gave 19 false alarms in 3,956 checks, whole stations gave none.
6. **Areas are ranked by share of time unused, not by unused hours.** Hours mostly follow how many chargers an area has.
7. **Every station counts in unused capacity,** also one that has stopped selling. Leaving Dhanmondi Plaza 18 out dropped its busy weeks too, and made Dhanmondi look less used than it was (86.1% unused, not 84.2%). With a filter on, a line under the chart names a stopped station.
8. **"N records set aside" counts only the excluded duplicates.** Corrected and marked records are still in the totals and are explained in the same menu.
9. **`?demo=` states are made in one place, `useDataState`,** so the pages do not know about them.
10. **The Demand map has its own colour scale.** From 18:00 to 20:00 the busiest station is 50% in use and the whole network about 30%, so sharing one scale would wash out either the map or the heatmap. Each shows its own ends.
11. **The Where title names both ends,** least used and most used, because "most spare capacity" was only true as a share: Gulshan has more unused hours than Mirpur.
12. **Fault markers on the station trend sit in one lane per charger,** under the line. One station has 18 faults, which would pile up on a single axis.
13. **The station page counts chargers that are "selling",** not "working": a charger with an open fault can still sell.
14. **Rings are pushed apart on the map when they would overlap,** with a thin line back to the true place.
15. **Nothing is drawn from the data until the browser takes over.** This keeps the server's page and the first browser render the same.
16. **On screen it says "stopped selling", not "silent",** which readers took to mean muted. "Silent" stays as the name in the code.
17. **Open faults come first on the station page,** worst first. The fault named in the headline used to be seventh in the list.
18. **Only the station trend has a tint under its line.** It starts at zero. The week chart does not, so a filled area there would exaggerate the difference.
19. **Station health is worked out once per dataset** and kept, because many parts of the page ask for it.
20. **The key to the rings is behind a button on the map.** The list beside the map already says each problem in words, and an open key would add a dozen words to the first screen.
21. **The list says "by urgency, then sales at risk" and shows the amounts.** Without it the ages (3 days, 10 days, 16 hours) looked like a random order. A station where everything stopped always comes first.
22. **Dots replaced the bars in Where.** The areas run from 82.8% to 87.5% unused, so bars from zero all looked the same. A dot shows position, not length, so its scale can start at 80% without misleading, and both ends are printed. All eight areas now fit, so the "All areas" popup is gone; each row links to its stations.
23. **Back undoes a filter or a time slot.** Before, it left the page. Opening a station on the map still replaces the address, or Back would step through every ring pressed.
24. **The first screen has about 113 words, over the target of 90.** The extra ones are all eight area names in the capacity chart, the sales behind the order of the list, "for" before each age, and the dates of the week. Each answered a question a reviewer had to ask.
25. **The capacity chart shows hours as well as the share.** Mirpur has the highest share unused (87.5%) but the fewest unused hours (357 a day); Gulshan has the most (529). The share says which area is quietest, the hours how much there is to fill.
26. **The ring key stays behind its button.** The list beside the map already says in words what each red ring means.
27. **The date filter now changes revenue too.** It used to leave the chart on the last two weeks, so changing dates looked broken. Chosen days are compared with as many days before them; when the data does not reach back that far, the title gives the daily average instead. With no dates chosen it is still this week against last week.
28. **From and To apply at once.** There was a "Show these days" button that was easy to miss. Moving one date past the other brings the other along.
29. **Bars replaced the weekday by hour grid.** 84 cells were hard to read, and the peak is at the same hour every day. Twelve bars show the shape of the day from zero, and the weekday buttons keep the second question one press away. The title is always the tallest bar.
30. **Each chart has its own card, and the urgent list has a red heading.** One shared panel felt crowded. The page is now about 70px taller than a 1440 by 900 screen, in exchange for the space.
31. **An area has an "All areas" button beside the headline.** "Clear filters" also reset the dates, so there was no plain way back.
32. **On the station page the ring names its chargers.** The one pointed at steps outwards and is named in the middle, and its row turns blue. The old grey row was hard to see.
