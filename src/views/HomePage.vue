<template>
  <div class="home">
    <div class="hero">
      <p class="hero-eyebrow">EST. 2026</p>
      <h1>RACE<span class="title-sub">DAY</span></h1>
      <p class="hero-sub">
        Twenty runners. Six prestigious races.<br>
        Construct your card, place your wagers, and observe the track live.
      </p>
      <button class="btn btn-xl btn-primary" @click="go">
        ENTER THE CLUB
      </button>
    </div>

    <div class="how">
      <div class="how-step">
        <div class="hs-num">I.</div>
        <h3>The Runners</h3>
        <p>Analyze 20 horses with varying conditions. Multi-race entries accumulate natural fatigue over the course of the day.</p>
      </div>
      <div class="how-step">
        <div class="hs-num">II.</div>
        <h3>The Wagering</h3>
        <p>Place traditional Win, Place, or Each-Way stakes across the card. Manage your balance carefully.</p>
      </div>
      <div class="how-step">
        <div class="hs-num">III.</div>
        <h3>The Track</h3>
        <p>Watch the events unfold live. Results and payouts are settled officially as they cross the post.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRaceStore } from '../stores/raceStore'

const store = useRaceStore()

function go() {
  store.generate()
  store.page = 'horses'
}
</script>

<style scoped>
.home {
  max-width: 900px;
  margin: 0 auto;
  padding: 80px 24px 60px;
  display: flex;
  flex-direction: column;
  gap: 80px;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 20px;
  border-bottom: 1px solid var(--border);
  padding-bottom: 60px;
}

.hero-eyebrow {
  font-family: var(--font-num);
  font-size: 12px;
  color: var(--text-muted);
  letter-spacing: 0.3em;
}

h1 {
  font-family: var(--font-head);
  font-size: 80px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.05em;
  color: var(--text);
}
.title-sub {
  font-weight: 400;
  font-style: italic;
  color: var(--green);
}

.hero-sub {
  color: var(--text-dim);
  font-size: 18px;
  line-height: 1.8;
  max-width: 600px;
}

.how {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
}

.how-step {
  display: flex;
  flex-direction: column;
  gap: 16px;
  text-align: center;
  align-items: center;
}

.hs-num {
  font-family: var(--font-head);
  font-size: 32px;
  color: var(--amber);
  font-style: italic;
  border-bottom: 1px solid var(--border);
  padding-bottom: 8px;
  width: 40px;
}

.how-step h3 {
  font-family: var(--font-head);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--text);
  text-transform: uppercase;
}

.how-step p {
  font-size: 14px;
  color: var(--text-dim);
  line-height: 1.6;
}
</style>
