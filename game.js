const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const artifactCountEl = document.getElementById("artifact-count");
const statusTextEl = document.getElementById("status-text");

const TILE_SIZE = 40;
const ROOM_COLS = canvas.width / TILE_SIZE; // 20
const ROOM_ROWS = canvas.height / TILE_SIZE; // 14

// Input state
const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
};

// Player character
const player = {
  x: 120,
  y: 280,
  width: 28,
  height: 28,
  speed: 190, // pixels per second
  facing: "down",
  walkTimer: 0,
  isMoving: false,
};

// Solid obstacles inside the exploration room (x, y, width, height, type)
const obstacles = [
  // Top-left and top-right stone pillars
  { x: 160, y: 120, width: 48, height: 48, type: "pillar" },
  { x: 592, y: 120, width: 48, height: 48, type: "pillar" },
  // Bottom-left and bottom-right stone pillars
  { x: 160, y: 392, width: 48, height: 48, type: "pillar" },
  { x: 592, y: 392, width: 48, height: 48, type: "pillar" },
  // Central trading table
  { x: 340, y: 240, width: 120, height: 64, type: "table" },
  // Crates in corners
  { x: 680, y: 80, width: 44, height: 44, type: "crate" },
  { x: 76, y: 440, width: 44, height: 44, type: "crate" },
];

// Collectible artifacts in the room
const artifacts = [
  {
    id: "compass",
    name: "Ancient Compass",
    shape: "circle",
    x: 240,
    y: 120,
    radius: 12,
    color: "#f3c669",
    collected: false,
  },
  {
    id: "idol",
    name: "Jade Idol",
    shape: "diamond",
    x: 680,
    y: 440,
    radius: 13,
    color: "#57d19b",
    collected: false,
  },
  {
    id: "medallion",
    name: "Sun Medallion",
    shape: "star",
    x: 400,
    y: 120,
    radius: 13,
    color: "#ff8c61",
    collected: false,
  },
  {
    id: "crystal",
    name: "Crystal Shard",
    shape: "hexagon",
    x: 110,
    y: 100,
    radius: 12,
    color: "#6ec6ff",
    collected: false,
  },
  {
    id: "tablet",
    name: "Obsidian Tablet",
    shape: "square",
    x: 520,
    y: 450,
    radius: 11,
    color: "#c084fc",
    collected: false,
  },
];

let collectedCount = 0;
artifactCountEl.textContent = `Artifacts: 0 / ${artifacts.length}`;

function setKeyState(code, isPressed) {
  switch (code) {
    case "KeyW":
    case "ArrowUp":
      keys.up = isPressed;
      break;
    case "KeyS":
    case "ArrowDown":
      keys.down = isPressed;
      break;
    case "KeyA":
    case "ArrowLeft":
      keys.left = isPressed;
      break;
    case "KeyD":
    case "ArrowRight":
      keys.right = isPressed;
      break;
    default:
      break;
  }
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  setKeyState(e.code, true);

  if (e.code === "KeyE" || e.code === "Space") {
    tryInteract();
  }
});

window.addEventListener("keyup", (e) => {
  setKeyState(e.code, false);
});

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function collidesWithRoom(rect) {
  const wallThickness = TILE_SIZE;
  if (
    rect.x < wallThickness ||
    rect.y < wallThickness ||
    rect.x + rect.width > canvas.width - wallThickness ||
    rect.y + rect.height > canvas.height - wallThickness
  ) {
    return true;
  }

  return obstacles.some((obs) => rectsOverlap(rect, obs));
}

function tryInteract() {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  for (const artifact of artifacts) {
    if (artifact.collected) continue;
    const dist = Math.hypot(px - artifact.x, py - artifact.y);
    if (dist <= 46) {
      artifact.collected = true;
      collectedCount += 1;
      artifactCountEl.textContent = `Artifacts: ${collectedCount} / ${artifacts.length}`;
      if (collectedCount === artifacts.length) {
        statusTextEl.textContent = "All artifacts collected! You are ready to trade.";
      } else {
        statusTextEl.textContent = `Picked up ${artifact.name}!`;
      }
      return;
    }
  }
}

function update(dt) {
  let dx = 0;
  let dy = 0;

  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;

  player.isMoving = dx !== 0 || dy !== 0;

  if (player.isMoving) {
    // Normalize diagonal movement
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;

    // Update facing direction
    if (Math.abs(dx) > Math.abs(dy)) {
      player.facing = dx < 0 ? "left" : "right";
    } else {
      player.facing = dy < 0 ? "up" : "down";
    }

    // Move X then Y separately for smooth wall sliding
    const nextX = {
      x: player.x + dx * player.speed * dt,
      y: player.y,
      width: player.width,
      height: player.height,
    };
    if (!collidesWithRoom(nextX)) {
      player.x = nextX.x;
    }

    const nextY = {
      x: player.x,
      y: player.y + dy * player.speed * dt,
      width: player.width,
      height: player.height,
    };
    if (!collidesWithRoom(nextY)) {
      player.y = nextY.y;
    }

    player.walkTimer += dt * 10;
  } else {
    player.walkTimer = 0;
  }
}

