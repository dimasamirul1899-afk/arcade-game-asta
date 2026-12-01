// EMBERFALL — tuning constants. One place for every number the game
// balances on, so a wave can be re-tuned without touching the logic.
export const CONFIG = {
  // Canvas playfield (internal resolution; CSS scales it to the window).
  width: 960,
  height: 600,
  groundY: 552,

  // The keeper (player) at the bottom of the garden.
  keeper: {
    width: 84,
    height: 26,
    y: 528,
    speed: 560, // pixels per second
    startLives: 3,
  },

  // Falling things.
  ember: {
    radius: 11,
    baseFall: 130, // px/s at wave 1
    fallPerWave: 26,
    points: 10,
    spawnEvery: 0.62, // seconds at wave 1
    spawnFasterPerWave: 0.045, // seconds shaved off each wave
    minSpawnEvery: 0.22,
  },
  cinder: {
    radius: 13,
    baseFall: 170,
    fallPerWave: 30,
    // Chance a spawn is a cinder instead of an ember (grows per wave).
    baseChance: 0.16,
    chancePerWave: 0.035,
    maxChance: 0.42,
  },
  firefly: {
    radius: 10,
    fall: 95,
    points: 50,
    // One golden firefly every N seconds on average.
    spawnEvery: 9,
    drift: 60, // sideways sine drift, px/s
  },

  // Waves.
  wave: {
    catchesToAdvance: 18, // embers caught before the next wave
    bonusPerWave: 25, // points times the wave just cleared
    bannerSeconds: 1.8,
  },

  // Combo: consecutive ember catches without one hitting the ground.
  combo: {
    step: 4, // catches per multiplier step
    maxMultiplier: 5,
  },

  // Feel.
  hitGraceSeconds: 1.2, // invulnerable after a cinder hit
  shakeOnHit: 9, // px of screen shake
  particleBurst: 14,
};

// The three on-screen phases of a run.
export const PHASE = Object.freeze({
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  OVER: 'over',
});
