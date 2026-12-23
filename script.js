(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const startOverlay = document.getElementById("startOverlay");
  const startButton = document.getElementById("startButton");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  // Core game state
  const state = {
    mode: "title", // "title" | "playing"
    score: 0,
    lives: 3,
    lastTime: 0,
    elapsed: 0,
  };

  // Input tracking
  const keys = new Set();

  // Player fairy placeholder
  const player = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    radius: 16,
    speed: 240,
  };

  // Ambient fireflies for the enchanted forest scene
  const fireflies = Array.from({ length: 32 }, (_, i) => ({
    x: (i * 97) % WIDTH,
    y: (i * 61) % (HEIGHT - 90),
    r: 1.5 + (i % 3) * 0.9,
    speedX: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 4),
    phase: i * 0.8,
  }));

  function updateHUD() {
    scoreEl.textContent = String(state.score);
    livesEl.textContent = String(state.lives);
  }

  function startGame() {
    if (state.mode === "playing") return;
    state.mode = "playing";
    state.score = 0;
    state.lives = 3;
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
    startOverlay.classList.add("is-hidden");
    updateHUD();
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

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  startButton.addEventListener("click", startGame);

  function update(dt) {
    state.elapsed += dt;

    // Drift fireflies gently across the scene
    for (const fly of fireflies) {
      fly.x += fly.speedX * dt;
      fly.y += Math.sin(state.elapsed * 2 + fly.phase) * 12 * dt;
      if (fly.x < -10) fly.x = WIDTH + 10;
      if (fly.x > WIDTH + 10) fly.x = -10;
    }

    if (state.mode !== "playing") return;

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

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    // Keep player inside the canvas bounds
    player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(HEIGHT - player.radius, player.y));
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#0b1230");
    sky.addColorStop(0.5, "#1e1b4b");
    sky.addColorStop(1, "#0f3a42");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle glowing moon
    ctx.save();
    ctx.fillStyle = "rgba(255, 243, 196, 0.92)";
    ctx.shadowColor = "rgba(255, 232, 160, 0.65)";
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.arc(WIDTH - 135, 95, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant forest silhouette
    ctx.fillStyle = "#0a1d26";
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = 0; x <= WIDTH; x += 60) {
      const hillY = HEIGHT - 72 - Math.sin(x * 0.015) * 18 - (x % 120 === 0 ? 12 : 0);
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function drawFireflies() {
    for (const fly of fireflies) {
      const alpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(state.elapsed * 3 + fly.phase));
      ctx.fillStyle = `rgba(255, 232, 140, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, fly.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const hover = Math.sin(state.elapsed * 5) * 3;
    const x = player.x;
    const y = player.y + hover;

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
    drawBackground();
    drawFireflies();
    drawPlayer();
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateHUD();
  requestAnimationFrame(loop);
})();
