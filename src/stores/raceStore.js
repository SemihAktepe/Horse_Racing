import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  HORSE_NAMES, HORSE_COLORS, JOCKEYS,
  DISTANCES, RACE_NAMES, computeOdds, FATIGUE_PER_RACE
} from '../utils/constants'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

export const useRaceStore = defineStore('race', () => {
  const page     = ref('home')
  const horses   = ref([])
  const schedule = ref([])
  const results  = ref([])
  const standings = ref({})

  const currentRound = ref(-1)
  const racing    = ref(false)
  const paused    = ref(false)
  const allDone   = ref(false)
  const generated = ref(false)
  const raceHorses  = ref([])
  const commentary  = ref([])
  const liveTimer   = ref(0)

  const purse  = ref(1000)
  const coupon = ref({})
  const betLog = ref([])

  let animId = null
  let timerId = null

  const currentRoundData = computed(() =>
    currentRound.value >= 0 ? schedule.value[currentRound.value] : null
  )

  const championship = computed(() =>
    horses.value
      .map(h => ({
        ...h,
        points: standings.value[h.id] || 0,
        wins: results.value.filter(r => r.ranking[0]?.id === h.id).length,
        starts: results.value.filter(r => r.ranking.some(x => x.id === h.id)).length
      }))
      .sort((a, b) => b.points - a.points || b.wins - a.wins)
  )

  const couponStake = computed(() =>
    Object.values(coupon.value).reduce((s, b) => s + (b.stake || 0), 0)
  )

  const couponEntries = computed(() =>
    Object.entries(coupon.value).map(([ri, b]) => ({ raceIndex: Number(ri), ...b }))
  )

  const horseRaceCount = computed(() => {
    const cnt = {}
    schedule.value.forEach(r =>
      r.horses.forEach(h => { cnt[h.id] = (cnt[h.id] || 0) + 1 })
    )
    return cnt
  })

  function generate() {
    cancelAnimationFrame(animId)
    clearInterval(timerId)

    results.value = []
    standings.value = {}
    currentRound.value = -1
    raceHorses.value = []
    allDone.value = false
    paused.value = false
    coupon.value = {}
    betLog.value = []
    liveTimer.value = 0
    commentary.value = []
    generated.value = true

    horses.value = HORSE_NAMES.map((name, i) => ({
      id: i,
      number: i + 1,
      name,
      color: HORSE_COLORS[i],
      condition: 30 + Math.floor(Math.random() * 70),
      jockey: JOCKEYS[i],
      fatigueLevel: 0
    }))

    const entryCount = {}
    horses.value.forEach(h => { entryCount[h.id] = 0 })

    schedule.value = DISTANCES.map((distance, idx) => {
      const picked = shuffle(horses.value).slice(0, 10)
      const roundHorses = picked.map(h => {
        const fatigue = entryCount[h.id] * FATIGUE_PER_RACE
        const effCond = Math.max(10, h.condition - fatigue)
        entryCount[h.id]++
        return { ...h, effectiveCondition: effCond, fatigue, odds: computeOdds(effCond) }
      })
      return { distance, index: idx, name: RACE_NAMES[idx], horses: roundHorses }
    })
  }

  function selectHorse(raceIndex, horseId) {
    if (isRaceDone(raceIndex)) return
    if (racing.value && currentRound.value >= raceIndex) return

    const horse = schedule.value[raceIndex]?.horses.find(h => h.id === horseId)
    if (!horse) return

    if (coupon.value[raceIndex]?.horseId === horseId) {
      const old = coupon.value[raceIndex]
      if (old.stake) purse.value += old.stake
      const c = { ...coupon.value }
      delete c[raceIndex]
      coupon.value = c
      return
    }

    if (coupon.value[raceIndex]?.stake) {
      purse.value += coupon.value[raceIndex].stake
    }

    coupon.value = {
      ...coupon.value,
      [raceIndex]: {
        horseId,
        horseName: horse.name,
        color: horse.color,
        odds: horse.odds,
        stake: 0,
        betType: 'WIN'
      }
    }
  }

  function setStake(raceIndex, amount, betType = 'WIN') {
    const entry = coupon.value[raceIndex]
    if (!entry) return false

    const actualStake = betType === 'EACH_WAY' ? amount * 2 : amount
    if (actualStake <= 0) return false

    const available = purse.value + (entry.stake || 0)
    if (actualStake > available) return false

    purse.value = purse.value + (entry.stake || 0) - actualStake
    coupon.value = {
      ...coupon.value,
      [raceIndex]: { ...entry, stake: actualStake, betType, baseStake: amount }
    }
    return true
  }

  function removeBet(raceIndex) {
    if (!coupon.value[raceIndex]) return
    if (racing.value && currentRound.value >= raceIndex) return
    purse.value += coupon.value[raceIndex].stake || 0
    const c = { ...coupon.value }
    delete c[raceIndex]
    coupon.value = c
  }

  function clearCoupon() {
    if (racing.value) return
    Object.values(coupon.value).forEach(b => { purse.value += b.stake || 0 })
    coupon.value = {}
  }

  function isRaceDone(raceIndex) {
    return results.value.some(r => r.index === raceIndex)
  }

  function resolveBet(roundIndex, ranking) {
    const bet = coupon.value[roundIndex]
    if (!bet || !bet.stake) return null

    const pos = ranking.findIndex(h => h.id === bet.horseId) + 1
    const placed = pos > 0 && pos <= 3
    const won = pos === 1

    let payout = 0
    if (bet.betType === 'WIN') {
      payout = won ? Math.round(bet.stake * bet.odds) : 0
    } else if (bet.betType === 'PLACE') {
      payout = placed ? Math.round(bet.stake * bet.odds * 0.33) : 0
    } else if (bet.betType === 'EACH_WAY') {
      const half = bet.stake / 2
      if (won) payout = Math.round(half * bet.odds) + Math.round(half * bet.odds * 0.33)
      else if (placed) payout = Math.round(half * bet.odds * 0.33)
    }

    if (payout > 0) purse.value += payout

    const entry = {
      ...bet,
      raceIndex: roundIndex,
      won, placed, payout,
      finish: pos,
      winner: ranking[0]?.name
    }
    betLog.value.unshift(entry)

    const c = { ...coupon.value }
    delete c[roundIndex]
    coupon.value = c

    return entry
  }

  function addCommentary(text) {
    commentary.value.unshift({ t: liveTimer.value, text })
    if (commentary.value.length > 25) commentary.value.pop()
  }

  async function startRace() {
    if (!generated.value || racing.value || allDone.value) return

    racing.value = true
    paused.value = false
    page.value = 'racing'

    for (let i = results.value.length; i < schedule.value.length; i++) {
      currentRound.value = i
      const round = schedule.value[i]

      addCommentary(`Race ${i + 1} — ${round.distance}m. ${round.name}.`)
      await sleep(600)
      addCommentary(`They're off!`)
      await runRound(round)

      resolveBet(i, results.value[results.value.length - 1].ranking)
      await sleep(1200)
    }

    racing.value = false
    allDone.value = true
    raceHorses.value = []
    currentRound.value = -1
    addCommentary('All races concluded!')
  }

  function togglePause() {
    if (!racing.value) return
    paused.value = !paused.value
    addCommentary(paused.value ? 'Race paused.' : 'Race resumed.')
  }

  function stopRace() {
    racing.value = false
    paused.value = false
    cancelAnimationFrame(animId)
    clearInterval(timerId)
    raceHorses.value = []
    currentRound.value = -1
  }

  function runRound(round) {
    return new Promise(resolve => {
      const live = round.horses.map(h => ({
        ...h,
        progress: 0,
        speed: 0,
        finished: false,
        finishOrder: 0,
        stamina: 0.7 + Math.random() * 0.6,
        burst: Math.random() > 0.75
      }))

      raceHorses.value = live
      liveTimer.value = 0

      clearInterval(timerId)
      timerId = setInterval(() => {
        if (!paused.value && racing.value) liveTimer.value++
      }, 100)

      let finishedCount = 0
      const distFactor = round.distance / 1200
      const seen = { q: false, h: false, t: false }

      function tick() {
        if (!racing.value) { clearInterval(timerId); resolve(); return }
        if (paused.value)  { animId = requestAnimationFrame(tick); return }

        for (const h of live) {
          if (h.finished) continue

          const condMod = (h.effectiveCondition / 100) * 0.5 + 0.15
          const phaseMod = h.progress > 70 && h.burst ? 1.15 : 1.0
          const variance = (Math.random() - 0.4) * 0.28 * h.stamina

          h.speed = Math.max(0.05, (condMod + variance) * phaseMod / distFactor)
          h.progress = Math.min(100, h.progress + h.speed)

          if (h.progress >= 100) {
            h.finished = true
            h.finishOrder = ++finishedCount

            if (finishedCount === 1) addCommentary(`🏆 ${h.name} wins!`)
            else if (finishedCount === 2) addCommentary(`${h.name} 2nd.`)
            else if (finishedCount === 3) addCommentary(`${h.name} 3rd.`)
          }
        }

        const leader = [...live].sort((a, b) => b.progress - a.progress)[0]
        if (leader) {
          if (leader.progress > 25 && !seen.q) { seen.q = true; addCommentary(`${leader.name} sets the pace.`) }
          if (leader.progress > 50 && !seen.h) { seen.h = true; addCommentary(`Halfway — ${leader.name} in front.`) }
          if (leader.progress > 75 && !seen.t) { seen.t = true; addCommentary(`Final stretch — ${leader.name} under pressure!`) }
        }

        raceHorses.value = [...live]

        if (finishedCount === live.length) {
          clearInterval(timerId)
          const ranking = [...live].sort((a, b) => a.finishOrder - b.finishOrder)
          const pts = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
          ranking.forEach((h, i) => {
            standings.value[h.id] = (standings.value[h.id] || 0) + (pts[i] || 0)
          })
          results.value.push({ ...round, ranking, duration: liveTimer.value })
          resolve()
          return
        }

        animId = requestAnimationFrame(tick)
      }

      animId = requestAnimationFrame(tick)
    })
  }

  return {
    page, horses, schedule, results, standings,
    currentRound, racing, paused, allDone, generated,
    raceHorses, commentary, liveTimer,
    purse, coupon, betLog,
    currentRoundData, championship, couponStake, couponEntries, horseRaceCount,
    generate, startRace, togglePause, stopRace,
    selectHorse, setStake, removeBet, clearCoupon, isRaceDone
  }
})
