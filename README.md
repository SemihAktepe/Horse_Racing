# Horse Racing — Insider Case Study

A browser-based horse racing simulation built with Vue 3, Pinia, and Vite.

## Brief

The task asked for:

- 20 horses, each with a unique colour and a condition score between 1–100
- A **Generate** button that creates a 6-race schedule
- 10 horses randomly drawn per race
- Distances: 1200m → 1400m → 1600m → 1800m → 2000m → 2200m
- Races running one by one with visible horse movement
- Results written in order as each race finishes
- State management via Vuex or Pinia
- Component-based architecture

## What I built on top of that

The core requirements are all there. Beyond that I added a few things that felt natural to include:

**Fatigue system** — horses entered in multiple races don't run at full condition the second time around. Each additional race start costs 8 condition points. This shows up transparently in the runners table and in the odds.

**Betting slip (Win / Place / Each Way)** — you can put a stake on any of the 6 races before they start. Bets on future races stay open even while earlier races are running. Each race settles independently as it finishes. Starting balance is £1,000.

**Live bet tracker** — a banner above the track shows your active wager for the current race, your estimated position while it's running, and the result the moment it's decided.

**Championship standings** — points are awarded after each race (25–18–15–12–10–8–6–4–2–1). A running leaderboard updates throughout the card.

**Race upsets** — each horse gets a random stamina modifier and a ~25% chance of a late burst, so the favourite doesn't always win.

**Classic club aesthetic** — ivory/forest-green theme, Playfair Display headings. Went for something that felt like an actual racing programme rather than a generic dashboard.

## Stack

| Thing | Choice |
|---|---|
| Framework | Vue 3 (Composition API) |
| State | Pinia |
| Build | Vite 5 |
| Fonts | Playfair Display, Inter (Google Fonts) |
| No UI library | Plain CSS with custom properties |

## Running it

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173` by default.

## Project structure

```
src/
├── stores/
│   └── raceStore.js      main game state & race engine
├── utils/
│   └── constants.js      horse names, colours, distances, odds formula
├── views/
│   ├── HomePage.vue      landing / generate
│   ├── HorsesPage.vue    runners table (Official Registry)
│   ├── BettingPage.vue   wagering slip
│   └── RacingPage.vue    live track + results + standings
├── App.vue               shell + navigation
├── main.js               entry
└── style.css             global tokens + utility classes
```

## How to play

1. Click **Enter the Club** → generates 20 horses and a 6-race card
2. Review the runners — note which horses have fatigue penalties from multiple entries
3. Go to **Betting Slip** → pick a horse per race, choose Win / Place / Each Way, set your stake
4. Hit **Proceed to Track** → races run automatically, bets settle after each one
5. Watch the championship table fill in as the card progresses