function drawRoom() {
  // Floor tiles
  for (let row = 0; row < ROOM_ROWS; row++) {
    for (let col = 0; col < ROOM_COLS; col++) {
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;
      const isBorder =
        row === 0 || row === ROOM_ROWS - 1 || col === 0 || col === ROOM_COLS - 1;

      if (isBorder) {
        // Stone perimeter walls
        ctx.fillStyle = "#2d323e";
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "#21252f";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      } else {
        // Checkerboard stone floor
        ctx.fillStyle = (row + col) % 2 === 0 ? "#232732" : "#20242e";
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  // Subtle decorative rug under the trading table
  ctx.fillStyle = "rgba(138, 63, 63, 0.35)";
  ctx.fillRect(310, 216, 180, 112);
  ctx.strokeStyle = "rgba(243, 198, 105, 0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(314, 220, 172, 104);
}

function drawObstacles() {
  for (const obs of obstacles) {
    if (obs.type === "pillar") {
      ctx.fillStyle = "#484f60";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.fillStyle = "#5c6478";
      ctx.fillRect(obs.x + 6, obs.y + 6, obs.width - 12, obs.height - 12);
      ctx.strokeStyle = "#2b303b";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    } else if (obs.type === "table") {
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.fillStyle = "#855836";
      ctx.fillRect(obs.x + 6, obs.y + 6, obs.width - 12, obs.height - 12);
      ctx.strokeStyle = "#3f2716";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    } else if (obs.type === "crate") {
      ctx.fillStyle = "#7b5a38";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#4b351e";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y);
      ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
      ctx.stroke();
    }
  }
}

function drawArtifactShape(artifact, drawY) {
  const r = artifact.radius;
  ctx.beginPath();

  if (artifact.shape === "diamond") {
    ctx.moveTo(artifact.x, drawY - r);
    ctx.lineTo(artifact.x + r, drawY);
    ctx.lineTo(artifact.x, drawY + r);
    ctx.lineTo(artifact.x - r, drawY);
    ctx.closePath();
  } else if (artifact.shape === "square") {
    ctx.rect(artifact.x - r, drawY - r, r * 2, r * 2);
  } else if (artifact.shape === "hexagon") {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const px = artifact.x + Math.cos(angle) * r;
      const py = drawY + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (artifact.shape === "star") {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.48;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const px = artifact.x + Math.cos(angle) * rad;
      const py = drawY + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.arc(artifact.x, drawY, r, 0, Math.PI * 2);
  }

  ctx.fillStyle = artifact.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#14161c";
  ctx.stroke();
}

function drawArtifacts(timeSec) {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  for (const artifact of artifacts) {
    if (artifact.collected) continue;

    const bob = Math.sin(timeSec * 3 + artifact.x) * 3;
    const drawY = artifact.y + bob;

    // Glow
    ctx.beginPath();
    ctx.arc(artifact.x, drawY, artifact.radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(243, 198, 105, 0.16)";
    ctx.fill();

    // Artifact body
    drawArtifactShape(artifact, drawY);

    // Interaction prompt when player is nearby
    const dist = Math.hypot(px - artifact.x, py - artifact.y);
    if (dist <= 46) {
      ctx.fillStyle = "rgba(17, 19, 26, 0.85)";
      ctx.fillRect(artifact.x - 42, drawY - 34, 84, 18);
      ctx.fillStyle = "#f8e3b0";
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Press E", artifact.x, drawY - 21);
    }
  }
}

function drawPlayer() {
  const bob = player.isMoving ? Math.sin(player.walkTimer) * 2 : 0;
  const cx = player.x + player.width / 2;
  const cy = player.y + player.height / 2 + bob;

  // Shadow
  ctx.beginPath();
  ctx.ellipse(
    player.x + player.width / 2,
    player.y + player.height - 1,
    12,
    5,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fill();

  // Trader cloak / body
  ctx.fillStyle = "#4b8b8b";
  ctx.beginPath();
  ctx.roundRect(player.x + 2, player.y + 8 + bob, player.width - 4, player.height - 8, 6);
  ctx.fill();
  ctx.strokeStyle = "#1f3c3c";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(cx, player.y + 8 + bob, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#f2cfa8";
  ctx.fill();
  ctx.strokeStyle = "#3a2a1d";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Facing indicator (eyes)
  ctx.fillStyle = "#1f2430";
  let eyeOffsetX = 0;
  let eyeOffsetY = 0;
  if (player.facing === "left") eyeOffsetX = -3;
  if (player.facing === "right") eyeOffsetX = 3;
  if (player.facing === "up") eyeOffsetY = -3;
  if (player.facing === "down") eyeOffsetY = 2;

  ctx.beginPath();
  ctx.arc(cx - 2.5 + eyeOffsetX, player.y + 8 + bob + eyeOffsetY, 1.4, 0, Math.PI * 2);
  ctx.arc(cx + 2.5 + eyeOffsetX, player.y + 8 + bob + eyeOffsetY, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoom();
  drawObstacles();
  drawArtifacts(now / 1000);
  drawPlayer();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
