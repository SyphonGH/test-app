const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const healthText = document.getElementById("healthText");
const coinText = document.getElementById("coinText");
const message = document.getElementById("message");
const messageLabel = document.getElementById("messageLabel");
const restartButton = document.getElementById("restartButton");
const playAgainButton = document.getElementById("playAgainButton");

const WORLD_WIDTH = 2400;
const GRAVITY = 0.72;

const platforms = [
  { x: 0, y: 470, w: 560, h: 70 },
  { x: 620, y: 470, w: 360, h: 70 },
  { x: 1040, y: 470, w: 430, h: 70 },
  { x: 1530, y: 470, w: 870, h: 70 },
  { x: 280, y: 365, w: 180, h: 22 },
  { x: 760, y: 335, w: 160, h: 22 },
  { x: 1120, y: 350, w: 220, h: 22 },
  { x: 1450, y: 300, w: 170, h: 22 }
];

const coinPositions = [
  { x: 335, y: 320 },
  { x: 710, y: 420 },
  { x: 825, y: 290 },
  { x: 1210, y: 305 },
  { x: 1520, y: 250 }
];

const enemyPositions = [
  { x: 680, y: 438, min: 620, max: 930 },
  { x: 1090, y: 438, min: 1050, max: 1420 },
  { x: 1600, y: 438, min: 1540, max: 1840 }
];

let state;
let cameraX = 0;
let lastTime = 0;

const keys = {
  left: false,
  right: false,
  jump: false
};

function createState() {
  return {
    player: {
      x: 80,
      y: 380,
      w: 38,
      h: 50,
      vx: 0,
      vy: 0,
      speed: 5,
      jumpPower: 13,
      grounded: false,
      facing: 1,
      health: 3,
      invulnerable: 0
    },
    coins: coinPositions.map((coin) => ({ ...coin, collected: false })),
    enemies: enemyPositions.map((enemy) => ({
      ...enemy,
      w: 42,
      h: 32,
      vx: 1.25,
      alive: true
    })),
    goal: { x: 2280, y: 350, w: 70, h: 120 },
    collected: 0,
    status: "playing"
  };
}

