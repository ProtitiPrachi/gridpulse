# GridPulse design

## 1. The idea

A morning briefing on a living map: one sentence says what to do, a real map of Dhaka shows where, and a short list says why.
Every station is drawn as its own chargers, a ring with one segment each, so a broken charger is a visible break and not a coloured dot.
Colour is spent on two things only: red and amber mean a station problem, cobalt means demand (and things you can press).

**Only GridPulse:** remove the name and it is still recognisable, because the main mark is a count of real chargers, the hero is Dhaka with its rivers, and the first words are an instruction instead of a set of totals.

## 2. First screen, 1440 x 900

Page padding 24, content 1392, three equal columns of 464. The map takes two, the list one, and each chart one, so the list sits exactly above "Where" and the edges line up all the way down.

| y | Height | Region |
|---|---|---|
| 0 | 56 | Header, `bg-surface`, bottom `border-line` |
| 56 | 72 | Headline, on the ground, no panel, vertically centred |
| 128 | 464 | Hero panel: map 928 wide, then the list 464 wide |
| 592 | 16 | Gap |
| 608 | 276 (at least) | Charts panel: three columns of 464 |
| 888 | 12 | Bottom padding |

**Two panels, not five cards.**
- Hero: `rounded-panel border border-line bg-surface shadow-panel overflow-hidden`. The map runs to the panel's edges. One vertical line separates the list.
- Charts: same radius and border, **no shadow**, `divide-x divide-line`. It is quieter than the hero on purpose.
- List padding: 24 sides, 20 top, 12 bottom. Chart padding: 24 sides, 20 top, 16 bottom.
- `shadow-lg` is only for things that float: menus, the map switch, the station card.

**Reflow**

| Width | Layout |
|---|---|
| 1280 | The same, columns of about 410. Heights do not change. |
| 1024 | Hero `grid-cols-[1fr_376px]`. Charts stay in three columns, chart padding 16. |
| below 1024 | One column: headline, map (440 high), list, then Week, When, Where, each full width with `divide-y`. |

At 768 the headline wraps to two lines and its row grows. Header controls are 44 high. No region ever scrolls sideways.

## 3. The charger ring

One SVG component: `<ChargerRing states={ChargerState[]} size={number} />`. It draws; it knows nothing about stations.

**Geometry.** `n` segments (3 to 6), each `360 / n` degrees, first one starting at 12 o'clock, clockwise, C1 first. Each is a filled annular sector with a straight gap between neighbours. A white disc, 2 larger than the ring, sits behind it so it reads on water and roads.

| Use | Size | Gap | Notes |
|---|---|---|---|
| Map, healthy | 16 | 2 | Button target is still 24 |
| Map, warning | 22 | 2.5 | |
| Map, critical | 36 | 2.5 | Halo behind |
| List and card | 40 | 2.5 | |
| Station page | 224 | 6 | Centre text; pointing at a segment marks its row |

**Four states.** Each differs in thickness and form, so the ring works in greyscale. Radii are shares of the outer radius.

| State | Band | Form | Classes |
|---|---|---|---|
| ok | 0.78 to 1 | Thin arc | `fill-healthy` |
| warning | 0.60 to 1 | Medium block **with an outline** | `fill-warning-fill stroke-warning`, stroke 1 |
| critical | 0.56 to 1 | Solid red block **with a white dot** punched in its middle, radius 4.5% of size | `fill-critical` |
| down | 0.50 to 1 | Solid red block, **no dot** | `fill-critical` |

If every charger is down, the centre also gets a red cross (arms 11% of size, stroke 7%, round caps). Read it as: a dot is a fault on a charger that still sells, no dot is a charger that has gone silent, a cross is a station with nothing working. Do not run the red to the centre: with three chargers that draws a radiation sign.

**Centre.** Empty on the map and in the list. On the station page: the number working in `text-4xl`, then "of 3 selling" in `text-sm text-muted`. No cross there.

**States of the button.** Hover or focus: partner grows (`scale-125` on the map, `scale-110` in the list) and every other ring gets `data-dimmed="true"`. Critical rings dim to 0.35 like the rest and come back at once. Selected on the map: 2px `ring-ink`, offset 2. Focus: the global cobalt outline with `rounded-full`.

**Name for screen readers:** "Dhanmondi Plaza 18, critical. All 3 chargers stopped selling." The SVG is `aria-hidden`.

## 4. Map

**Style.** OpenFreeMap positron, repainted from the `--color-map-*` tokens when the style loads: background to land, `park` and `landcover_wood` to park, `water` and `waterway` to water, road casings to `line`. Hide railways, boundaries and every symbol layer except `label_town`, `label_city` and the water names; set those to `muted` at 0.75 opacity, 12px. The rivers are what make it Dhaka, so keep them clearly blue.

