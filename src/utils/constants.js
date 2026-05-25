export const HORSE_NAMES = [
  'Midnight Storm', 'Iron Fist', 'Golden Arrow', 'Dark Thunder',
  'Silver Bullet', 'Red Phantom', 'Blue Lightning', 'Wild Spirit',
  'Shadow Runner', 'Storm Chaser', 'Desert Wind', 'Black Pearl',
  'Lucky Strike', 'Fire Dancer', 'Cool Breeze', 'Thunder Road',
  'Night Rider', 'Speed Demon', 'Royal Flush', 'Ace of Spades'
]

export const HORSE_COLORS = [
  '#E6194B', '#3CB44B', '#FFE119', '#4363D8', '#F58231',
  '#911EB4', '#42D4F4', '#F032E6', '#BFEF45', '#FABEBE',
  '#469990', '#E6BEFF', '#9A6324', '#FFFAC8', '#800000',
  '#AAFFC3', '#808000', '#FFD8B1', '#000075', '#A9A9A9'
]

export const JOCKEYS = [
  'F. Dettori', 'R. Moore', 'W. Buick', 'J. Spencer',
  'F. Archer', 'T. Murphy', 'L. Piggott', 'W. Carson',
  'P. Eddery', 'S. Cauthen', 'K. Fallon', 'M. Roberts',
  'A. Atzeni', 'D. Tudhope', 'H. Doyle', 'J. Fanning',
  'O. Murphy', 'P. Hanagan', 'R. Hills', 'J. Reid'
]

export const DISTANCES = [1200, 1400, 1600, 1800, 2000, 2200]

export const RACE_NAMES = [
  'Sprint Stakes', 'Sprint Classic', 'Mile Challenge',
  'Distance Cup', 'Stamina Trophy', 'Grand Distance'
]

export const BET_TYPES = {
  WIN:      { label: 'Win',      desc: '1st only' },
  PLACE:    { label: 'Place',    desc: 'Top 3, ×0.33 odds' },
  EACH_WAY: { label: 'Each Way', desc: 'Win + Place (×2 stake)' },
}

export const FATIGUE_PER_RACE = 8

export function computeOdds(effectiveCondition) {
  const c = Math.max(30, Math.min(100, effectiveCondition))
  const base = 2 + (100 - c) * 0.18
  const noise = (Math.random() - 0.5) * 2.5
  return Math.max(1.5, Math.round((base + noise) * 10) / 10)
}

export function conditionLabel(c) {
  if (c >= 85) return { text: 'Excellent', cls: 'tag-green' }
  if (c >= 65) return { text: 'Good', cls: 'tag-amber' }
  if (c >= 40) return { text: 'Average', cls: 'tag-dim' }
  return { text: 'Poor', cls: 'tag-red' }
}
