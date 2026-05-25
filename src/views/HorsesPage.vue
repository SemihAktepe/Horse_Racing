<template>
  <div class="page">
    <div class="page-hdr">
      <div>
        <h2>Official Registry</h2>
        <p class="dim">The 20 entered runners for today's events. Fatigue applies to repeated entries.</p>
      </div>
      <button class="btn btn-primary" @click="store.page='betting'">PROCEED TO BETTING</button>
    </div>

    <div class="stats">
      <div class="stat-box" v-for="s in stats" :key="s.label">
        <span class="sb-val" :style="s.color ? {color:s.color} : {}">{{ s.val }}</span>
        <span class="sb-lbl">{{ s.label }}</span>
      </div>
    </div>

    <div class="card tbl-card">
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Horse & Lineage</th>
            <th>Jockey</th>
            <th>Condition Rating</th>
            <th>Form Status</th>
            <th>Scheduled Races</th>
            <th>Fatigue Penalty</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="h in store.horses" :key="h.id">
            <td>
              <div class="num-badge" :style="{background: h.color}">{{ h.number }}</div>
            </td>
            <td>
              <div class="name-cell">
                <span class="pip" :style="{background: h.color}"></span>
                <strong>{{ h.name }}</strong>
              </div>
            </td>
            <td class="dim">{{ h.jockey }}</td>
            <td>
              <div class="bar-cell">
                <div class="bar-track">
                  <div class="bar-fill" :style="{width: h.condition+'%', background: condColor(h.condition)}"></div>
                </div>
                <span class="bar-num">{{ h.condition }}</span>
              </div>
            </td>
            <td><span class="tag" :class="condLabel(h.condition).cls">{{ condLabel(h.condition).text }}</span></td>
            <td>
              <div class="race-chips">
                <span v-for="r in horseRaces(h.id)" :key="r.index" class="r-chip">R{{ r.index+1 }}</span>
              </div>
            </td>
            <td>
              <span v-if="horseRaces(h.id).length > 1" class="fatigue-txt">
                -{{ (horseRaces(h.id).length-1)*8 }} PT
              </span>
              <span v-else class="dim">None</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRaceStore } from '../stores/raceStore'
import { conditionLabel } from '../utils/constants'

const store = useRaceStore()
const condLabel = conditionLabel

const stats = computed(() => [
  { val: store.horses.length, label: 'Total Runners' },
  { val: store.horses.filter(h=>h.condition>=80).length, label: 'In Peak Form', color:'var(--green)' },
  { val: Math.round(store.horses.reduce((s,h)=>s+h.condition,0)/store.horses.length), label: 'Field Average', color:'var(--amber)' },
  { val: 6, label: 'Carded Events' },
])

function condColor(c) {
  if (c>=80) return 'var(--green)'; if (c>=60) return 'var(--amber)'; if (c>=40) return '#C87E4A'; return 'var(--red)'
}
function horseRaces(id) {
  return store.schedule.filter(r => r.horses.some(h=>h.id===id))
}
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

h2 { 
  font-family: var(--font-head); 
  font-size: 32px; 
  font-weight: 700; 
  color: var(--text);
}

.dim { color: var(--text-dim); margin-top: 4px; }

.stats { 
  display: grid; 
  grid-template-columns: repeat(4, 1fr); 
  gap: 16px; 
}

.stat-box { 
  border-left: 2px solid var(--border2);
  padding: 8px 16px; 
  display: flex; 
  flex-direction: column; 
  gap: 4px; 
}

.sb-val { 
  font-family: var(--font-head); 
  font-size: 32px; 
  font-weight: 700; 
  line-height: 1;
  color: var(--text);
}

.sb-lbl { 
  font-size: 11px; 
  color: var(--text-muted); 
  text-transform: uppercase; 
  letter-spacing: 0.1em; 
  font-weight: 600;
}

.tbl-card { padding: 0; overflow: hidden; }

table { width: 100%; border-collapse: collapse; font-size: 13px; }

thead { border-bottom: 2px solid var(--border); background: var(--bg); }

th { 
  padding: 16px 20px; 
  text-align: left; 
  font-family: var(--font); 
  font-size: 11px; 
  font-weight: 600; 
  color: var(--text-dim); 
  text-transform: uppercase; 
  letter-spacing: 0.05em; 
}

td { padding: 12px 20px; border-bottom: 1px solid var(--border); vertical-align: middle; }
tr:last-child td { border-bottom: none; }
tr:hover td { background: var(--bg3); }

.num-badge { 
  width: 28px; height: 28px; border-radius: 2px; 
  display: flex; align-items: center; justify-content: center; 
  font-family: var(--font-num); font-weight: 600; font-size: 12px; color: #fff; 
}

.name-cell { display: flex; align-items: center; gap: 12px; }
.name-cell strong { font-family: var(--font-head); font-size: 15px; font-weight: 600; letter-spacing: 0.02em;}
.pip { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

.bar-cell { display: flex; align-items: center; gap: 12px; }
.bar-track { flex: 1; max-width: 100px; height: 4px; background: var(--border); border-radius: 2px; }
.bar-fill { height: 100%; border-radius: 2px; }
.bar-num { font-family: var(--font-num); font-size: 13px; font-weight: 600; min-width: 28px; text-align: right; }

.race-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.r-chip { 
  background: var(--bg); border: 1px solid var(--border2); 
  color: var(--text); border-radius: 2px; font-family: var(--font-num); 
  font-size: 11px; padding: 2px 6px; 
}

.fatigue-txt { font-family: var(--font-num); font-size: 13px; color: var(--red); font-weight: 600; }
</style>