**Fit.** Station bounds, padding 44. The network is tall and narrow (about 200 x 360 px here), which leaves open city on both sides. The switch, card and legend live there, never on top of rings.

**Overlap.** Many rings collide at this zoom, some only 3px apart. After every `move`, project the stations, then run up to 80 passes pushing any pair apart until their centres are `max(24, r1 + r2 + 6)` apart. Weight the push: critical 4, warning 2, healthy 1, so urgent stations stay nearly in place. When a ring has moved more than 8, draw a 1px `muted` line from it to a 1.5 radius dot at the true position. Tested on the real data: no overlaps. This is a pure function in `lib` with a test. Zooming in shrinks every shift to zero.

**Labels.**
- Eight area names, `text-sm font-medium text-ink` with a white text shadow. Areas west of the network's centre label on the left, the rest on the right, 8 outside the outermost ring in that row, at least 18 apart vertically.
- One station name, the top one in the ranking, in the same style but `font-semibold`. If its area label would touch it, the station name wins and the area label moves down.
- Any other station's name appears in a small tooltip on hover or focus.

**Controls.** Switch top left (16 in), two radio buttons, selected one `bg-ink text-surface`. Attribution bottom left, always open. Zoom by pinch, buttons (bottom right, 32, 44 on touch) or Ctrl and wheel, so the page still scrolls.

**Station card.** Bottom right, 288 wide, 16 in, `rounded-lg bg-surface p-4 shadow-lg card-rise`. Name (`text-sm font-semibold`), `health.reason` (`text-sm text-muted`), full-width "Open station" button (36 high, 44 on touch, `bg-demand-5 text-surface`), close button top right. In Demand mode the reason is replaced by "412 sessions, 23% of charger time in use". Escape closes it and returns focus to the ring. Below 1024 it spans the map's width.

**Demand mode.** Circles instead of rings. **Area** = sessions: `r = max(4, 20 * sqrt(sessions / max))`. **Fill** = utilization, the same six steps as the heatmap. Every circle has a 1px `stroke-demand-4` and a 2px white plate, so the palest is still visible on land. The overlap rule and leader lines are the same as for rings; there are no halos.

Legend, only in this mode, under the switch, same surface as the switch: one outline circle at true size, labelled "Largest: N sessions", the six-step ramp labelled "0%" and "30% in use", then the hours in force ("All hours", or "Sunday, 18:00 to 20:00" with a "Clear" button).

**Paint and classes.** Tailwind only builds class names it can read in the source, so map steps to classes with a literal array (`["fill-demand-0", ...]`), never a template string.

## 5. Needs attention

Heading row 24, then five rows of 70, then the expander, inside 464.

Row, one link to the station page: `grid grid-cols-[40px_1fr_auto] gap-4 items-center`, `border-t` between rows only.
1. Ring, 40.
2. Name `text-sm font-semibold`, below it `shortReason` in `text-sm text-muted`. One line each, never truncated: the reason may wrap at 1024.
3. The usual sales of the affected chargers, `text-ink`, then the age, `text-muted`, both `text-sm` and right aligned: "৳14.1k/day", "for 3 days".

Hover or focus: `bg-ground rounded-lg`, bleeding 12 past the text on each side; its ring on the map grows. The list shows today's stations only. If there are more than five critical ones, all of them show and the list scrolls inside its column: a problem is never cut off to look tidy.

**Expander.** A 44 high button: a 22 amber ring, "13 less urgent", chevron. Open: the list column scrolls, the heading stays, warning rows appear in the same form with 32 rings and 56 rows. The hero never changes height.

## 6. The three charts

Shared: title `text-lg font-semibold` that states the finding, then at most one 12px line with the measure and key. Axis text 12 `muted`. No grid lines. Tooltip on hover, focus and tap: `bg-ink text-surface rounded-md text-xs`, value first.

**Week.** Title, then revenue in `text-4xl font-semibold`, the only big number on the page. Set the taka sign in `text-2xl font-normal`: Plex has no such glyph and the fallback looks wrong at 40. Below, a 112 high chart, two lines on Sunday to Saturday positions: this week `stroke-ink` 2.5 solid, last week `stroke-muted` 1.5 dashed, each named at its right end (keep the names 16 apart). Y runs from the data's low to high rounded outwards to a round step, with both ends labelled on the left, because from zero the two lines are one flat stroke. Tooltip: both days, revenue, sessions, energy. No red for a fall.

**When.** 7 rows by 12 columns, `gap-0.5`, cells 20 high, `rounded-sm`. Weekdays left, 00:00, 06:00, 12:00, 18:00 below. Six equal steps from 0 to the largest cell rounded up to the next 5%; the ramp beside the measure shows both ends. Cells are buttons in one roving tab stop, arrow keys move. Pressing a cell sets the hours for Demand mode and switches the map to it; pressing it again clears. Selected: 2px `ink` outline, offset 1. A weekday missing from the range (`days: 0`) is an empty cell with a `line` border. Touch: cells 44 high.