function resetGame() {
  state = createState();
  cameraX = 0;
  message.classList.add("hidden");
  updateHud();
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function updateHud() {
  healthText.textContent = state.player.health;
  coinText.textContent = `${state.collected} / ${state.coins.length}`;
}

function endGame(won) {
  state.status = won ? "won" : "lost";
  messageLabel.textContent = won ? "MISSION CLEAR" : "GAME OVER";
  playAgainButton.textContent = won ? "もう一度プレイ" : "リトライ";
  message.classList.remove("hidden");
}

function takeDamage() {
  const player = state.player;
  if (player.invulnerable > 0) return;

  player.health -= 1;
  player.invulnerable = 120;
  player.vy = -8;
  updateHud();

  if (player.health <= 0) {
    endGame(false);
  }
}

function update() {
  if (state.status !== "playing") return;

  const player = state.player;

  if (keys.left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.72;
  }

  if (keys.jump && player.grounded) {
    player.vy = -player.jumpPower;
    player.grounded = false;
  }

  player.vy += GRAVITY;
  player.x += player.vx;
  player.x = Math.max(0, Math.min(WORLD_WIDTH - player.w, player.x));
  player.y += player.vy;
  player.grounded = false;

  for (const platform of platforms) {
    if (
      player.vy >= 0 &&
      player.x + player.w > platform.x &&
      player.x < platform.x + platform.w &&
      player.y + player.h >= platform.y &&
      player.y + player.h - player.vy <= platform.y
    ) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }

  if (player.y > canvas.height + 100) {
    takeDamage();
    if (state.status === "playing") {
      player.x = 80;
      player.y = 380;
      player.vx = 0;
      player.vy = 0;
    }
  }

  if (player.invulnerable > 0) player.invulnerable--;

  for (const coin of state.coins) {
    if (!coin.collected && rectsOverlap(player, { x: coin.x - 12, y: coin.y - 12, w: 24, h: 24 })) {
      coin.collected = true;
      state.collected += 1;
      updateHud();
    }
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.vx;
    if (enemy.x <= enemy.min || enemy.x + enemy.w >= enemy.max) enemy.vx *= -1;

    if (rectsOverlap(player, enemy)) {
      const stomped = player.vy > 0 &&
        player.y + player.h - enemy.y < 24;

      if (stomped) {
        enemy.alive = false;
        player.vy = -9;
      } else {
        takeDamage();
      }
    }
  }

  if (rectsOverlap(player, state.goal) && state.collected === state.coins.length) {
    endGame(true);
  }

  const targetCamera = player.x - canvas.width * 0.38;
  cameraX += (Math.max(0, Math.min(WORLD_WIDTH - canvas.width, targetCamera)) - cameraX) * 0.1;
}

function drawSky() {
  ctx.fillStyle = "#090d1d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const offset = cameraX * 0.12;
  ctx.fillStyle = "rgba(66, 232, 224, 0.09)";
  for (let i = 0; i < 9; i++) {
    const x = i * 180 - (offset % 180);
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x + 90, 260 - (i % 3) * 35);
    ctx.lineTo(x + 180, 470);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  for (let i = 0; i < 35; i++) {
    const x = (i * 137 - cameraX * 0.04) % canvas.width;
    const y = 35 + (i * 53) % 220;
    ctx.fillRect(x < 0 ? x + canvas.width : x, y, 2, 2);
  }
}

function draw() {
  drawSky();
  ctx.save();
  ctx.translate(-cameraX, 0);

  for (const platform of platforms) {
    ctx.fillStyle = "#202b49";
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
    ctx.fillStyle = "#42e8e0";
    ctx.fillRect(platform.x, platform.y, platform.w, 4);
    ctx.fillStyle = "rgba(66, 232, 224, 0.08)";
    for (let x = platform.x + 20; x < platform.x + platform.w; x += 40) {
      ctx.fillRect(x, platform.y + 12, 2, Math.max(0, platform.h - 16));
    }
  }

  for (const coin of state.coins) {
    if (coin.collected) continue;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd166";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fff1a8";
    ctx.stroke();
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
    ctx.fillStyle = "#57193d";
    ctx.fillRect(enemy.x + 7, enemy.y + 8, 8, 8);
    ctx.fillRect(enemy.x + 27, enemy.y + 8, 8, 8);
  }

  ctx.fillStyle = "#42e8e0";
  ctx.fillRect(state.goal.x, state.goal.y, state.goal.w, state.goal.h);
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(state.goal.x + 12, state.goal.y + 12, state.goal.w - 24, state.goal.h - 12);
  ctx.fillStyle = "#dffcff";
  ctx.fillRect(state.goal.x + 28, state.goal.y + 42, 14, 14);

  const player = state.player;
  if (player.invulnerable === 0 || Math.floor(player.invulnerable / 8) % 2 === 0) {
    ctx.fillStyle = "#eef2ff";
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.fillStyle = "#42e8e0";
    ctx.fillRect(
      player.facing > 0 ? player.x + player.w - 9 : player.x,
      player.y + 10,
      9,
      8
    );
  }

  ctx.restore();
}

function loop(time) {
  const elapsed = time - lastTime;
  lastTime = time;
  if (elapsed < 34) {
    update();
    draw();
  }
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " ", "a", "A", "d", "D", "w", "W"].includes(event.key)) {
    event.preventDefault();
  }
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") keys.left = true;
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") keys.right = true;
  if (event.key === "ArrowUp" || event.key === " " || event.key === "w" || event.key === "W") keys.jump = true;
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") keys.left = false;
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") keys.right = false;
  if (event.key === "ArrowUp" || event.key === " " || event.key === "w" || event.key === "W") keys.jump = false;
});

for (const button of document.querySelectorAll("[data-action]")) {
  const action = button.dataset.action;
  const activate = (event) => {
    event.preventDefault();
    keys[action] = true;
  };
  const deactivate = (event) => {
    event.preventDefault();
    keys[action] = false;
  };
  button.addEventListener("pointerdown", activate);
  button.addEventListener("pointerup", deactivate);
  button.addEventListener("pointerleave", deactivate);
  button.addEventListener("pointercancel", deactivate);
}

restartButton.addEventListener("click", resetGame);
playAgainButton.addEventListener("click", resetGame);

resetGame();
requestAnimationFrame(loop);
