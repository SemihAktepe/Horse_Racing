<template>
  <div class="page">
    <div class="page-hdr">
      <div>
        <h2>Wagering Slip</h2>
        <p class="dim">Select your preferences across the card. Settled events update automatically.</p>
      </div>
      <div class="hdr-actions">
        <button class="btn btn-outline" @click="store.clearCoupon()" :disabled="store.racing || !store.couponEntries.length">CLEAR SLIP</button>
        <button class="btn btn-primary" @click="goRace">PROCEED TO TRACK</button>
      </div>
    </div>

    <div class="layout">
      <div class="races-grid">
        <div
          v-for="race in store.schedule" :key="race.index"
          class="race-card card"
          :class="{
            'rc-live':   store.currentRound === race.index && store.racing,
            'rc-done':   store.isRaceDone(race.index),
            'rc-picked': hasPick(race.index) && !store.isRaceDone(race.index)
          }"
        >
          <div class="rc-head">
            <div class="rc-id">
              <span class="rc-num">RACE {{ race.index+1 }}</span>
              <span class="rc-name">{{ race.name }}</span>
            </div>
            <div class="rc-tags">
              <span class="tag tag-dim">{{ race.distance }}m</span>
              <span v-if="store.currentRound===race.index && store.racing" class="tag tag-red">LIVE</span>
              <span v-else-if="store.isRaceDone(race.index)" class="tag tag-dim">CONCLUDED</span>
              <span v-else-if="hasBet(race.index)" class="tag tag-amber">STAKED</span>
            </div>
          </div>

          <div v-if="store.isRaceDone(race.index)" class="done-wrap">
            <div class="podium">
              <div v-for="(h,i) in getResult(race.index)?.ranking.slice(0,3)" :key="h.id" class="pod-row">
                <span class="pod-pos">{{ i===0?'1st':i===1?'2nd':'3rd' }}</span>
                <span class="pod-pip" :style="{background:h.color}"></span>
                <span class="pod-name">{{ h.name }}</span>
              </div>
            </div>
            <div v-if="getBetLog(race.index)" class="bet-result"
              :class="getBetLog(race.index).payout>0 ? 'br-win':'br-lose'">
              {{ getBetLog(race.index).payout>0
                ? `[ WON ] £${getBetLog(race.index).payout} (${btLabel(getBetLog(race.index).betType)})`
                : `[ LOST ] £${getBetLog(race.index).stake} — Fin. ${getBetLog(race.index).finish}${ord(getBetLog(race.index).finish)}` }}
            </div>
          </div>

          <template v-else>
            <div class="runner-list">
              <div
                v-for="h in race.horses" :key="h.id"
                class="runner"
                :class="{ 'runner-sel': store.coupon[race.index]?.horseId === h.id }"
                @click="store.selectHorse(race.index, h.id)"
              >
                <div class="r-silk" :style="{background:h.color}">{{ h.number }}</div>
                <div class="r-info">
                  <span class="r-name">{{ h.name }}</span>
                  <span class="r-detail dim">
                    {{ h.jockey }}
                    <span v-if="h.fatigue>0" class="fatigue"> | FTG: {{ h.effectiveCondition }}/{{ h.condition }}</span>
                  </span>
                </div>
                <div class="r-right">
                  <span class="r-odds">{{ h.odds }}/1</span>
                </div>
              </div>
            </div>

            <transition name="expand">
              <div v-if="hasPick(race.index)" class="bet-cfg">
                <div class="cfg-top">
                  <div class="cfg-horse">
                    <span class="cfg-pip" :style="{background:store.coupon[race.index].color}"></span>
                    <strong>{{ store.coupon[race.index].horseName }}</strong>
                    <span class="cfg-odds dim">@ {{ store.coupon[race.index].odds }}/1</span>
                  </div>
                  <button class="btn btn-ghost" @click="store.removeBet(race.index)">REMOVE</button>
                </div>

                <div class="bt-row">
                  <button v-for="bt in BET_TYPES" :key="bt.key"
                    class="bt-btn"
                    :class="{active: (activeBt[race.index]||'WIN')===bt.key}"
                    @click="activeBt[race.index]=bt.key"
                  >
                    <span class="bt-label">{{ bt.label }}</span>
                    <span class="bt-desc dim">{{ bt.desc }}</span>
                  </button>
                </div>

                <div class="stake-row">
                  <div class="stake-input-grp">
                    <span class="pound">£</span>
                    <input type="number" min="1" :max="maxStake(race.index)"
                      v-model.number="stakeVal[race.index]"
                      placeholder="0"
                      class="stake-inp"
                    />
                  </div>
                  <div class="quick-row">
                    <button v-for="q in [10,25,50,100]" :key="q" class="q-btn"
                      @click="stakeVal[race.index]=Math.min(q,maxStake(race.index))">£{{ q }}</button>
                  </div>
                  <div class="stake-cta">
                    <div class="pot-return" v-if="stakeVal[race.index]>0">
                      <span class="pot-lbl">Est. Return</span>
                      <span class="pot-val">£{{ calcReturn(race.index) }}</span>
                    </div>
                    <button class="btn btn-amber"
                      :disabled="!stakeVal[race.index]||stakeVal[race.index]<=0||stakeVal[race.index]>maxStake(race.index)"
                      @click="confirmBet(race.index)">
                      CONFIRM STAKE
                    </button>
                  </div>
                </div>

                <div v-if="hasBet(race.index)" class="confirmed">
                  <strong>{{ btLabel(store.coupon[race.index].betType).toUpperCase() }}</strong>
                  <span class="dim"> | Stake:</span> £{{ store.coupon[race.index].stake }}
                  <span class="dim"> | Max Return:</span> £{{ savedReturn(race.index) }}
                </div>
              </div>
            </transition>
          </template>
        </div>
      </div>

      <div class="sidebar">
        <div class="card coupon-card">
          <h3 class="sidebar-ttl">Your Slip</h3>
          <div v-if="!store.couponEntries.length" class="s-empty">No wagers placed.<br>Select a runner to begin.</div>
          <template v-else>
            <div class="coupon-rows">
              <div v-for="e in store.couponEntries" :key="e.raceIndex" class="coupon-row">
                <span class="cr-rn">R{{ e.raceIndex+1 }}</span>
                <span class="cr-pip" :style="{background:e.color}"></span>
                <span class="cr-name">{{ e.horseName }}</span>
                <span class="cr-bt">{{ btLabel(e.betType).substring(0,3).toUpperCase() }}</span>
                <span class="cr-stake" :class="!e.stake?'cr-unstaked':''">
                  {{ e.stake ? '£'+e.stake : '-' }}
                </span>
              </div>
            </div>
            <div class="coupon-totals">
              <div class="ct-row"><span>Selections</span><strong>{{ store.couponEntries.length }} of 6</strong></div>
              <div class="ct-row"><span>Total Stake</span><strong>£{{ store.couponStake }}</strong></div>
              <div class="ct-row"><span>Balance</span><strong>£{{ store.purse.toLocaleString() }}</strong></div>
            </div>
            <button class="btn btn-primary go-btn" @click="goRace">PROCEED TO TRACK</button>
          </template>
        </div>

        <div class="card hist-card" v-if="store.betLog.length">
          <h3 class="sidebar-ttl">History</h3>
          <div class="hist-list">
            <div v-for="(b,i) in store.betLog" :key="i" class="hist-row" :class="b.payout>0?'hr-w':'hr-l'">
              <div class="hr-top">
                <span>R{{ b.raceIndex+1 }} | {{ b.horseName }}</span>
                <span>{{ b.payout>0?'+£'+b.payout:'-£'+b.stake }}</span>
              </div>
              <div class="hr-sub dim">{{ btLabel(b.betType) }} | Fin. {{ b.finish }}{{ ord(b.finish) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRaceStore } from '../stores/raceStore'

const store = useRaceStore()

const BET_TYPES = [
  { key:'WIN',      label:'Win',       desc:'1st place only'       },
  { key:'PLACE',    label:'Place',     desc:'Top 3 finish'         },
  { key:'EACH_WAY', label:'Each Way',  desc:'Win & Place (x2)'     },
]

const stakeVal = reactive({})
const activeBt = reactive({})
store.schedule.forEach(r => { stakeVal[r.index]=''; activeBt[r.index]='WIN' })

function condColor(c) {
  if (c>=80) return 'var(--green)'; if (c>=60) return 'var(--amber)'; if (c>=40) return '#fb923c'; return 'var(--red)'
}
function hasPick(ri) { return store.coupon[ri]?.horseId != null }
function hasBet(ri)  { return (store.coupon[ri]?.stake||0) > 0 }
function maxStake(ri){ return store.purse + (store.coupon[ri]?.stake||0) }

function calcReturn(ri) {
  const e = store.coupon[ri]; if (!e) return 0
  const stake = Number(stakeVal[ri])||0; const bt = activeBt[ri]||'WIN'; const o = e.odds
  if (bt==='WIN')      return Math.round(stake*o)
  if (bt==='PLACE')    return Math.round(stake*o*0.33)
  if (bt==='EACH_WAY') return Math.round(stake*o)+Math.round(stake*o*0.33)
  return 0
}
function savedReturn(ri) {
  const b = store.coupon[ri]; if (!b||!b.stake) return 0
  const s = b.betType==='EACH_WAY'?b.stake/2:b.stake; const o = b.odds
  if (b.betType==='WIN')      return Math.round(s*o)
  if (b.betType==='PLACE')    return Math.round(s*o*0.33)
  if (b.betType==='EACH_WAY') return Math.round(s*o)+Math.round(s*o*0.33)
  return 0
}
function confirmBet(ri) {
  const stake = Number(stakeVal[ri]); const bt = activeBt[ri]||'WIN'
  if (stake<=0) return
  if (!store.setStake(ri,stake,bt)) alert('Insufficient balance')
}
function getResult(ri)  { return store.results.find(r=>r.index===ri) }
function getBetLog(ri)  { return store.betLog.find(b=>b.raceIndex===ri) }
function btLabel(bt)    { return BET_TYPES.find(b=>b.key===bt)?.label || bt || 'Win' }
function ord(n) { const s=['th','st','nd','rd'],v=n%100; return s[(v-20)%10]||s[v]||s[0] }
function goRace() { if (store.racing){store.page='racing';return} store.startRace() }
</script>

<style scoped>
.page { 
  max-width: 1200px; 
  margin: 0 auto; 
  padding: 40px 24px; 
  display: flex; 
  flex-direction: column; 
  gap: 32px; 
}

.page-hdr { 
  display: flex; 
  align-items: flex-end; 
  justify-content: space-between; 
  border-bottom: 2px solid var(--border);
  padding-bottom: 16px;
}

h2 { font-family: var(--font-head); font-size: 32px; font-weight: 700; color: var(--text); }
.hdr-actions { display: flex; align-items: center; gap: 16px; }

.layout { display: grid; grid-template-columns: 1fr 320px; gap: 32px; align-items: start; }

.races-grid { display: flex; flex-direction: column; gap: 20px; }

.race-card { 
  padding: 24px; display: flex; flex-direction: column; gap: 16px; 
  border-radius: 4px; border: 1px solid var(--border);
}
.rc-live { border-color: var(--red); }
.rc-done { opacity: 0.7; }

.rc-head { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border2); padding-bottom: 8px; }
.rc-id { display: flex; align-items: baseline; gap: 12px; }
.rc-num { font-family: var(--font-head); font-size: 22px; font-weight: 700; color: var(--green); }
.rc-name { font-size: 15px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;}
.rc-tags { display: flex; gap: 8px; }