**Where.** All areas from `areaCapacity`, least used first; with one area selected, its stations. One 20 high row each, a link: name left, a 10 dot in `demand-4` on a hairline, share of charger time unused, bold, and unused charger hours a day, muted (left out from 1024 to 1279, where the panel is narrow). Dots, not bars, because the shares are close: the scale runs between two round values from the data (80% to 90% by default), both printed. Every station counts; with a filter on, a line under the chart names one that has stopped selling.

## 7. Header

Left to right: mark and name (link home; the mark alone below 1024), 24 gap, Area select, Date range, then right aligned "12 records set aside" and "As of 20 Dec, 00:00", `text-sm text-muted`. The records link opens a popover listing every kind of odd record, its count and what was done. **N counts only records left out of the totals**; corrected and marked ones are inside the popover, since they are still counted. When any filter is on, "Clear filters" appears after the date control.

The date range does not touch health or the week. That is said by the words "now", "this week" and "last week", and by the dates in the caption of the two charts it does change (only when the range is not the default).

## 8. Station page

**1440.**
| Region | Content |
|---|---|
| 48 | "Back to overview" left; "Previous" and "Next" with station names right |
| 88 | Name `text-2xl`, area in `muted` beside it; below, status shape and word, then `health.reason` in `text-lg` |
| Hero panel | One column: the 224 ring. Two columns: charger rows |
| Panel, 320 | Two columns: 30-day trend. One column: timeline, scrolls inside |
| Panel | Sessions table, 10 rows, then "Show more" |

- **Charger row**, 48 to 56 high so six fit: a 24 ring showing only that segment, "C1", type, state in words, last session at the right. Hovering a row or a segment marks the other.
- **Trend.** Daily sessions, `ink` 2 line, zero based. A light tint fills the area under it. Below the axis, one lane per charger: a red or amber marker where a fault was reported, with a band until it was fixed. Low and medium faults use `healthy`. Tooltip names the fault.
- **Timeline.** Open faults first, worst first; then fixed ones, newest first. One entry per fault: name and charger, then up to three dated steps: Reported, Assigned to Nusrat, Fixed. A missing step says so: "Not assigned", "Still open".
- **Table.** Start, Charger, Minutes, Energy, Revenue, Payment. Sortable headers are buttons with `aria-sort`. Odd records keep their row, with a `bg-demand-0` tag naming the issue. Numbers right aligned.

**768.** One column: title, ring centred at 224, charger rows (56), trend, timeline (full height), table. Hide Payment. Previous and Next become 44 icon buttons with names in `aria-label`.

## 9. States

| State | Design |
|---|---|
| Loading | Real panels, borders and headings' positions, `bg-ground` blocks where content goes: a 480 x 28 headline, a plain map area, five rows of circle and two bars, three charts. Still, no shimmer. `role="status"`. |
| Error | One surface panel in place of the hero: title, reason, "Try again". Header keeps the mark only. |
| Empty | Hero stays. In each empty chart: one sentence and "Clear filters". Nothing collapses. |
| No problems | Headline and list say so. The list shows a complete 40 ring, one sentence, and the expander if anything can wait. |
| Tiles failed | Map area turns `bg-map-land`, rings and area labels stay in place, one line where the attribution was. |
| Not found | Mark, title, the bad id, button to the overview. Same for a wrong address. |

## 10. Words

Sentence case, no em dashes, names as in the data. A charger with no sessions has "stopped selling"; "silent" and "down" are names in the code only. Buttons keep one name everywhere.

**Fixed**

| Place | Text |
|---|---|
| Header | GridPulse / All areas / As of {20 Dec, 00:00} / Clear filters |
| Map | Health / Demand / Open station / Close / Zoom in / Zoom out |
| Demand legend | sessions / in use / All hours / Clear |
| List | Needs attention / by urgency, then sales at risk |
| Charts | This week / Last week / Time in use / Time unused / Hours a day |
| Station | Back to overview / Previous / Next / Chargers / About 9 sessions a day, or No sessions since 16 Dec / Faults and repairs / Recent sessions / Show more |
| Status words | Critical / Warning / Healthy |
| Charger states | Stopped selling / Critical fault, unassigned, still selling / Critical fault, assigned / Fault, less urgent / Working, minor fault / Working |
| Loading | Loading station data |
| Error | **The station data did not load.** {reason} / Try again |
| Tiles failed | The street map did not load. Stations are still in their places. |
| Not found | **No station called {id}.** Station numbers run from {ST-001} to {ST-040}. / Back to overview |
| Wrong address | **This page does not exist.** / Back to overview |

**Generated**

