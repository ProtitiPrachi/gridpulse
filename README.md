# GridPulse

A morning briefing for a fictional company running 40 EV charging stations in Dhaka. It answers three questions on one screen: what is broken and how urgently, how this week compares with last week, and where and when chargers are busy or idle.

Live: https://gridpulse-dhaka.vercel.app

The design reasoning is in [NOTES.md](NOTES.md).

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests for cleaning, status, week windows and utilization |
| `npm run e2e` | Browser tests: filters across pages, accessibility. Uses your installed Chrome |
| `npm run audit` | Prints every data check and its count |
| `npm run typecheck`, `npm run lint`, `npm run build` | The usual checks |

## See every state

Add these to any page address:

- `?demo=loading`
- `?demo=empty`
- `?demo=error`

An unknown station, such as `/stations/ST-999`, shows the not-found page.

## Where things are

| Folder | Contents |
|---|---|
| `app/` | The two pages, colours and type (`globals.css`) |
| `components/` | What you see: `map`, `overview`, `charts`, `station`, `states`, `ui` |
| `lib/` | Every calculation: cleaning, station status, metrics, filters, wording |
| `scripts/`, `tests/` | Data audit and tests |
| `public/data/` | The export, untouched. It is cleaned in the browser after loading |

More detail: [DESIGN.md](DESIGN.md) for the visual rules, [DATA_AUDIT.md](DATA_AUDIT.md) for the data problems, [DECISIONS.md](DECISIONS.md) for the smaller choices.

Map data from OpenStreetMap contributors, tiles from OpenFreeMap.
