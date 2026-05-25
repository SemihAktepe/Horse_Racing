<template>
  <div class="page">
    <div class="ctrl-bar">
      <div class="race-status">
        <template v-if="store.racing">
          <span class="live-pill">LIVE EVENT</span>
          <span class="race-lbl">Race {{ store.currentRound+1 }} / 6 — {{ store.currentRoundData?.name }} ({{ store.currentRoundData?.distance }}m)</span>
          <span class="race-clock">{{ fmtTimer }}</span>
        </template>
        <template v-else-if="store.allDone">
          <span class="done-pill">ALL EVENTS CONCLUDED</span>
        </template>
        <template v-else>
          <span class="idle-txt">Awaiting race commencement</span>
        </template>
      </div>
      <div class="ctrl-btns">
        <button v-if="!store.racing && !store.allDone" class="btn btn-primary" @click="store.startRace()" :disabled="!store.generated">COMMENCE RACING</button>
        <button v-if="store.racing" class="btn btn-outline" @click="store.togglePause()">{{ store.paused?'RESUME':'PAUSE' }}</button>
        <button class="btn btn-outline btn-sm" @click="store.page='betting'">BACK TO SLIP</button>
      </div>
    </div>

    <transition name="fade">
      <div v-if="activeBet" class="active-bet-banner" :class="activeBet.payout!=null ? (activeBet.payout>0?'abb-win':'abb-loss') : 'abb-live'">
        <div class="abb-left">
          <span class="abb-icon">{{ activeBet.payout!=null ? (activeBet.payout>0?'[ WON ]':'[ LOST ]') : 'WAGER:' }}</span>
          <div class="abb-info">
            <span class="abb-label">RACE {{ activeBet.raceIndex+1 }}</span>
            <span class="abb-detail">
              <span class="abb-pip" :style="{background: activeBet.color}"></span>
              <strong>{{ activeBet.horseName }}</strong>
              <span class="dim">| {{ btLabel(activeBet.betType) }} | £{{ activeBet.stake }} @ {{ activeBet.odds }}/1</span>
            </span>
          </div>
        </div>
        <div class="abb-right">
          <template v-if="activeBet.payout!=null">
            <span class="abb-result-txt" :class="activeBet.payout>0?'res-win':'res-loss'">
              {{ activeBet.payout>0 ? '+£'+activeBet.payout : '-£'+activeBet.stake }}
            </span>
            <span class="abb-finish dim">
              Finished: {{ activeBet.finish }}{{ ord(activeBet.finish) }} | Official Winner: {{ activeBet.winner }}
            </span>
          </template>
          <template v-else>
            <span class="abb-potential">
              <span class="abb-pot-lbl">Est. Return</span>
              <span class="abb-pot-val">£{{ betPotential }}</span>
            </span>
            <span class="abb-cur-pos" v-if="myHorseProgress != null">
              {{ myHorseRank ? 'Pos: ' + myHorseRank+''+ord(myHorseRank) : 'Running…' }}
            </span>
          </template>
        </div>
      </div>
    </transition>

    <div class="commentary" v-if="store.commentary.length">
      <span class="comm-icon">NOTICE:</span>
      <span class="comm-txt">{{ store.commentary[0]?.text }}</span>
    </div>

    <div class="main-grid">
      <div class="track-col">
        <div class="track-card card">
          <div v-if="!store.raceHorses.length" class="track-empty">
            <p>{{ store.allDone ? 'All events have concluded. Refer to the Official Registry.' : 'Track is being prepared...' }}</p>
          </div>
          <template v-else>
            <div class="ruler">
              <div v-for="pct in [0,25,50,75,100]" :key="pct" class="r-mark"
                :style="{left: mLeft(pct)}">
                <div class="r-tick"></div>
                <span class="r-lbl">{{ Math.round((store.currentRoundData?.distance||1200)*pct/100) }}m</span>
              </div>
            </div>
            <div class="lanes">
              <div
                v-for="(horse, index) in store.raceHorses" :key="horse.id"
                class="lane"
                :class="{
                  'lane-done':   horse.finished,
                  'lane-mybet':  isMyBet(horse.id),
                  'lane-even':   index % 2 === 0
                }"
              >
                <div class="lane-info">
                  <div class="l-silk" :style="{background:horse.color, color: ['#FFE119', '#FFFAC8', '#AAFFC3', '#BFEF45'].includes(horse.color) ? '#000' : '#fff'}">{{ horse.number }}</div>
                  <div class="l-name-wrap">
                    <span class="l-name">{{ horse.name }}</span>
                    <span class="l-jock dim">{{ horse.jockey }}</span>
                  </div>
                  <span v-if="isMyBet(horse.id)" class="my-bet-chip">SELECTED</span>
                </div>

                <div class="lane-surf">
                  <div class="surf-grass"></div>
                  <div class="lane-divider"></div>
                  
                  <div class="fin-post"></div>
                  <div class="trail" :style="{width: trailW(horse.progress), background: horse.color+'25'}"></div>
                  <div
                    class="horse"
                    :style="{left: hLeft(horse.progress)}"
                    :class="{galloping: !horse.finished && store.racing && !store.paused}"
                  >
                    <svg viewBox="0 0 80 52" class="horse-svg">
                      <g :fill="horse.color">
                        <ellipse cx="42" cy="32" rx="22" ry="11"/>
                        <path d="M58,26 Q64,18 62,10 Q60,6 56,8 Q54,14 52,22 Z"/>
                        <ellipse cx="63" cy="8" rx="7" ry="5" transform="rotate(-20,63,8)"/>
                        <path d="M60,4 L62,0 L65,3 Z"/>
                      </g>
                      <path d="M20,28 Q10,22 8,30 Q12,36 20,38" stroke-width="2.5" stroke="#2a2a2a" fill="none" stroke-linecap="round"/>
                      <line class="leg-f1" x1="54" y1="40" x2="52" y2="52" stroke="#2a2a2a" stroke-width="3" stroke-linecap="round"/>
                      <line class="leg-f2" x1="58" y1="40" x2="60" y2="52" stroke="#2a2a2a" stroke-width="3" stroke-linecap="round"/>
                      <line class="leg-b1" x1="30" y1="40" x2="28" y2="52" stroke="#2a2a2a" stroke-width="3" stroke-linecap="round"/>
                      <line class="leg-b2" x1="34" y1="40" x2="36" y2="52" stroke="#2a2a2a" stroke-width="3" stroke-linecap="round"/>
                      <ellipse cx="48" cy="20" rx="5" ry="7" fill="#000" opacity="0.2"/> </svg>
                  </div>
                  <div v-if="horse.finished" class="fin-badge">
                    {{ horse.finishOrder }}{{ ord(horse.finishOrder) }}
                  </div>
                </div>

                <div class="lane-odds">{{ horse.odds }}<span class="lo-frac">/1</span></div>
              </div>
            </div>
          </template>
        </div>
      </div>

      <div class="right-col">
        <div class="card results-card">
          <h3 class="panel-h">Official Results</h3>
          <div v-if="!store.results.length" class="panel-empty">Pending...</div>
          <div v-for="res in store.results" :key="res.index" class="result-blk">
            <div class="res-head">
              <span class="res-rn">RACE {{ res.index+1 }}</span>
              <span class="res-name">{{ res.name }}</span>
            </div>
            <div class="res-rows">
              <div v-for="(h,i) in res.ranking.slice(0, 3)" :key="h.id" class="res-row">
                <span class="res-pos">{{ i===0?'1st':i===1?'2nd':'3rd' }}</span>
                <span class="res-pip" :style="{background:h.color}"></span>
                <span class="res-horse">{{ h.name }}</span>
              </div>
            </div>
            <div v-if="getBetLog(res.index)" class="res-bet"
              :class="getBetLog(res.index).payout>0?'rb-win':'rb-loss'">
              <span v-if="getBetLog(res.index).payout>0">WON £{{ getBetLog(res.index).payout }}</span>
              <span v-else>LOST - Fin. {{ getBetLog(res.index).finish }}{{ ord(getBetLog(res.index).finish) }}</span>
            </div>
          </div>
        </div>

        <div class="card standings-card" v-if="store.results.length">
          <h3 class="panel-h">
            Standings
            <span v-if="store.allDone" class="champ-tag">FINAL</span>
          </h3>
          <div class="st-list">
            <div v-for="(h,i) in store.championship.slice(0,10)" :key="h.id"
              class="st-row" :class="i===0&&store.allDone?'st-champ':''">
              <span class="st-pos">{{ i+1 }}</span>
              <span class="st-pip" :style="{background:h.color}"></span>
              <span class="st-name">{{ h.name }}</span>
              <span class="st-pts">{{ h.points }} <span class="dim">pts</span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRaceStore } from '../stores/raceStore'