| Where | Zero | One | Many |
|---|---|---|---|
| Headline | No station needs a technician today. | One of 40 stations needs a technician today. | Five of 40 stations need a technician today. |
| Headline, area | No station in {area} needs a technician today. | One of 5 stations in {area} needs a technician today. | Two of 5 stations in {area} need a technician today. |
| Second part | {13} can wait until later this week. Or: Every station is healthy. | Go to {name}. | Start with {name}. |
| List body | Nothing urgent. | one row | rows |
| Expander | hidden | 1 less urgent | 13 less urgent |
| Records | hidden | 1 record set aside | 12 records set aside |

- `shortReason`: "All 3 chargers stopped selling", "2 of 4 chargers stopped selling", "Connector fault, unassigned", "2 critical faults, unassigned", "Overheating, Rakib assigned".
- Week title: "Revenue up 3.4% on last week", "Revenue down 2.1% on last week", "Revenue level with last week" (under 0.5% either way), "No revenue last week" (nothing to compare).
- When title: "Busiest from 18:00 to 20:00", or "Busiest on Friday, 18:00 to 20:00" when one day leads. Empty: "No sessions from {6 Dec} to {8 Dec}."
- Where title: "{Mirpur} most unused, {Bashundhara} least".
- Charts change with the range: append ", {13 Dec} to {19 Dec}" to the 12px line when it is not the default.
- Station link in the headline: the UI finds `ranked[0].station.name` inside `detail` and links it.

**First-screen word count, default view.** Words with letters, station and area names included, map labels and axis ticks not: header 13, headline 11, map 2, list 51, Week 12, When 7, Where 17 = **113**, over the target of about 90 (DECISIONS 24). It depends on two short forms: "unassigned" and not "nobody assigned" in `shortReason`, and a headline that ends at the station name, since the reason is in the first row beside it.

## 11. Motion

The page sets `intro` on its root once per visit (session storage). Without it nothing below the line plays.

| Moment | Class | Delay (`--delay`) | Length |
|---|---|---|---|
| Headline | `rise-text` | 0 | 400 |
| Rings | `rise`, on an inner span: the map moves the outer one | 150 + 15 per ring, most urgent first | 400 |
| Halo | `halo` | 400 | 2 x 1100, then still |
| List rows | `rise-text` | 500 + 60 per row | 400 |
| Chart marks | `draw`, on the group of lines, cells or dots, not on text | 800, 900, 1000 | 500 |
| *Any time after* | | | |
| Hover partner | `partner` with `data-dimmed`; `scale-*` on the partner | 0 | 200 |
| Select a station | `map.easeTo`, 600; card `card-rise` | 320 | 280 |
| Filter change | `morph` on dots, circles and cells; Recharts `animationDuration={250}` | 0 | 250 |
| Expander | none, it opens at once | | |

Text is readable from the first frame and numbers never count up. Under reduced motion CSS stops everything; also pass `duration: 0` to MapLibre and `isAnimationActive={false}` to Recharts.

## 12. Contrast, computed

| Text | On | Ratio |
|---|---|---|
| ink | surface / ground / map land | 16.5 / 14.5 / 14.9 |
| muted | surface / ground / map land | 6.5 / 5.7 / 5.8 |
| critical | surface / ground / `critical/8` | 5.7 / 5.0 / 5.0 |
| warning | surface / ground / `warning-fill/16` | 5.4 / 4.8 / 4.8 |
| demand-5 (links) | surface / ground | 9.8 / 8.6 |
| surface | ink / demand-5 / demand-4 / critical | 16.5 / 9.8 / 5.9 / 5.7 |
| ink | demand-0 / 1 / 2 | 13.6 / 10.0 / 6.8 |

Not allowed for text: healthy (3.6), warning-fill (2.2), demand-3 with either ink or white, muted on map water (4.2). `healthy` as a shape is 3.6 on its white plate, above the 3.0 needed.

## 13. Traps

- `.maplibregl-map` sets `position: relative` and beats `absolute`. Put the map in a sized wrapper and give it `h-full w-full`, or it is 0 high.
- MapLibre sets its own font on everything inside it: add `font-sans` to the overlay.
- Rounded corners: `rounded-lg` is 8 and `rounded-panel` is 16. There is no `rounded-xl`, no default palette and no other text size.

## 14. Self-critique

1. **The bottom row was three equal charts under a map,** which any company could have. Changed: one quiet panel instead of three cards, titles that state the finding, no summary tiles, and pressing a heatmap cell repaints the city with that hour, so the row works the map.
2. **The list was a generic alert feed** with status badges. Changed: no badges. Each row starts with that station's own ring, so you see one break in four or a dead station before reading, and it is the same shape you then find on the map.

Still ordinary: the header. That is deliberate; nobody should have to learn a filter.
