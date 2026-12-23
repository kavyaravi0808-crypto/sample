(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Canvas & DOM References
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const startOverlay = document.getElementById("startOverlay");
  const startButton = document.getElementById("startButton");

  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const MAX_DELTA_TIME = 0.05; // Clamp dt (seconds) to avoid big jumps on tab switch

  // ---------------------------------------------------------------------------
  // Game State & Entities
  // ---------------------------------------------------------------------------
  let state = null;
  let player = null;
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
      mode: "title", // "title" | "playing"
      score: 0,
      lives: 3,
      elapsed: 0,
      lastTimestamp: 0,
    };
  }

  function createPlayer() {
    return {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      radius: 16,
      speed: 240,
    };
  }

  function createFireflies(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: (i * 97) % CANVAS_WIDTH,
      y: (i * 61) % (CANVAS_HEIGHT - 90),
      radius: 1.5 + (i % 3) * 0.9,
      speedX: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 4),
      phase: i * 0.8,
    }));
  }

  function initGame() {
    setupCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
    state = createInitialState();
    player = createPlayer();
    fireflies = createFireflies(32);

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
  function bindEvents() {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    startButton.addEventListener("click", startGame);
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);

    if (key === "enter" && state.mode === "title") {
      startGame();
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function startGame() {
    if (state.mode === "playing") return;
    state.mode = "playing";
    state.score = 0;
    state.lives = 3;
    player.x = CANVAS_WIDTH / 2;
    player.y = CANVAS_HEIGHT / 2;

    startOverlay.classList.add("is-hidden");
    updateHUD();
  }

  function updateHUD() {
    scoreEl.textContent = String(state.score);
    livesEl.textContent = String(state.lives);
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

    // Normalize diagonal movement so speed stays consistent
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    return { dx, dy };
  }

  function clampToBounds(entity) {
    entity.x = Math.max(entity.radius, Math.min(CANVAS_WIDTH - entity.radius, entity.x));
    entity.y = Math.max(entity.radius, Math.min(CANVAS_HEIGHT - entity.radius, entity.y));
  }

  function updatePlayer(dt) {
    const { dx, dy } = getMovementVector();
    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;
    clampToBounds(player);
  }

  function update(dt) {
    state.elapsed += dt;
    updateFireflies(dt);

    if (state.mode === "playing") {
      updatePlayer(dt);
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering Logic
  // ---------------------------------------------------------------------------
  function clearCanvas() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, "#0b1230");
    sky.addColorStop(0.5, "#1e1b4b");
    sky.addColorStop(1, "#0f3a42");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Glowing moon
    ctx.save();
    ctx.fillStyle = "rgba(255, 243, 196, 0.92)";
    ctx.shadowColor = "rgba(255, 232, 160, 0.65)";
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH - 135, 95, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant forest silhouette
    ctx.fillStyle = "#0a1d26";
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT);
    for (let x = 0; x <= CANVAS_WIDTH; x += 60) {
      const hillY = CANVAS_HEIGHT - 72 - Math.sin(x * 0.015) * 18 - (x % 120 === 0 ? 12 : 0);
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function drawFireflies() {
    for (const fly of fireflies) {
      const alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(state.elapsed * 3 + fly.phase));
      ctx.fillStyle = `rgba(255, 232, 140, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, fly.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const hoverOffset = Math.sin(state.elapsed * 5) * 3;
    const x = player.x;
    const y = player.y + hoverOffset;

    ctx.save();
    // Wings
    ctx.fillStyle = "rgba(170, 245, 255, 0.58)";
    ctx.beginPath();
    ctx.ellipse(x - 14, y - 4, 14, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 14, y - 4, 14, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Glow & core body
    ctx.shadowColor = "#7ef9c8";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#fff6cc";
    ctx.beginPath();
    ctx.arc(x, y, player.radius * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render() {
    clearCanvas();
    drawBackground();
    drawFireflies();
    drawPlayer();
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