const store = useRaceStore()

const BET_TYPES = [
  { key:'WIN', label:'Win' }, { key:'PLACE', label:'Place' }, { key:'EACH_WAY', label:'Each Way' }
]
function btLabel(bt) { return BET_TYPES.find(b=>b.key===bt)?.label || bt || 'Win' }

const fmtTimer = computed(() => {
  const t=store.liveTimer, s=Math.floor(t/10)
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}.${t%10}`
})

const activeBet = computed(() => {
  const ci = store.currentRound
  if (ci < 0) return store.betLog[0] || null
  const c = store.coupon[ci]
  if (c && c.horseId != null) return { ...c, raceIndex: ci, payout: null }
  const log = store.betLog.find(b => b.raceIndex === ci)
  if (log) return log
  return null
})

const myHorseProgress = computed(() => {
  if (!store.raceHorses.length || !activeBet.value || activeBet.value.payout != null) return null
  return store.raceHorses.find(h => h.id === activeBet.value.horseId)?.progress ?? null
})

const myHorseRank = computed(() => {
  if (myHorseProgress.value == null) return null
  const horses = store.raceHorses
  const myH = horses.find(h => h.id === activeBet.value.horseId)
  if (!myH) return null
  if (myH.finished) return myH.finishOrder
  const finishedCount = horses.filter(h=>h.finished).length
  const unfinished = horses.filter(h=>!h.finished).sort((a,b)=>b.progress-a.progress)
  const myIdx = unfinished.findIndex(h=>h.id===myH.id)
  return finishedCount + myIdx + 1
})

const betPotential = computed(() => {
  const b = activeBet.value
  if (!b || !b.stake || b.payout != null) return 0
  const s = b.betType==='EACH_WAY' ? b.stake/2 : b.stake
  const o = b.odds
  if (b.betType==='WIN')      return Math.round(s*o)
  if (b.betType==='PLACE')    return Math.round(s*o*0.33)
  if (b.betType==='EACH_WAY') return Math.round(s*o)+Math.round(s*o*0.33)
  return 0
})

function isMyBet(id) {
  const ci = store.currentRound
  if (ci < 0) return false
  return store.coupon[ci]?.horseId === id || store.betLog.find(b=>b.raceIndex===ci)?.horseId === id
}

const TRACK_W = 88, TRACK_START = 6
function mLeft(pct) { return `${TRACK_START + pct*TRACK_W/100}%` }
function hLeft(p)   { return `calc(${TRACK_START + p*TRACK_W/100}% - 34px)` }
function trailW(p)  { return `${TRACK_START + p*TRACK_W/100}%` }
function ord(n) { const s=['th','st','nd','rd'],v=n%100; return s[(v-20)%10]||s[v]||s[0] }
function getBetLog(ri) { return store.betLog.find(b=>b.raceIndex===ri) }
</script>

<style scoped>
.page { 
  max-width: 1400px; margin: 0 auto; padding: 24px 24px; 
  display: flex; flex-direction: column; gap: 24px; 
}

/* ── Ctrl bar ── */
.ctrl-bar {
  display: flex; align-items: center; justify-content: space-between; 
  padding: 16px 24px; background: var(--bg2); border: 1px solid var(--border); 
  border-radius: 4px; box-shadow: var(--shadow-sm);
}
.race-status { display: flex; align-items: center; gap: 16px; }
.live-pill { font-family: var(--font-num); font-size: 11px; font-weight: 700; color: var(--red); border: 1px solid var(--red); padding: 4px 8px; border-radius: 2px;}
.race-lbl  { font-family: var(--font-head); font-size: 20px; font-weight: 700; color: var(--text); }
.race-clock{ font-family: var(--font-num); font-size: 20px; font-weight: 700; color: var(--green); }
.done-pill { font-family: var(--font-head); font-size: 20px; font-weight: 700; color: var(--text-dim); }
.idle-txt  { color: var(--text-muted); font-size: 14px; font-style: italic;}

/* ── Banner ── */
.active-bet-banner {
  display: flex; align-items: center; justify-content: space-between; 
  padding: 16px 24px; border-radius: 2px; border: 1px solid;
}
.abb-live { background: #E6EEF5; border-color: #C0CFE0; }
.abb-win  { background: #DCE3DE; border-color: #B8C7BE; }
.abb-loss { background: #E6D4D4; border-color: #D1B6B6; }

.abb-left  { display: flex; align-items: center; gap: 16px; }
.abb-icon  { font-family: var(--font-num); font-size: 16px; font-weight: 700;}
.abb-info  { display: flex; flex-direction: column; gap: 2px; }
.abb-label { font-family: var(--font-num); font-size: 10px; font-weight: 700; letter-spacing: 0.1em; color: var(--text-muted); }
.abb-detail{ display: flex; align-items: center; gap: 8px; font-size: 15px; }
.abb-pip   { width: 10px; height: 10px; border-radius: 50%; }

.abb-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.abb-result-txt { font-family: var(--font-num); font-size: 20px; font-weight: 700; }
.res-win   { color: var(--green); }
.res-loss  { color: var(--red); }
.abb-finish{ font-size: 12px; }
.abb-pot-lbl { font-family: var(--font-num); font-size: 10px; color: var(--text-muted); text-transform: uppercase;}
.abb-pot-val { font-family: var(--font-num); font-size: 20px; font-weight: 700; color: var(--text); }

/* ── Commentary ── */
.commentary {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 20px; background: var(--bg2); border: 1px solid var(--border); border-radius: 2px;
  font-size: 14px; font-style: italic; color: var(--text-dim);
}
.comm-icon { font-weight: 700; font-style: normal; font-size: 12px; font-family: var(--font-num); color: var(--text);}

/* ── Grid ── */
.main-grid { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
.track-col { display: flex; flex-direction: column; }

.track-card { padding: 0; min-height: 400px; display: flex; flex-direction: column; }
.track-empty { flex: 1; display: flex; align-items: center; justify-content: center; font-family: var(--font-head); font-size: 18px; color: var(--text-muted);}

.ruler { position: relative; height: 24px; margin: 16px 0 8px; }
.r-mark { position: absolute; top: 0; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; }
.r-tick { width: 1px; height: 6px; background: var(--border2);}
.r-lbl  { font-family: var(--font-num); font-size: 10px; color: var(--text-muted); margin-top: 4px; }

/* ── Track (Pist) Ayarlamaları ── */
.lanes { 
  display: flex; 
  flex-direction: column; 
  border-top: 2px solid var(--border); 
}
.lane { 
  display: grid; 
  grid-template-columns: 210px 1fr 60px; 
  align-items: stretch; 
  min-height: 52px;
  background: var(--bg2);
}
.lane-mybet { background: #E6EEF5; }

.lane-info {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 16px; border-right: 1px solid var(--border);
  position: relative;
}
.l-silk { width: 24px; height: 24px; border-radius: 2px; display: flex; align-items: center; justify-content: center; font-family: var(--font-num); font-weight: 600; font-size: 11px; color: #fff; }
.l-name-wrap { display: flex; flex-direction: column; }
.l-name { font-size: 13px; font-weight: 600; font-family: var(--font-head);}
.l-jock { font-size: 10px; }

.my-bet-chip {
  position: absolute; top: -6px; left: 16px;
  background: var(--blue); color: #fff;
  font-family: var(--font-num); font-size: 8px; font-weight: 700;
  padding: 2px 6px; border-radius: 2px;
}

/* Kulvar zemin renkleri (Açık Kum / Koyu Kum) */
.lane-surf {
  position: relative; 
  overflow: hidden; 
  background: #D1CDBC; 
  border-right: 1px solid var(--border);
}
.lane-even .lane-surf {
  background: #C4C0AE; 
}

/* Kulvarlar arasına beyaz kesik çizgiler (Track Divider) eklendi */
.lane-divider {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,0.6) 0, rgba(255,255,255,0.6) 12px, transparent 12px, transparent 24px);
  z-index: 2;
}
.lane:last-child .lane-divider { display: none; }

.surf-grass {
  position: absolute; inset: 0;
  background: repeating-linear-gradient(90deg, transparent 0,transparent 40px,rgba(0,0,0,0.03) 40px,rgba(0,0,0,0.03) 42px);
}
.fin-post {
  position: absolute; top: 0; bottom: 0; right: 6%; width: 4px; z-index: 4;
  background: var(--red);
  box-shadow: -2px 0 6px rgba(0,0,0,0.2);
}

/* Horse */
.horse { 
  position: absolute; 
  top: 50%; 
  transform: translateY(-56%); 
  width: 60px; 
  z-index: 5; 
  transition: left 0.1s linear; 
  filter: drop-shadow(0 3px 3px rgba(0,0,0,0.3));
}
.horse-svg { width: 100%; height: auto; }

@keyframes gallopBody { 0%,100%{transform:translateY(-56%)} 50%{transform:translateY(-60%)} }
@keyframes lf1 { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-22deg)} }
@keyframes lf2 { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(18deg)} }
@keyframes lb1 { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(18deg)} }
@keyframes lb2 { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-18deg)} }
.horse.galloping { animation: gallopBody 0.26s infinite ease-in-out; }
.horse.galloping .leg-f1 { animation: lf1 0.26s infinite ease-in-out; transform-origin: 54px 40px; }
.horse.galloping .leg-f2 { animation: lf2 0.26s infinite ease-in-out; transform-origin: 58px 40px; }
.horse.galloping .leg-b1 { animation: lb1 0.26s infinite ease-in-out alternate; transform-origin: 30px 40px; }
.horse.galloping .leg-b2 { animation: lb2 0.26s infinite ease-in-out alternate; transform-origin: 34px 40px; }

.fin-badge {
  position: absolute; right: 8%; top: 50%; transform: translateY(-50%);
  font-family: var(--font-num); font-size: 12px; font-weight: 700;
  background: var(--bg2); border: 1px solid var(--border); border-radius: 2px; padding: 2px 6px; z-index: 6;
}
.lane-odds { 
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-num); font-size: 14px; font-weight: 700; color: var(--text); 
}
.lo-frac { font-size: 10px; color: var(--text-muted); margin-left: 2px;}

/* ── Right col ── */
.right-col { display: flex; flex-direction: column; gap: 24px; }
.results-card, .standings-card { padding: 20px; display: flex; flex-direction: column; gap: 16px; max-height: 48vh; overflow-y: auto; }
.panel-h { font-family: var(--font-head); font-size: 20px; font-weight: 700; border-bottom: 2px solid var(--border); padding-bottom: 8px; display: flex; justify-content: space-between; align-items: center;}
.champ-tag { font-family: var(--font-num); font-size: 10px; color: var(--amber); border: 1px solid var(--amber); padding: 2px 6px;}
.panel-empty { font-size: 13px; color: var(--text-muted); font-style: italic; }

.result-blk { display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--border); padding: 12px; }
.res-head  { display: flex; align-items: baseline; gap: 8px; border-bottom: 1px solid var(--border2); padding-bottom: 4px;}
.res-rn    { font-family: var(--font-head); font-size: 16px; font-weight: 700; color: var(--green); }
.res-name  { font-size: 13px; font-weight: 600; text-transform: uppercase;}
.res-rows  { display: flex; flex-direction: column; gap: 4px; }
.res-row   { display: flex; gap: 10px; align-items: center; font-size: 13px; }
.res-pos   { font-family: var(--font-head); font-size: 14px; font-weight: 700; color: var(--text-muted); width: 24px;}
.res-pip   { width: 8px; height: 8px; border-radius: 50%; }

.res-bet   { font-size: 11px; font-family: var(--font-num); font-weight: 600; padding: 6px; border: 1px solid; margin-top: 4px;}
.rb-win  { background: #DCE3DE; color: var(--green); border-color: #B8C7BE; }
.rb-loss { background: #E6D4D4; color: var(--red);   border-color: #D1B6B6; }

.st-list { display: flex; flex-direction: column; gap: 6px; }
.st-row  { display: flex; gap: 10px; align-items: center; font-size: 13px; border-bottom: 1px solid var(--border2); padding-bottom: 4px;}
.st-champ{ background: #E6DCD1; padding: 4px; border-radius: 2px;}
.st-pos  { font-family: var(--font-head); font-size: 14px; font-weight: 700; width: 16px;}
.st-pip  { width: 8px; height: 8px; border-radius: 50%; }
.st-name { font-weight: 600; flex: 1;}
.st-pts  { font-family: var(--font-num); font-size: 14px; font-weight: 700; color: var(--green);}

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>