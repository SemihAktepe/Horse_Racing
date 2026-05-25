<template>
  <div class="app">
    <header class="header">
      <button class="logo" @click="store.page='home'">
        <span class="logo-text">RACE<span class="logo-sub">DAY</span></span>
      </button>

      <nav class="steps" v-if="store.generated">
        <button
          v-for="s in STEPS" :key="s.key"
          class="step-btn"
          :class="{ active: store.page === s.key, done: isDone(s.key) }"
          @click="store.page = s.key"
        >
          <span class="step-n">{{ s.n }}</span>
          <span>{{ s.label }}</span>
        </button>
      </nav>

      <div class="header-right">
        <div class="purse-chip" v-if="store.generated">
          <span class="pc-label">Available Balance</span>
          <span class="pc-val">£{{ store.purse.toLocaleString() }}</span>
        </div>
        <button class="btn btn-outline btn-sm" @click="doGenerate" v-if="!store.racing">
          {{ store.generated ? 'REGENERATE CARD' : 'GENERATE CARD' }}
        </button>
      </div>
    </header>

    <main class="main-content">
      <HomePage    v-if="store.page==='home'"    />
      <HorsesPage  v-if="store.page==='horses'"  />
      <BettingPage v-if="store.page==='betting'" />
      <RacingPage  v-if="store.page==='racing'"  />
    </main>
  </div>
</template>

<script setup>
import { useRaceStore } from './stores/raceStore'
import HomePage    from './views/HomePage.vue'
import HorsesPage  from './views/HorsesPage.vue'
import BettingPage from './views/BettingPage.vue'
import RacingPage  from './views/RacingPage.vue'

const store = useRaceStore()

const STEPS = [
  { key: 'horses',  n: 'I.',    label: 'The Runners'  },
  { key: 'betting', n: 'II.',   label: 'Betting Slip' },
  { key: 'racing',  n: 'III.',  label: 'Track Live'   },
]

function isDone(k) {
  if (k === 'horses')  return store.generated
  if (k === 'betting') return store.couponEntries.some(e => e.stake > 0)
  if (k === 'racing')  return store.allDone
}

function doGenerate() {
  store.generate()
  store.page = 'horses'
}
</script>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  height: 70px;
  display: flex;
  align-items: center;
  padding: 0 32px;
  background: var(--header-bg);
  border-bottom: 4px solid var(--green);
  position: sticky;
  top: 0;
  z-index: 200;
  box-shadow: var(--shadow-md);
}

.logo {
  display: flex;
  align-items: center;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0 32px 0 0;
  border-right: 1px solid rgba(255,255,255,0.1);
  margin-right: 32px;
}
.logo-text {
  font-family: var(--font-head);
  font-size: 26px;
  font-weight: 700;
  color: var(--header-text);
  letter-spacing: 0.1em;
}
.logo-sub {
  color: #BDB8A6;
  font-weight: 400;
  font-style: italic;
}

.steps {
  display: flex;
  gap: 16px;
  flex: 1;
}

.step-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: transparent;
  color: #8C968F;
  font-family: var(--font-head);
  font-size: 15px;
  letter-spacing: 0.05em;
  border: none;
  border-bottom: 2px solid transparent;
  transition: all 0.2s ease;
}
.step-btn:hover { color: var(--header-text); }
.step-btn.active {
  color: var(--header-text);
  border-bottom-color: var(--amber);
}
.step-btn.done { color: #A0ABA4; }
.step-n {
  font-weight: 700;
  font-family: var(--font-num);
  font-size: 12px;
  opacity: 0.7;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-left: auto;
}

.purse-chip {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.pc-label {
  font-size: 10px;
  color: #A0ABA4;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}
.pc-val {
  font-family: var(--font-head);
  font-size: 22px;
  font-weight: 700;
  color: var(--amber);
}

.header-right .btn-outline {
  color: var(--header-text);
  border-color: rgba(255,255,255,0.3);
}
.header-right .btn-outline:hover {
  background: rgba(255,255,255,0.1);
  border-color: var(--header-text);
}

.main-content { flex: 1; }
</style>