/* Done section */
.done-wrap { display: flex; flex-direction: column; gap: 12px; }
.podium { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pod-row { background: var(--bg3); padding: 8px 12px; border-radius: 2px; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500;}
.pod-pos { font-family: var(--font-head); font-weight: 700; font-size: 14px; color: var(--amber);}
.pod-pip { width: 8px; height: 8px; border-radius: 50%; }
.bet-result { padding: 12px; border: 1px solid; font-size: 13px; font-weight: 600; border-radius: 2px;}
.br-win  { background: #DCE3DE; color: var(--green); border-color: #B8C7BE; }
.br-lose { background: #E6D4D4; color: var(--red);   border-color: #D1B6B6; }

/* Runners */
.runner-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.runner {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 12px; border: 1px solid var(--border); border-radius: 2px;
  cursor: pointer; background: var(--bg); transition: background 0.1s;
}
.runner:hover { background: var(--bg3); }
.runner-sel { background: var(--bg3); border-color: var(--amber); }

.r-silk { width: 24px; height: 24px; border-radius: 2px; display: flex; align-items: center; justify-content: center; font-family: var(--font-num); font-weight: 600; font-size: 11px; color: #fff; }
.r-info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.r-name { font-size: 13px; font-weight: 600; font-family: var(--font-head); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.r-detail { font-size: 11px; }
.fatigue { color: var(--red); }

.r-right { font-family: var(--font-num); font-weight: 700; color: var(--text); font-size: 14px;}

/* Configurator */
.bet-cfg { background: var(--bg); border: 1px solid var(--border); padding: 16px; border-radius: 2px; display: flex; flex-direction: column; gap: 16px; margin-top: 8px; }
.cfg-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border2); padding-bottom: 8px;}
.cfg-horse { display: flex; align-items: center; gap: 8px; font-size: 14px; font-family: var(--font-head); font-weight: 700;}
.cfg-pip { width: 10px; height: 10px; border-radius: 50%; }

.bt-row { display: flex; gap: 8px; }
.bt-btn { flex: 1; padding: 10px; border: 1px solid var(--border2); background: var(--bg2); border-radius: 2px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.bt-btn.active { border-color: var(--green); background: #DCE3DE; color: var(--green); }
.bt-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;}
.bt-desc { font-size: 10px; }

.stake-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.stake-input-grp { display: flex; align-items: center; background: var(--bg2); border: 1px solid var(--border2); padding: 0 12px; border-radius: 2px; }
.pound { font-family: var(--font-num); color: var(--text-muted); }
.stake-inp { background: transparent; border: none; font-family: var(--font-num); font-size: 18px; font-weight: 600; padding: 8px; width: 80px; outline: none;}

.quick-row { display: flex; gap: 6px; }
.q-btn { background: var(--bg2); border: 1px solid var(--border2); padding: 6px 10px; font-family: var(--font-num); font-size: 12px; border-radius: 2px; }
.q-btn:hover { background: var(--bg3); }

.stake-cta { margin-left: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.pot-lbl { font-size: 10px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;}
.pot-val { font-family: var(--font-num); font-size: 18px; font-weight: 700; color: var(--green); }

.confirmed { background: var(--bg); border: 1px solid var(--border); padding: 12px; font-size: 13px; border-radius: 2px; }

/* Sidebar */
.sidebar { position: sticky; top: 100px; display: flex; flex-direction: column; gap: 24px; }
.sidebar-ttl { font-family: var(--font-head); font-size: 20px; font-weight: 700; border-bottom: 2px solid var(--border); padding-bottom: 8px; margin-bottom: 16px;}
.s-empty { font-size: 13px; color: var(--text-muted); font-style: italic; }

.coupon-rows { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.coupon-row { display: grid; grid-template-columns: 24px 8px 1fr auto auto; gap: 8px; align-items: center; font-size: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px;}
.cr-rn { font-family: var(--font-head); font-weight: 700; color: var(--green); }
.cr-pip { width: 8px; height: 8px; border-radius: 50%; }
.cr-name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr-bt { font-family: var(--font-num); font-size: 10px; color: var(--text-muted); }
.cr-stake { font-family: var(--font-num); font-weight: 600; }

.coupon-totals { border-top: 2px solid var(--border); padding-top: 16px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px;}
.ct-row { display: flex; justify-content: space-between; font-size: 13px; }
.ct-row strong { font-family: var(--font-num); }

.hist-list { display: flex; flex-direction: column; gap: 8px; max-height: 250px; overflow-y: auto; }
.hist-row { border: 1px solid var(--border); padding: 10px; border-radius: 2px; font-size: 12px; }
.hr-w { background: #DCE3DE; border-color: #B8C7BE; }
.hr-l { background: #E6D4D4; border-color: #D1B6B6; }
.hr-top { display: flex; justify-content: space-between; font-weight: 600; margin-bottom: 4px; }
.hr-sub { font-size: 11px; }

.expand-enter-active, .expand-leave-active { transition: all 0.2s ease; }
.expand-enter-from, .expand-leave-to { opacity: 0; transform: translateY(-5px); }
</style>