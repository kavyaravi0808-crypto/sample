(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Canvas & DOM References
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const crystalsPillEl = document.getElementById("crystalsPill");
  const crystalsEl = document.getElementById("crystals");
  const pointsPillEl = document.getElementById("pointsPill");
  const pointsEl = document.getElementById("points");
  const livesEl = document.getElementById("lives");
  const timerPillEl = document.getElementById("timerPill");
  const timerEl = document.getElementById("timer");
  const energyPillEl = document.getElementById("energyPill");
  const energyEl = document.getElementById("energy");
  const energyBarEl = document.getElementById("energyBar");
  const levelTagEl = document.getElementById("levelTag");
  const startOverlay = document.getElementById("startOverlay");
  const startButton = document.getElementById("startButton");
  const levelSelectButton = document.getElementById("levelSelectButton");
  const levelSelectOverlay = document.getElementById("levelSelectOverlay");
  const levelGridEl = document.getElementById("levelGrid");
  const backToMenuButton = document.getElementById("backToMenuButton");
  const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  const completeCardEl = document.getElementById("completeCard");
  const completeEyebrowEl = document.getElementById("completeEyebrow");
  const completeTitleEl = document.getElementById("completeTitle");
  const completeMessageEl = document.getElementById("completeMessage");
  const completeScoreEl = document.getElementById("completeScore");
  const completeFairiesEl = document.getElementById("completeFairies");
  const completeLevelsEl = document.getElementById("completeLevels");
  const nextLevelButton = document.getElementById("nextLevelButton");
  const completeMenuButton = document.getElementById("completeMenuButton");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const gameOverMessageEl = document.getElementById("gameOverMessage");
  const gameOverScoreEl = document.getElementById("gameOverScore");
  const gameOverFairiesEl = document.getElementById("gameOverFairies");
  const gameOverLevelsEl = document.getElementById("gameOverLevels");
  const retryButton = document.getElementById("retryButton");
  const gameOverMenuButton = document.getElementById("gameOverMenuButton");
  const pauseButton = document.getElementById("pauseButton");
  const restartButton = document.getElementById("restartButton");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeButton = document.getElementById("resumeButton");
  const pauseRestartButton = document.getElementById("pauseRestartButton");
  const soundToggleBtn = document.getElementById("soundToggle");
  const soundIconEl = document.getElementById("soundIcon");
  const soundLabelEl = document.getElementById("soundLabel");

  // ---------------------------------------------------------------------------
  // Web Audio Synthesizer (Fantasy Music & SFX)
  // ---------------------------------------------------------------------------
  const audio = {
    ctx: null,
    enabled: true,
    musicTimer: null,
    step: 0,
    lastMoveSfx: 0,
  };

  function ensureAudio() {
    if (!audio.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audio.ctx = new AudioCtx();
      }
    }
    if (audio.ctx && audio.ctx.state === "suspended") {
      audio.ctx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, delay = 0) {
    if (!audio.enabled || !audio.ctx) return;
    const now = audio.ctx.currentTime + delay;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    move() {
      const now = performance.now();
      if (now - audio.lastMoveSfx < 260) return;
      audio.lastMoveSfx = now;
      playTone(520 + Math.random() * 60, 0.09, "sine", 0.018);
    },
    crystal() {
      playTone(880, 0.22, "triangle", 0.07, 0);
      playTone(1174.66, 0.26, "sine", 0.06, 0.07);
      playTone(1567.98, 0.32, "sine", 0.05, 0.14);
    },
    switchOn() {
      playTone(392, 0.35, "triangle", 0.08, 0);
      playTone(493.88, 0.38, "triangle", 0.07, 0.06);
      playTone(587.33, 0.45, "sine", 0.07, 0.12);
    },
    rescue() {
      playTone(523.25, 0.25, "sine", 0.08, 0);
      playTone(659.25, 0.25, "sine", 0.08, 0.09);
      playTone(783.99, 0.3, "sine", 0.08, 0.18);
      playTone(1046.5, 0.42, "triangle", 0.08, 0.27);
    },
    levelComplete() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        playTone(n, 0.42, "triangle", 0.08, i * 0.11);
      });
    },
  };

  function startMusic() {
    if (audio.musicTimer || !audio.enabled) return;
    const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
    audio.musicTimer = setInterval(() => {
      if (!audio.enabled || !audio.ctx || audio.ctx.state !== "running") return;
      const freq = notes[audio.step % notes.length];
      playTone(freq, 0.9, "sine", 0.024, 0);
      if (audio.step % 2 === 0) {
        playTone(freq * 1.5, 1.1, "triangle", 0.012, 0.12);
      }
      audio.step += 1;
    }, 620);
  }

  function stopMusic() {
    if (audio.musicTimer) {
      clearInterval(audio.musicTimer);
      audio.musicTimer = null;
    }
  }

  function toggleSound() {
    audio.enabled = !audio.enabled;
    soundToggleBtn.setAttribute("aria-pressed", String(audio.enabled));
    soundToggleBtn.classList.toggle("is-muted", !audio.enabled);
    soundIconEl.textContent = audio.enabled ? "🔊" : "🔇";
    soundLabelEl.textContent = audio.enabled ? "Sound On" : "Sound Off";

    if (audio.enabled) {
      ensureAudio();
      startMusic();
    } else {
      stopMusic();
    }
  }

  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const TILE_SIZE = 60; // 16 x 9 tiles = 960 x 540
  const MAX_DELTA_TIME = 0.05;

  const LEVELS = [
    {
      name: "Level 1: Enchanted Forest",
      eyebrow: "Enchanted Forest Cleared",
      theme: "forest",
      start: { col: 1, row: 1 },
      goal: { col: 14, row: 7 },
      fairies: [
        { col: 7, row: 3, color: "#ff9ed2", wing: "rgba(255, 200, 232, 0.78)" },
      ],
      switches: [],
      barriers: [],
      layout: [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
        [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
        [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
    },
    {
      name: "Level 2: Magical Switches",
      eyebrow: "Magical Switches Cleared",
      theme: "forest",
      timeLimit: 75, // seconds
      maxEnergy: 100,
      moveEnergyDrain: 2.2, // per second while moving
      switchEnergyCost: 8, // per switch activated
      start: { col: 1, row: 1 },
      goal: { col: 14, row: 7 },
      fairies: [
        { col: 5, row: 1, color: "#7ef9c8", wing: "rgba(182, 255, 232, 0.78)" },
        { col: 10, row: 5, color: "#c59bff", wing: "rgba(222, 204, 255, 0.78)" },
      ],
      switches: [
        { id: "aqua", col: 3, row: 7, color: "#7ef9c8" },
        { id: "gold", col: 8, row: 3, color: "#ffe08a" },
        { id: "rose", col: 12, row: 3, color: "#ff9ed2" },
      ],
      barriers: [
        { id: "aqua", col: 6, row: 7, color: "#7ef9c8" },
        { id: "gold", col: 10, row: 1, color: "#ffe08a" },
        { id: "rose", col: 14, row: 6, color: "#ff9ed2" },
      ],
      layout: [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1],
        [1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1],
        [1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
        [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
    },
    {
      name: "Level 3: Crystal Cave",
      eyebrow: "Crystal Cave Conquered",
      theme: "cave",
      timeLimit: 90,
      maxEnergy: 120,
      moveEnergyDrain: 2.0,
      switchEnergyCost: 8,
      start: { col: 1, row: 7 },
      goal: { col: 14, row: 1 },
      fairies: [
        { col: 3, row: 1, color: "#6ef3ff", wing: "rgba(182, 248, 255, 0.8)" },
        { col: 8, row: 4, color: "#ff9ed2", wing: "rgba(255, 200, 232, 0.8)" },
        { col: 13, row: 6, color: "#c59bff", wing: "rgba(222, 204, 255, 0.8)" },
      ],
      switches: [
        { id: "cyan", col: 5, row: 7, color: "#6ef3ff" },
        { id: "violet", col: 10, row: 2, color: "#c59bff" },
      ],
      barriers: [
        { id: "cyan", col: 7, row: 1, color: "#6ef3ff" },
        { id: "violet", col: 13, row: 1, color: "#c59bff" },
      ],
      obstacles: [
        {
          color: "#ff6b9d",
          radius: 14,
          speed: 115,
          path: [
            { col: 1, row: 1 },
            { col: 1, row: 5 },
          ],
        },
        {
          color: "#ffb347",
          radius: 14,
          speed: 130,
          path: [
            { col: 7, row: 3 },
            { col: 14, row: 3 },
          ],
        },
        {
          color: "#ff5e7e",
          radius: 14,
          speed: 110,
          path: [
            { col: 10, row: 5 },
            { col: 14, row: 5 },
          ],
        },
      ],
      crystals: [
        { col: 2, row: 7, color: "#6ef3ff" },
        { col: 5, row: 2, color: "#ffe08a" },
        { col: 7, row: 6, color: "#c59bff" },
        { col: 11, row: 7, color: "#7ef9c8" },
        { col: 14, row: 4, color: "#ff9ed2" },
      ],
      layout: [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1],
        [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
    },
    {
      name: "Level 4: Fairy Kingdom",
      eyebrow: "Fairy Kingdom Saved",
      theme: "kingdom",
      timeLimit: 100,
      maxEnergy: 130,
      moveEnergyDrain: 2.0,
      switchEnergyCost: 8,
      start: { col: 1, row: 1 },
      goal: { col: 14, row: 7 },
      fairies: [
        { col: 7, row: 1, color: "#ffe08a", wing: "rgba(255, 240, 180, 0.8)" },
        { col: 2, row: 7, color: "#7ef9c8", wing: "rgba(182, 255, 232, 0.8)" },
        { col: 13, row: 2, color: "#ff9ed2", wing: "rgba(255, 200, 232, 0.8)" },
        { col: 12, row: 5, color: "#6ef3ff", wing: "rgba(182, 248, 255, 0.8)" },
      ],
      switches: [
        { id: "aqua", col: 1, row: 5, color: "#6ef3ff" },
        { id: "gold", col: 5, row: 5, color: "#ffe08a" },
        { id: "rose", col: 10, row: 1, color: "#ff9ed2" },
      ],
      barriers: [
        { id: "aqua", col: 6, row: 3, color: "#6ef3ff" },
        { id: "gold", col: 9, row: 5, color: "#ffe08a" },
        { id: "rose", col: 14, row: 6, color: "#ff9ed2" },
      ],
      obstacles: [
        {
          color: "#ff6b9d",
          radius: 14,
          speed: 135,
          path: [
            { col: 3, row: 1 },
            { col: 3, row: 7 },
          ],
        },
        {
          color: "#c59bff",
          radius: 14,
          speed: 140,
          path: [
            { col: 6, row: 3 },
            { col: 12, row: 3 },
          ],
        },
        {
          color: "#ffb347",
          radius: 14,
          speed: 125,
          path: [
            { col: 10, row: 7 },
            { col: 13, row: 7 },
          ],
        },
      ],
      crystals: [
        { col: 4, row: 1, color: "#6ef3ff" },
        { col: 1, row: 5, color: "#ffe08a" },
        { col: 8, row: 3, color: "#c59bff" },
        { col: 12, row: 5, color: "#7ef9c8" },
        { col: 14, row: 1, color: "#ff9ed2" },
      ],
      layout: [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1],
        [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1],
        [1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
    },
  ];

  let currentLevelIndex = 0;
  let unlockedMaxLevel = 0;
  const completedLevels = new Set();
  let START_TILE = LEVELS[0].start;
  let GOAL_TILE = LEVELS[0].goal;
  let FAIRY_SPAWNS = LEVELS[0].fairies;
  let MAZE_LAYOUT = LEVELS[0].layout;

  // ---------------------------------------------------------------------------
  // Game State & Entities
  // ---------------------------------------------------------------------------
  let state = null;
  let player = null;
  let fairies = [];
  let switches = [];
  let barriers = [];
  let obstacles = [];
  let crystals = [];
  let effects = [];
  let fireflies = [];
  let animationFrameId = null;

  const keys = new Set();

  // ---------------------------------------------------------------------------
  // Setup & Initialization
  // ---------------------------------------------------------------------------
  function setupCanvas(width, height) {
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = true;
  }

  function createInitialState() {
    return {
      mode: "title", // "title" | "playing" | "paused" | "complete" | "gameover"
      score: 0,
      totalFairiesRescued: 0,
      levelsCompletedCount: 0,
      points: 0,
      levelStartPoints: 0,
      levelCompleted: false,
      crystalsCollected: 0,
      lives: 3,
      timeLeft: null,
      energy: null,
      elapsed: 0,
      lastTimestamp: 0,
    };
  }

  function createPlayer() {
    return {
      x: (START_TILE.col + 0.5) * TILE_SIZE,
      y: (START_TILE.row + 0.5) * TILE_SIZE,
      vx: 0,
      vy: 0,
      radius: 15,
      maxSpeed: 230,
      acceleration: 1450,
      friction: 11,
      facingX: 1,
      trail: [],
    };
  }

  function createFairies() {
    return FAIRY_SPAWNS.map((spawn, index) => ({
      id: index,
      x: (spawn.col + 0.5) * TILE_SIZE,
      y: (spawn.row + 0.5) * TILE_SIZE,
      color: spawn.color,
      wingColor: spawn.wing,
      status: "trapped", // "trapped" | "following" | "rescued"
      phase: index * 1.4,
    }));
  }

  function createSwitches(defs) {
    return (defs || []).map((s) => ({
      ...s,
      activated: false,
      glow: 0,
    }));
  }

  function createBarriers(defs) {
    return (defs || []).map((b) => ({
      ...b,
      open: false,
      openProgress: 0, // 0 = closed, 1 = fully open
    }));
  }

  function createObstacles(defs) {
    return (defs || []).map((o, i) => {
      const start = o.path[0];
      return {
        color: o.color,
        radius: o.radius || 14,
        speed: o.speed || 110,
        path: o.path.map((pt) => ({
          x: (pt.col + 0.5) * TILE_SIZE,
          y: (pt.row + 0.5) * TILE_SIZE,
        })),
        x: (start.col + 0.5) * TILE_SIZE,
        y: (start.row + 0.5) * TILE_SIZE,
        targetIndex: 1,
        dir: 1,
        phase: i * 1.3,
      };
    });
  }

  function createCrystals(defs) {
    return (defs || []).map((c, i) => ({
      x: (c.col + 0.5) * TILE_SIZE,
      y: (c.row + 0.5) * TILE_SIZE,
      color: c.color,
      collected: false,
      phase: i * 1.1,
    }));
  }

  function createFireflies(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: (i * 97) % CANVAS_WIDTH,
      y: (i * 61) % CANVAS_HEIGHT,
      radius: 1.4 + (i % 3) * 0.8,
      speedX: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 4),
      phase: i * 0.8,
    }));
  }

  function initGame() {
    setupCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
    state = createInitialState();
    player = createPlayer();
    fairies = createFairies();
    switches = createSwitches(LEVELS[0].switches);
    barriers = createBarriers(LEVELS[0].barriers);
    obstacles = createObstacles(LEVELS[0].obstacles);
    crystals = createCrystals(LEVELS[0].crystals);
    effects = [];
    fireflies = createFireflies(28);

    bindEvents();
    updateHUD();

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
    }
    animationFrameId = requestAnimationFrame(gameLoop);
  }

  // ---------------------------------------------------------------------------
  // Input & UI Controls
  // ---------------------------------------------------------------------------
  function loadLevel(index, resetTotalScore = false) {
    currentLevelIndex = index;
    const level = LEVELS[currentLevelIndex];
    START_TILE = level.start;
    GOAL_TILE = level.goal;
    FAIRY_SPAWNS = level.fairies;
    MAZE_LAYOUT = level.layout;

    state.score = 0;
    state.levelCompleted = false;
    if (resetTotalScore) {
      state.points = 0;
      state.totalFairiesRescued = 0;
      state.levelsCompletedCount = 0;
    }
    state.levelStartPoints = state.points;
    state.crystalsCollected = 0;
    state.lives = 3;
    state.timeLeft = typeof level.timeLimit === "number" ? level.timeLimit : null;
    state.energy = typeof level.maxEnergy === "number" ? level.maxEnergy : null;
    player = createPlayer();
    fairies = createFairies();
    switches = createSwitches(level.switches);
    barriers = createBarriers(level.barriers);
    obstacles = createObstacles(level.obstacles);
    crystals = createCrystals(level.crystals);
    effects = [];
    levelTagEl.textContent = level.name;
    updateHUD();
  }

  function retryLevel() {
    // Restore score to the start of this level to prevent duplicate points on retry
    state.points = state.levelStartPoints;
    loadLevel(currentLevelIndex, false);
    state.mode = "playing";
    gameOverOverlay.classList.add("is-hidden");
  }

  function triggerGameOver(reason) {
    state.mode = "gameover";
    gameOverMessageEl.textContent = reason;
    gameOverScoreEl.textContent = String(state.points);
    gameOverFairiesEl.textContent = String(state.totalFairiesRescued + state.score);
    gameOverLevelsEl.textContent = `${state.levelsCompletedCount} / ${LEVELS.length}`;
    gameOverOverlay.classList.remove("is-hidden");
  }

  function renderLevelSelect() {
    levelGridEl.innerHTML = "";
    LEVELS.forEach((level, idx) => {
      const isUnlocked = idx <= unlockedMaxLevel;
      const isDone = completedLevels.has(idx);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-card" + (isDone ? " is-completed" : "");
      btn.disabled = !isUnlocked;

      const title = document.createElement("span");
      title.className = "level-card-title";
      title.textContent = level.name;

      const status = document.createElement("span");
      status.className = "level-card-status";
      status.textContent = isDone
        ? "✓ Completed"
        : isUnlocked
          ? "▶ Unlocked"
          : "🔒 Locked";

      btn.appendChild(title);
      btn.appendChild(status);
      if (isUnlocked) {
        btn.addEventListener("click", () => {
          ensureAudio();
          startMusic();
          loadLevel(idx, idx === 0);
          state.mode = "playing";
          levelSelectOverlay.classList.add("is-hidden");
          startOverlay.classList.add("is-hidden");
        });
      }
      levelGridEl.appendChild(btn);
    });
  }

  function openLevelSelect() {
    renderLevelSelect();
    startOverlay.classList.add("is-hidden");
    levelSelectOverlay.classList.remove("is-hidden");
  }

  function closeLevelSelect() {
    levelSelectOverlay.classList.add("is-hidden");
    startOverlay.classList.remove("is-hidden");
  }

  function returnToMainMenu() {
    state.mode = "title";
    keys.clear();
    completeCardEl.classList.remove("is-grand-victory");
    levelCompleteOverlay.classList.add("is-hidden");
    levelSelectOverlay.classList.add("is-hidden");
    gameOverOverlay.classList.add("is-hidden");
    pauseOverlay.classList.add("is-hidden");
    startOverlay.classList.remove("is-hidden");
    loadLevel(0, true);
  }

  function advanceToNextLevel() {
    const hasNext = currentLevelIndex + 1 < LEVELS.length;
    const targetIndex = hasNext ? currentLevelIndex + 1 : 0;
    loadLevel(targetIndex, !hasNext);
    state.mode = "playing";
    levelCompleteOverlay.classList.add("is-hidden");
  }

  function pauseGame() {
    if (state.mode !== "playing") return;
    state.mode = "paused";
    keys.clear();
    pauseOverlay.classList.remove("is-hidden");
  }

  function resumeGame() {
    if (state.mode !== "paused") return;
    state.mode = "playing";
    state.lastTimestamp = 0; // Prevent dt jump after resuming
    pauseOverlay.classList.add("is-hidden");
  }

  function restartCurrentLevel() {
    if (state.mode === "title") return;
    state.points = state.levelStartPoints;
    loadLevel(currentLevelIndex, false);
    state.mode = "playing";
    state.lastTimestamp = 0;
    pauseOverlay.classList.add("is-hidden");
    gameOverOverlay.classList.add("is-hidden");
    levelCompleteOverlay.classList.add("is-hidden");
  }

  function bindEvents() {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", () => keys.clear());
    startButton.addEventListener("click", startGame);
    levelSelectButton.addEventListener("click", openLevelSelect);
    backToMenuButton.addEventListener("click", closeLevelSelect);
    nextLevelButton.addEventListener("click", advanceToNextLevel);
    completeMenuButton.addEventListener("click", returnToMainMenu);
    retryButton.addEventListener("click", retryLevel);
    gameOverMenuButton.addEventListener("click", returnToMainMenu);
    pauseButton.addEventListener("click", pauseGame);
    restartButton.addEventListener("click", restartCurrentLevel);
    resumeButton.addEventListener("click", resumeGame);
    pauseRestartButton.addEventListener("click", restartCurrentLevel);
    soundToggleBtn.addEventListener("click", toggleSound);
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);

    if (key === "p" || key === "escape") {
      if (state.mode === "playing") pauseGame();
      else if (state.mode === "paused") resumeGame();
      return;
    }

    if (key === "enter") {
      if (state.mode === "title") {
        startGame();
      } else if (state.mode === "complete") {
        advanceToNextLevel();
      } else if (state.mode === "gameover") {
        retryLevel();
      }
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function startGame() {
    ensureAudio();
    startMusic();
    loadLevel(0, true);
    state.mode = "playing";
    startOverlay.classList.add("is-hidden");
    levelCompleteOverlay.classList.add("is-hidden");
    gameOverOverlay.classList.add("is-hidden");
  }

  function updateHUD() {
    scoreEl.textContent = `${state.score} / ${fairies.length}`;
    livesEl.textContent = String(state.lives);

    if (state.timeLeft !== null) {
      timerPillEl.hidden = false;
      const secs = Math.max(0, Math.ceil(state.timeLeft));
      timerEl.textContent = `${secs}s`;
      timerPillEl.classList.toggle("is-low", secs <= 15);
    } else {
      timerPillEl.hidden = true;
      timerPillEl.classList.remove("is-low");
    }

    if (state.energy !== null) {
      energyPillEl.hidden = false;
      const maxEnergy = LEVELS[currentLevelIndex].maxEnergy || 100;
      const pct = Math.max(0, Math.min(100, (state.energy / maxEnergy) * 100));
      energyEl.textContent = String(Math.max(0, Math.round(state.energy)));
      energyBarEl.style.width = `${pct}%`;
      energyBarEl.classList.toggle("is-medium", pct <= 55 && pct > 25);
      energyBarEl.classList.toggle("is-low", pct <= 25);
      energyPillEl.classList.toggle("is-low", pct <= 25);
    } else {
      energyPillEl.hidden = true;
      energyPillEl.classList.remove("is-low");
    }

    pointsPillEl.hidden = false;
    pointsEl.textContent = String(state.points);

    if (crystals.length > 0) {
      crystalsPillEl.hidden = false;
      crystalsEl.textContent = `${state.crystalsCollected} / ${crystals.length}`;
    } else {
      crystalsPillEl.hidden = true;
    }
  }

  // ---------------------------------------------------------------------------
  // Maze Collision Helpers
  // ---------------------------------------------------------------------------
  function isWallTile(col, row) {
    if (
      row < 0 ||
      row >= MAZE_LAYOUT.length ||
      col < 0 ||
      col >= MAZE_LAYOUT[0].length
    ) {
      return true;
    }
    if (MAZE_LAYOUT[row][col] === 1) {
      return true;
    }
    // Block movement through any closed magical barrier
    return barriers.some((b) => !b.open && b.col === col && b.row === row);
  }

  function collidesWithMaze(x, y, radius) {
    // Check the 4 corners around the circular player hitbox for clean sliding
    const left = Math.floor((x - radius) / TILE_SIZE);
    const right = Math.floor((x + radius) / TILE_SIZE);
    const top = Math.floor((y - radius) / TILE_SIZE);
    const bottom = Math.floor((y + radius) / TILE_SIZE);

    return (
      isWallTile(left, top) ||
      isWallTile(right, top) ||
      isWallTile(left, bottom) ||
      isWallTile(right, bottom)
    );
  }

  // ---------------------------------------------------------------------------
  // Update Logic
  // ---------------------------------------------------------------------------
  function updateFireflies(dt) {
    for (const fly of fireflies) {
      fly.x += fly.speedX * dt;
      fly.y += Math.sin(state.elapsed * 2 + fly.phase) * 12 * dt;

      if (fly.x < -10) fly.x = CANVAS_WIDTH + 10;
      if (fly.x > CANVAS_WIDTH + 10) fly.x = -10;
    }
  }

  function getMovementVector() {
    let dx = 0;
    let dy = 0;

    if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
    if (keys.has("arrowright") || keys.has("d")) dx += 1;
    if (keys.has("arrowup") || keys.has("w")) dy -= 1;
    if (keys.has("arrowdown") || keys.has("s")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    return { dx, dy };
  }

  function clampToCanvas(entity) {
    entity.x = Math.max(entity.radius, Math.min(CANVAS_WIDTH - entity.radius, entity.x));
    entity.y = Math.max(entity.radius, Math.min(CANVAS_HEIGHT - entity.radius, entity.y));
  }

  function updatePlayer(dt) {
    const { dx, dy } = getMovementVector();

    if (dx !== 0 || dy !== 0) {
      player.vx += dx * player.acceleration * dt;
      player.vy += dy * player.acceleration * dt;
      sfx.move();

      if (dx !== 0) {
        player.facingX = dx > 0 ? 1 : -1;
      }

      // Clamp total speed
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > player.maxSpeed) {
        const scale = player.maxSpeed / speed;
        player.vx *= scale;
        player.vy *= scale;
      }
    } else {
      // Smooth damping when keys are released
      const damping = Math.exp(-player.friction * dt);
      player.vx *= damping;
      player.vy *= damping;

      if (Math.abs(player.vx) < 2) player.vx = 0;
      if (Math.abs(player.vy) < 2) player.vy = 0;
    }

    // Axis-separated movement for smooth wall sliding
    const nextX = player.x + player.vx * dt;
    if (!collidesWithMaze(nextX, player.y, player.radius)) {
      player.x = nextX;
    } else {
      player.vx = 0;
    }

    const nextY = player.y + player.vy * dt;
    if (!collidesWithMaze(player.x, nextY, player.radius)) {
      player.y = nextY;
    } else {
      player.vy = 0;
    }

    clampToCanvas(player);

    // Update subtle sparkle trail while moving
    if (Math.hypot(player.vx, player.vy) > 25) {
      player.trail.push({ x: player.x, y: player.y, life: 0.35 });
      if (player.trail.length > 14) {
        player.trail.shift();
      }
    }

    for (let i = player.trail.length - 1; i >= 0; i--) {
      player.trail[i].life -= dt;
      if (player.trail[i].life <= 0) {
        player.trail.splice(i, 1);
      }
    }
  }

  function updateFairies(dt) {
    const portalX = (GOAL_TILE.col + 0.5) * TILE_SIZE;
    const portalY = (GOAL_TILE.row + 0.5) * TILE_SIZE;
    const following = fairies.filter((f) => f.status === "following");

    for (const fairy of fairies) {
      if (fairy.status === "trapped") {
        // Player touches trapped fairy to free her
        const distToPlayer = Math.hypot(player.x - fairy.x, player.y - fairy.y);
        if (distToPlayer < 28) {
          fairy.status = "following";
          following.push(fairy);
        }
      }
    }

    // Smoothly guide following fairies behind the player in a chain
    let leaderX = player.x;
    let leaderY = player.y;

    for (const fairy of following) {
      const dx = leaderX - fairy.x;
      const dy = leaderY - fairy.y;
      const dist = Math.hypot(dx, dy);
      const followGap = 24;

      if (dist > followGap) {
        const pull = Math.min(1, 7.5 * dt);
        fairy.x += ((dx / dist) * (dist - followGap)) * pull;
        fairy.y += ((dy / dist) * (dist - followGap)) * pull;
      }

      leaderX = fairy.x;
      leaderY = fairy.y;

      // Deliver fairy to the rescue portal
      const distToPortal = Math.hypot(portalX - fairy.x, portalY - fairy.y);
      const playerAtPortal = Math.hypot(portalX - player.x, portalY - player.y) < 30;
      if (distToPortal < 32 || playerAtPortal) {
        fairy.status = "rescued";
        state.score += 1;
        state.points += 100;
        spawnCrystalBurst(portalX, portalY, "#ffe08a");
        sfx.rescue();
        updateHUD();

        if (!state.levelCompleted && state.score >= fairies.length) {
          state.levelCompleted = true;
          completedLevels.add(currentLevelIndex);
          if (currentLevelIndex + 1 < LEVELS.length) {
            unlockedMaxLevel = Math.max(unlockedMaxLevel, currentLevelIndex + 1);
          }
          state.points += 250;
          state.totalFairiesRescued += state.score;
          state.levelsCompletedCount += 1;
          sfx.levelComplete();
          updateHUD();

          state.mode = "complete";
          const level = LEVELS[currentLevelIndex];
          const hasNext = currentLevelIndex + 1 < LEVELS.length;

          completeEyebrowEl.textContent = `${level.name} Cleared (+250 Bonus)`;
          completeTitleEl.textContent = hasNext ? "Congratulations!" : "Fairy Kingdom Saved!";
          completeMessageEl.textContent = hasNext
            ? `Ready for ${LEVELS[currentLevelIndex + 1].name}?`
            : "Every fairy across the realm is safe! Celebrate your royal victory!";
          completeScoreEl.textContent = String(state.points);
          completeFairiesEl.textContent = String(state.totalFairiesRescued);
          completeLevelsEl.textContent = `${state.levelsCompletedCount} / ${LEVELS.length}`;
          completeCardEl.classList.toggle("is-grand-victory", !hasNext);
          nextLevelButton.querySelector(".btn-text").textContent = hasNext ? "Next Level" : "Play Again";

          if (!hasNext) {
            const celebrationColors = ["#ffe08a", "#ff9ed2", "#7ef9c8", "#6ef3ff", "#c59bff"];
            for (let i = 0; i < 6; i++) {
              spawnCrystalBurst(
                140 + i * 135,
                140 + (i % 2) * 110,
                celebrationColors[i % celebrationColors.length]
              );
            }
          }
          levelCompleteOverlay.classList.remove("is-hidden");
        }
      }
    }
  }

  function updateSwitchesAndBarriers(dt) {
    for (const sw of switches) {
      const sx = (sw.col + 0.5) * TILE_SIZE;
      const sy = (sw.row + 0.5) * TILE_SIZE;

      if (!sw.activated && Math.hypot(player.x - sx, player.y - sy) < 26) {
        sw.activated = true;
        sfx.switchOn();
        const level = LEVELS[currentLevelIndex];
        if (state.energy !== null && typeof level.switchEnergyCost === "number") {
          state.energy = Math.max(0, state.energy - level.switchEnergyCost);
        }
        for (const barrier of barriers) {
          if (barrier.id === sw.id) {
            barrier.open = true;
          }
        }
      }

      const targetGlow = sw.activated ? 1 : 0;
      sw.glow += (targetGlow - sw.glow) * Math.min(1, 6 * dt);
    }

    for (const barrier of barriers) {
      const targetOpen = barrier.open ? 1 : 0;
      barrier.openProgress += (targetOpen - barrier.openProgress) * Math.min(1, 4.5 * dt);
    }
  }

  function updateResources(dt) {
    const level = LEVELS[currentLevelIndex];
    let changed = false;

    if (state.timeLeft !== null) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      changed = true;
      if (state.timeLeft <= 0) {
        updateHUD();
        triggerGameOver("Time ran out before both fairies reached the rescue portal.");
        return;
      }
    }

    if (state.energy !== null) {
      const moving = Math.hypot(player.vx, player.vy) > 15;
      if (moving && typeof level.moveEnergyDrain === "number") {
        state.energy = Math.max(0, state.energy - level.moveEnergyDrain * dt);
        changed = true;
      }
      if (state.energy <= 0) {
        updateHUD();
        triggerGameOver("Your magical energy was depleted. Conserve your flight and try again!");
        return;
      }
    }

    if (changed) {
      updateHUD();
    }
  }

  function updateObstacles(dt) {
    for (const obs of obstacles) {
      if (obs.path.length < 2) continue;
      const target = obs.path[obs.targetIndex];
      const dx = target.x - obs.x;
      const dy = target.y - obs.y;
      const dist = Math.hypot(dx, dy);
      const step = obs.speed * dt;

      if (dist <= step) {
        obs.x = target.x;
        obs.y = target.y;
        let next = obs.targetIndex + obs.dir;
        if (next >= obs.path.length || next < 0) {
          obs.dir *= -1;
          next = obs.targetIndex + obs.dir;
        }
        obs.targetIndex = next;
      } else {
        obs.x += (dx / dist) * step;
        obs.y += (dy / dist) * step;
      }

      // Check collision with player
      const playerDist = Math.hypot(player.x - obs.x, player.y - obs.y);
      if (playerDist < player.radius + obs.radius - 4) {
        state.lives -= 1;
        updateHUD();

        if (state.lives <= 0) {
          triggerGameOver("You collided with a dark crystal sentinel! Try again.");
          return;
        }

        // Reset player to level start position
        player.x = (START_TILE.col + 0.5) * TILE_SIZE;
        player.y = (START_TILE.row + 0.5) * TILE_SIZE;
        player.vx = 0;
        player.vy = 0;
        player.trail = [];
        return;
      }
    }
  }

  function spawnCrystalBurst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 55 + Math.random() * 55;
      effects.push({
        type: "spark",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 0.55,
        maxLife: 0.55,
      });
    }
    effects.push({
      type: "text",
      x,
      y: y - 8,
      vy: -38,
      text: "+50",
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  function updateCrystals(dt) {
    for (const c of crystals) {
      if (c.collected) continue;
      if (Math.hypot(player.x - c.x, player.y - c.y) < player.radius + 14) {
        c.collected = true;
        state.crystalsCollected += 1;
        state.points += 50;
        spawnCrystalBurst(c.x, c.y, c.color);
        sfx.crystal();
        updateHUD();
      }
    }

    for (let i = effects.length - 1; i >= 0; i--) {
      const fx = effects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        effects.splice(i, 1);
        continue;
      }
      if (fx.type === "spark") {
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        fx.vx *= 0.94;
        fx.vy *= 0.94;
      } else {
        fx.y += fx.vy * dt;
      }
    }
  }

  function update(dt) {
    if (state.mode === "paused") return;

    state.elapsed += dt;
    updateFireflies(dt);

    if (state.mode === "playing") {
      updatePlayer(dt);
      updateSwitchesAndBarriers(dt);
      updateCrystals(dt);
      updateObstacles(dt);
      if (state.mode === "playing") {
        updateFairies(dt);
      }
      if (state.mode === "playing") {
        updateResources(dt);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering Logic
  // ---------------------------------------------------------------------------
  function clearCanvas() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function drawBackground() {
    const theme = LEVELS[currentLevelIndex].theme || "forest";
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);

    if (theme === "cave") {
      sky.addColorStop(0, "#050612");
      sky.addColorStop(0.5, "#120c29");
      sky.addColorStop(1, "#081c2c");
    } else if (theme === "kingdom") {
      sky.addColorStop(0, "#1c1240");
      sky.addColorStop(0.5, "#3d1d54");
      sky.addColorStop(1, "#5e3358");
    } else {
      sky.addColorStop(0, "#0b1230");
      sky.addColorStop(0.5, "#171c42");
      sky.addColorStop(1, "#0d2e38");
    }

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function drawCrystalCluster(cx, cy, color, phase) {
    const pulse = 0.75 + 0.25 * Math.sin(state.elapsed * 2.6 + phase);
    ctx.save();
    ctx.translate(cx, cy);

    // Lightweight translucent glow halo (faster than shadowBlur per frame)
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.2 * pulse;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.8 * pulse;

    // Three jagged crystal shards
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5, 4);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(-2, 5);
    ctx.lineTo(-9, 5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(7, -4);
    ctx.lineTo(10, 5);
    ctx.lineTo(2, 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawMaze() {
    const theme = LEVELS[currentLevelIndex].theme || "forest";
    const isCave = theme === "cave";
    const isKingdom = theme === "kingdom";

    for (let row = 0; row < MAZE_LAYOUT.length; row++) {
      for (let col = 0; col < MAZE_LAYOUT[row].length; col++) {
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;

        if (MAZE_LAYOUT[row][col] === 1) {
          const wallGrad = ctx.createLinearGradient(x, y, x, y + TILE_SIZE);
          if (isKingdom) {
            wallGrad.addColorStop(0, "#68407a");
            wallGrad.addColorStop(1, "#2f1b45");
          } else if (isCave) {
            wallGrad.addColorStop(0, "#291e4a");
            wallGrad.addColorStop(1, "#120d26");
          } else {
            wallGrad.addColorStop(0, "#2f4169");
            wallGrad.addColorStop(1, "#18233d");
          }
          ctx.fillStyle = wallGrad;
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

          // Glowing rim along top edge
          ctx.fillStyle = isKingdom
            ? "rgba(255, 224, 138, 0.52)"
            : isCave
              ? "rgba(110, 243, 255, 0.36)"
              : "rgba(126, 249, 200, 0.34)";
          ctx.fillRect(x + 4, y + 3, TILE_SIZE - 8, 4);

          // Subtle inner border
          ctx.strokeStyle = isKingdom
            ? "rgba(255, 196, 226, 0.42)"
            : isCave
              ? "rgba(197, 155, 255, 0.25)"
              : "rgba(255, 224, 138, 0.18)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2.5, y + 2.5, TILE_SIZE - 5, TILE_SIZE - 5);

          // Glowing royal lantern ornament on select kingdom walls
          if (isKingdom && (row * 5 + col * 3) % 4 === 0) {
            const lanternPulse = 0.75 + 0.25 * Math.sin(state.elapsed * 3.5 + row + col);
            ctx.save();
            ctx.fillStyle = (row + col) % 2 === 0 ? "#ffe08a" : "#ff9ed2";
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 12 * lanternPulse;
            ctx.beginPath();
            ctx.arc(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.52, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Crystal decorations on select cave walls
          if (isCave && (row * 7 + col * 3) % 5 === 0) {
            const crystalColor = (row + col) % 2 === 0 ? "#6ef3ff" : "#c59bff";
            drawCrystalCluster(
              x + TILE_SIZE * 0.5,
              y + TILE_SIZE * 0.52,
              crystalColor,
              row * 0.9 + col * 0.6
            );
          }
        } else {
          // Pathway tiles
          if (isKingdom) {
            ctx.fillStyle =
              (row + col) % 2 === 0
                ? "rgba(255, 232, 244, 0.16)"
                : "rgba(210, 178, 255, 0.12)";
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            // Delicate golden courtyard diamond inlay
            if ((row + col) % 2 === 0) {
              ctx.strokeStyle = "rgba(255, 224, 138, 0.22)";
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(x + TILE_SIZE / 2, y + 18);
              ctx.lineTo(x + TILE_SIZE - 18, y + TILE_SIZE / 2);
              ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE - 18);
              ctx.lineTo(x + 18, y + TILE_SIZE / 2);
              ctx.closePath();
              ctx.stroke();
            }
          } else if (isCave) {
            ctx.fillStyle =
              (row + col) % 2 === 0
                ? "rgba(20, 24, 58, 0.65)"
                : "rgba(14, 18, 44, 0.55)";
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            // Bioluminescent glowing dot along cave pathways
            if ((row * 3 + col * 5) % 3 === 0) {
              ctx.fillStyle =
                (row + col) % 2 === 0
                  ? "rgba(110, 243, 255, 0.16)"
                  : "rgba(197, 155, 255, 0.16)";
              ctx.beginPath();
              ctx.arc(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5, 5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.fillStyle =
              (row + col) % 2 === 0
                ? "rgba(24, 42, 68, 0.55)"
                : "rgba(20, 35, 58, 0.45)";
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            if ((row * 3 + col * 5) % 4 === 0) {
              ctx.fillStyle = "rgba(126, 249, 200, 0.08)";
              ctx.beginPath();
              ctx.arc(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5, 4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }
  }

  function drawStartMarker() {
    const cx = (START_TILE.col + 0.5) * TILE_SIZE;
    const cy = (START_TILE.row + 0.5) * TILE_SIZE;
    const pulse = 1 + Math.sin(state.elapsed * 3) * 0.08;

    ctx.save();
    ctx.strokeStyle = "rgba(126, 249, 200, 0.7)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 20 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(126, 249, 200, 0.14)";
    ctx.fill();

    ctx.fillStyle = "#b8ffe4";
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("START", cx, cy + 26);
    ctx.restore();
  }

  function drawGoalMarker() {
    const cx = (GOAL_TILE.col + 0.5) * TILE_SIZE;
    const cy = (GOAL_TILE.row + 0.5) * TILE_SIZE;
    const isKingdom = LEVELS[currentLevelIndex].theme === "kingdom";
    const pulse = 1 + Math.sin(state.elapsed * 4) * 0.12;

    ctx.save();
    // Grand aura glow
    const glowRadius = (isKingdom ? 36 : 28) * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowRadius);
    glow.addColorStop(0, isKingdom ? "rgba(255, 210, 240, 0.8)" : "rgba(255, 232, 140, 0.65)");
    glow.addColorStop(0.55, "rgba(255, 210, 120, 0.3)");
    glow.addColorStop(1, "rgba(255, 196, 92, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Glowing ring
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = isKingdom ? 3 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, (isKingdom ? 22 : 18) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Extra ornate outer ring & orbiting stars for the Fairy Kingdom grand portal
    if (isKingdom) {
      ctx.strokeStyle = "rgba(255, 158, 210, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const a = state.elapsed * 2.2 + (i * Math.PI) / 2;
        ctx.fillStyle = "#fff9e2";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Fairy diamond emblem
    ctx.fillStyle = "#fff4cf";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffe08a";
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isKingdom ? "PORTAL" : "GOAL", cx, cy + 28);
    ctx.restore();
  }

  function drawFireflies() {
    for (const fly of fireflies) {
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.elapsed * 3 + fly.phase));
      ctx.fillStyle = `rgba(255, 232, 140, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, fly.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayerTrail() {
    for (const spark of player.trail) {
      const alpha = Math.max(0, spark.life / 0.35) * 0.55;
      const r = 2 + (spark.life / 0.35) * 4;
      ctx.fillStyle = `rgba(126, 249, 200, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const hoverOffset = Math.sin(state.elapsed * 6) * 2.5;
    const wingFlap = Math.sin(state.elapsed * 18) * 0.28;
    const x = player.x;
    const y = player.y + hoverOffset;

    ctx.save();
    ctx.translate(x, y);

    // Outer magical aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    aura.addColorStop(0, "rgba(126, 249, 200, 0.45)");
    aura.addColorStop(1, "rgba(126, 249, 200, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering fairy wings
    ctx.fillStyle = "rgba(182, 245, 255, 0.72)";
    ctx.save();
    ctx.rotate(-0.45 + wingFlap);
    ctx.beginPath();
    ctx.ellipse(-11, -3, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.45 - wingFlap);
    ctx.beginPath();
    ctx.ellipse(11, -3, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Fairy cloak / dress silhouette
    ctx.fillStyle = "#c59bff";
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-9, 12);
    ctx.lineTo(9, 12);
    ctx.closePath();
    ctx.fill();

    // Glowing head / core
    ctx.shadowColor = "#ffe08a";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#fff6cf";
    ctx.beginPath();
    ctx.arc(0, -4, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Tiny facing eye accent
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#1b1035";
    ctx.beginPath();
    ctx.arc(player.facingX * 2.5, -4, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFairies() {
    for (const fairy of fairies) {
      if (fairy.status === "rescued") continue;

      const hover = Math.sin(state.elapsed * 5 + fairy.phase) * 3;
      const flap = Math.sin(state.elapsed * 16 + fairy.phase) * 0.3;
      const x = fairy.x;
      const y = fairy.y + hover;

      ctx.save();
      ctx.translate(x, y);

      // Soft fairy aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      aura.addColorStop(0, fairy.wingColor);
      aura.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      // Delicate wings
      ctx.fillStyle = fairy.wingColor;
      ctx.save();
      ctx.rotate(-0.5 + flap);
      ctx.beginPath();
      ctx.ellipse(-9, -2, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(0.5 - flap);
      ctx.beginPath();
      ctx.ellipse(9, -2, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dress / body
      ctx.fillStyle = fairy.color;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(-7, 10);
      ctx.lineTo(7, 10);
      ctx.closePath();
      ctx.fill();

      // Glowing head
      ctx.shadowColor = fairy.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#fff8e6";
      ctx.beginPath();
      ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Translucent crystal cage when still trapped
      if (fairy.status === "trapped") {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255, 224, 138, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 1, 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-6, -13);
        ctx.lineTo(-6, 15);
        ctx.moveTo(6, -13);
        ctx.lineTo(6, 15);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawSwitches() {
    for (const sw of switches) {
      const cx = (sw.col + 0.5) * TILE_SIZE;
      const cy = (sw.row + 0.5) * TILE_SIZE;
      const pulse = 1 + Math.sin(state.elapsed * (sw.activated ? 6 : 3.5)) * 0.08;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer rune pad glow
      const glowRadius = (18 + sw.glow * 10) * pulse;
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, glowRadius);
      aura.addColorStop(0, sw.color);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.globalAlpha = sw.activated ? 0.65 : 0.35;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Rotating diamond crystal rune
      ctx.rotate(state.elapsed * (sw.activated ? 1.8 : 0.6));
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-11, -11, 22, 22);

      ctx.fillStyle = sw.activated ? "#fffbe6" : sw.color;
      ctx.beginPath();
      ctx.arc(0, 0, sw.activated ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawBarriers() {
    for (const b of barriers) {
      if (b.openProgress >= 0.98) continue;

      const x = b.col * TILE_SIZE;
      const y = b.row * TILE_SIZE;
      const alpha = 1 - b.openProgress;
      const shimmer = 0.7 + 0.3 * Math.sin(state.elapsed * 7);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Energy field fill
      ctx.fillStyle = b.color;
      ctx.globalAlpha = alpha * 0.25 * shimmer;
      ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);

      // Retracting glowing energy bars
      ctx.globalAlpha = alpha * shimmer;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;

      const inset = 10 + b.openProgress * 22;
      for (let i = 0; i < 3; i++) {
        const barY = y + inset + i * ((TILE_SIZE - inset * 2) / 2);
        ctx.beginPath();
        ctx.moveTo(x + 6, barY);
        ctx.lineTo(x + TILE_SIZE - 6, barY);
        ctx.stroke();
      }

      // Lock emblem in center while closed
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff8e6";
      ctx.beginPath();
      ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 5.5 * (1 - b.openProgress), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawCaveLighting() {
    if (LEVELS[currentLevelIndex].theme !== "cave") return;

    ctx.save();
    const light = ctx.createRadialGradient(
      player.x,
      player.y,
      36,
      player.x,
      player.y,
      320
    );
    light.addColorStop(0, "rgba(110, 243, 255, 0.08)");
    light.addColorStop(0.5, "rgba(10, 8, 28, 0.28)");
    light.addColorStop(1, "rgba(4, 4, 16, 0.62)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  function drawObstacles() {
    for (const obs of obstacles) {
      const pulse = 1 + Math.sin(state.elapsed * 6 + obs.phase) * 0.12;
      const spin = state.elapsed * 3.2 + obs.phase;

      ctx.save();
      ctx.translate(obs.x, obs.y);

      // Fiery magical aura
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, obs.radius * 2 * pulse);
      aura.addColorStop(0, obs.color);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Spinning spiky energy ring
      ctx.rotate(spin);
      ctx.strokeStyle = obs.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.moveTo(0, -obs.radius - 4);
        ctx.lineTo(4, -obs.radius + 3);
        ctx.lineTo(-4, -obs.radius + 3);
        ctx.closePath();
        ctx.fill();
      }

      // Bright core
      ctx.fillStyle = "#fff5f7";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawCollectibleCrystals() {
    for (const c of crystals) {
      if (c.collected) continue;
      const hover = Math.sin(state.elapsed * 4.5 + c.phase) * 3.5;
      const pulse = 0.85 + 0.15 * Math.sin(state.elapsed * 6 + c.phase);

      ctx.save();
      ctx.translate(c.x, c.y + hover);

      // Crystal glow halo
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18 * pulse);
      glow.addColorStop(0, c.color);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Faceted diamond crystal
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7.5, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-7.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-3.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawEffects() {
    for (const fx of effects) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (fx.type === "spark") {
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, 3.2 * alpha + 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#fff9e2";
        ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 8;
        ctx.fillText(fx.text, fx.x, fx.y);
      }
      ctx.restore();
    }
  }

  function render() {
    clearCanvas();
    drawBackground();
    drawMaze();
    drawSwitches();
    drawBarriers();
    drawStartMarker();
    drawGoalMarker();
    drawFireflies();
    drawCollectibleCrystals();
    drawObstacles();
    drawFairies();
    drawPlayerTrail();
    drawPlayer();
    drawEffects();
    drawCaveLighting();
  }

  // ---------------------------------------------------------------------------
  // Main Animation Loop
  // ---------------------------------------------------------------------------
  function gameLoop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }

    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, MAX_DELTA_TIME);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    animationFrameId = requestAnimationFrame(gameLoop);
  }

  initGame();
})();
