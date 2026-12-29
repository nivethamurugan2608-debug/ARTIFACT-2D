const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

window.addEventListener("error", (e) => {
  const el = document.getElementById("status-text");
  if (el) el.textContent = `JS Error: ${e.message} (line ${e.lineno})`;
});

const hpDisplayEl = document.getElementById("hp-display");
const timerDisplayEl = document.getElementById("timer-display");
const artifactCountEl = document.getElementById("artifact-count");
const creditCountEl = document.getElementById("credit-count");
const keyCountEl = document.getElementById("key-count");
const statusTextEl = document.getElementById("status-text");

const tradePanelEl = document.getElementById("trade-panel");
const tradeStationTitleEl = document.getElementById("trade-station-title");
const tradeConfirmationEl = document.getElementById("trade-confirmation");
const closeTradeBtn = document.getElementById("close-trade-btn");
const panelCreditsEl = document.getElementById("panel-credits");
const panelKeysEl = document.getElementById("panel-keys");
const inventoryListEl = document.getElementById("inventory-list");
const keyShopListEl = document.getElementById("key-shop-list");
const victoryPanelEl = document.getElementById("victory-panel");
const victoryStatsEl = document.getElementById("victory-stats");
const levelTitleEl = document.getElementById("level-title");
const objectiveBarEl = document.getElementById("objective-bar");
const victoryTitleEl = document.getElementById("victory-title");
const victoryDescEl = document.getElementById("victory-desc");
const nextLevelBtn = document.getElementById("next-level-btn");
const levelSelectEl = document.getElementById("level-select");
const pauseBtn = document.getElementById("pause-btn");
const pausePanelEl = document.getElementById("pause-panel");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const restartBtn = document.getElementById("restart-btn");

const TILE_SIZE = 40;
let worldWidth = canvas.width;
let worldHeight = canvas.height;
const camera = { x: 0, y: 0 };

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
  hp: 3,
  maxHp: 3,
  invulnTimer: 0,
};

let damageFlashTimer = 0;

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
    value: 10,
    x: 240,
    y: 120,
    radius: 12,
    color: "#f3c669",
    collected: false,
    traded: false,
  },
  {
    id: "crystal",
    name: "Crystal Shard",
    shape: "hexagon",
    value: 15,
    x: 110,
    y: 100,
    radius: 12,
    color: "#6ec6ff",
    collected: false,
    traded: false,
  },
  {
    id: "tablet",
    name: "Obsidian Tablet",
    shape: "square",
    value: 20,
    x: 520,
    y: 450,
    radius: 11,
    color: "#c084fc",
    collected: false,
    traded: false,
  },
  {
    id: "idol",
    name: "Jade Idol",
    shape: "diamond",
    value: 25,
    x: 680,
    y: 440,
    radius: 13,
    color: "#57d19b",
    collected: false,
    traded: false,
  },
  {
    id: "medallion",
    name: "Sun Medallion",
    shape: "star",
    value: 30,
    x: 400,
    y: 120,
    radius: 13,
    color: "#ff8c61",
    collected: false,
    traded: false,
  },
];

const accessKeys = [
  { id: "bronze", name: "Bronze Access Key", cost: 20, color: "#cd7f32", owned: false },
  { id: "silver", name: "Silver Access Key", cost: 35, color: "#cbd5e1", owned: false },
  { id: "gold", name: "Gold Access Key", cost: 45, color: "#facc15", owned: false },
];

const specialCombos = [
  {
    id: "sun-jade-key",
    name: "Sun-Jade Master Key",
    color: "#38bdf8",
    requires: ["idol", "medallion"],
    hint: "Explore the chamber corners for Jade Idol & Sun Medallion.",
    owned: false,
  },
  {
    id: "phoenix-relic-key",
    name: "Vault Master Key",
    color: "#f43f5e",
    requires: ["feather", "relic"],
    hint: "Combine Phoenix Feather & Ancient Relic from the Obsidian Vault.",
    owned: false,
  },
  {
    id: "citadel-relic-key",
    name: "Citadel Astral Key",
    color: "#a855f7",
    requires: ["orb", "heart"],
    hint: "Find hidden Celestial Orb (NE) & Dragon Heart (SE) in Level 3.",
    owned: false,
  },
  {
    id: "sanctum-grand-key",
    name: "Sanctum Grand Key",
    color: "#f43f5e",
    requires: ["scepter", "eternity", "chalice"],
    hint: "Exchange Astral Scepter, Eternity Crown & Cosmic Chalice in the Astral Sanctum.",
    owned: false,
  },
];

let currentLevel = 1;
let collectedCount = 0;
let tradesCompleted = 0;
let credits = 0;
let tradeOpen = false;
let isPaused = false;
let levelComplete = false;
let levelFailed = false;
let timeRemaining = 90;
let lastWarningSec = -1;
artifactCountEl.textContent = `Artifacts: 0 / ${artifacts.length}`;

// Final locked treasure chamber (Level 4)
const treasureChamber = {
  active: false,
  x: 620,
  y: 120,
  width: 160,
  height: 44,
  unlocked: false,
  openProgress: 0,
  treasureCollected: false,
};

function spawnVictoryFireworks() {
  const colors = ["#facc15", "#38bdf8", "#f43f5e", "#57d19b", "#c084fc"];
  for (let i = 0; i < 48; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 140;
    particles.push({
      x: treasureChamber.x + treasureChamber.width / 2,
      y: treasureChamber.y + treasureChamber.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.0 + Math.random() * 0.6,
      maxLife: 1.6,
      color: colors[i % colors.length],
      size: 3 + Math.random() * 3,
    });
  }
}
const enemies = [];

function playDamageSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const audioCtx = new AudioCtx();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

function damagePlayer(reason, knockX = 0, knockY = 0) {
  if (player.invulnTimer > 0 || levelComplete || levelFailed) return;

  player.hp = Math.max(0, player.hp - 1);
  player.invulnTimer = 1.2;
  damageFlashTimer = 0.25;
  playDamageSound();

  // Knockback if space is clear
  const knocked = {
    x: player.x + knockX,
    y: player.y + knockY,
    width: player.width,
    height: player.height,
  };
  if (!collidesWithRoom(knocked)) {
    player.x = knocked.x;
    player.y = knocked.y;
  }

  updateHUD();
  if (player.hp <= 0) {
    levelFailed = true;
    tradeOpen = false;
    tradePanelEl.classList.add("hidden");
    victoryTitleEl.textContent = "Defeated!";
    victoryDescEl.textContent = "You lost all your health to the chamber's guardians.";
    victoryStatsEl.textContent = `Artifacts Collected: ${collectedCount}/${artifacts.length} | Credits: ${credits}`;
    nextLevelBtn.style.display = "none";
    victoryPanelEl.classList.remove("hidden");
  } else {
    statusTextEl.textContent = `${reason} (-1 HP)`;
  }
}
const hazards = [];
// Moving platforms and environmental obstacles
const movingPlatforms = [];
const envObstacles = [];
// Shifting stage geometry (timed pathways) and moving solid obstacles
const shiftingBarriers = [];
const movingObstacles = [];
let envCycleTimer = 0;
let envBlend = 0; // Smoothly transitions 0..1 between Calm and Surge states

// First locked gate at the top-center of the chamber
const gate = {
  x: 360,
  y: 0,
  width: 80,
  height: 40,
  requiredKeyIds: ["bronze"],
  requiredKeyNames: ["Bronze Access Key"],
  unlocked: false,
  openProgress: 0, // 0 = closed, 1 = fully open
};

// Special locked region gate requiring rare artifacts / special key
const specialGate = {
  active: false,
  x: 0,
  y:
    width: 40,
  height: 48,
  requiredArtifactId: "heart",
  requiredArtifactName: "Dragon Heart (Rare)",
  unlocked: false,
  openProgress: 0,
};

const particles = [];

function playGateUnlockSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const audioCtx = new AudioCtx();
  const now = audioCtx.currentTime;

  // Low stone rumble
  const rumbleOsc = audioCtx.createOscillator();
  const rumbleGain = audioCtx.createGain();
  rumbleOsc.type = "triangle";
  rumbleOsc.frequency.setValueAtTime(110, now);
  rumbleOsc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
  rumbleGain.gain.setValueAtTime(0.22, now);
  rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  rumbleOsc.connect(rumbleGain);
  rumbleGain.connect(audioCtx.destination);
  rumbleOsc.start(now);
  rumbleOsc.stop(now + 0.5);

  // Triumphant unlock chime
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const start = now + 0.12 + idx * 0.08;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}

function spawnRareParticles(x, y, color) {
  for (let i = 0; i < 24; i++) {
    const angle = (Math.PI * 2 * i) / 24;
    const speed = 55 + Math.random() * 95;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      color: i % 2 === 0 ? color : "#facc15",
      size: 2.5 + Math.random() * 2.5,
    });
  }
}

function playRarePickupSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const audioCtx = new AudioCtx();
  const now = audioCtx.currentTime;
  const notes = [659.25, 880, 1174.66];
  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const start = now + idx * 0.06;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

function spawnGateParticles() {
  for (let i = 0; i < 28; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 110;
    particles.push({
      x: gate.x + gate.width / 2,
      y: gate.y + gate.height / 2 + 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.7 + Math.random() * 0.4,
      maxLife: 1.1,
      color: i % 2 === 0 ? "#f3c669" : "#6ec6ff",
      size: 2 + Math.random() * 3,
    });
  }
}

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

  if (e.code === "KeyP") {
    togglePause();
    return;
  }

  if (isPaused || levelComplete || levelFailed) return;

  if (e.code === "KeyT") {
    toggleTradePanel();
    return;
  }

  if (e.code === "Escape" && tradeOpen) {
    toggleTradePanel(false);
    return;
  }

  if (!tradeOpen && (e.code === "KeyE" || e.code === "Space")) {
    tryInteract();
  }
});

closeTradeBtn.addEventListener("click", () => toggleTradePanel(false));
restartBtn.addEventListener("click", () => loadLevel(currentLevel));
nextLevelBtn.addEventListener("click", () => loadLevel(currentLevel + 1));
pauseBtn.addEventListener("click", () => togglePause());
resumeBtn.addEventListener("click", () => togglePause(false));
pauseRestartBtn.addEventListener("click", () => loadLevel(currentLevel));
levelSelectEl.addEventListener("change", (e) => loadLevel(Number(e.target.value)));

function togglePause(forceState) {
  if (levelComplete || levelFailed) return;
  isPaused = typeof forceState === "boolean" ? forceState : !isPaused;
  pausePanelEl.classList.toggle("hidden", !isPaused);
  pauseBtn.textContent = isPaused ? "Resume (P)" : "Pause (P)";
}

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

function loadLevel(levelNum) {
  currentLevel = levelNum;
  levelSelectEl.value = String(levelNum);
  isPaused = false;
  pausePanelEl.classList.add("hidden");
  pauseBtn.textContent = "Pause (P)";
  player.x = 120;
  player.y = 280;
  player.facing = "down";
  player.walkTimer = 0;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  damageFlashTimer = 0;
  enemies.length = 0;

  collectedCount = 0;
  tradesCompleted = 0;
  credits = 0;
  tradeOpen = false;
  levelComplete = false;
  levelFailed = false;
  timeRemaining = levelNum === 1 ? 90 : 120;
  lastWarningSec = -1;
  gate.unlocked = false;
  gate.openProgress = 0;
  specialGate.active = false;
  specialGate.unlocked = false;
  specialGate.openProgress = 0;
  treasureChamber.active = false;
  treasureChamber.unlocked = false;
  treasureChamber.openProgress = 0;
  treasureChamber.treasureCollected = false;
  particles.length = 0;
  hazards.length = 0;
  movingPlatforms.length = 0;
  envObstacles.length = 0;
  shiftingBarriers.length = 0;
  movingObstacles.length = 0;
  envCycleTimer = 0;
  envBlend = 0;

  for (const k of accessKeys) {
    k.owned = false;
  }
  for (const c of specialCombos) {
    c.owned = false;
  }

  obstacles.length = 0;
  artifacts.length = 0;

  if (levelNum === 1) {
    worldWidth = 800;
    worldHeight = 560;
    gate.x = 360;
    gate.y = 0;
    levelTitleEl.textContent = "Artifact Trade — Level 1";
    objectiveBarEl.innerHTML =
      "<strong>Objective:</strong> Collect artifacts, trade for the <strong>Bronze Access Key</strong> (20 cr), unlock the northern gate, and step through.";
    gate.requiredKeyIds = ["bronze"];
    gate.requiredKeyNames = ["Bronze Access Key"];

    obstacles.push(
      { x: 160, y: 120, width: 48, height: 48, type: "pillar" },
      { x: 592, y: 120, width: 48, height: 48, type: "pillar" },
      { x: 160, y: 392, width: 48, height: 48, type: "pillar" },
      { x: 592, y: 392, width: 48, height: 48, type: "pillar" },
      { x: 340, y: 240, width: 120, height: 64, type: "table", stationName: "Central Trading Post" },
      { x: 64, y: 240, width: 64, height: 56, type: "table", stationName: "Western Merchant Stall" },
      { x: 672, y: 240, width: 64, height: 56, type: "table", stationName: "Eastern Artifact Booth" },
      { x: 680, y: 80, width: 44, height: 44, type: "crate" },
      { x: 76, y: 440, width: 44, height: 44, type: "crate" }
    );

    artifacts.push(
      { id: "compass", name: "Ancient Compass", shape: "circle", value: 10, x: 240, y: 120, radius: 12, color: "#f3c669", collected: false, traded: false },
      { id: "crystal", name: "Crystal Shard", shape: "hexagon", value: 15, x: 110, y: 100, radius: 12, color: "#6ec6ff", collected: false, traded: false },
      { id: "tablet", name: "Obsidian Tablet", shape: "square", value: 20, x: 520, y: 450, radius: 11, color: "#c084fc", collected: false, traded: false },
      { id: "idol", name: "Jade Idol", shape: "diamond", value: 25, rare: true, x: 680, y: 440, radius: 13, color: "#57d19b", collected: false, traded: false },
      { id: "medallion", name: "Sun Medallion", shape: "star", value: 30, rare: true, x: 400, y: 120, radius: 13, color: "#ff8c61", collected: false, traded: false }
    );

    // Moving platform & environmental obstacle in Level 1
    envObstacles.push({ x: 260, y: 340, width: 280, height: 36, type: "pit" });
    movingPlatforms.push({
      x: 280,
      y: 342,
      width: 64,
      height: 32,
      vx: 90,
      vy: 0,
      minX: 265,
      maxX: 470,
      minY: 342,
      maxY: 342,
    });
    // Enemy guarding the Sun Medallion in Level 1
    // Special locked region in Level 3 requiring a rare artifact
    specialGate.active = true;
    specialGate.x = 1120;
    specialGate.y = 260;
    specialGate.width = 40;
    specialGate.height = 40;
    specialGate.requiredArtifactId = "prism";
    specialGate.requiredArtifactName = "Starlight Prism";

    enemies.push({
      x: 400,
      y: 165,
      width: 26,
      height: 26,
      vx: 85,
      vy: 0,
      minX: 330,
      maxX: 470,
      minY: 165,
      maxY: 165,
    });
  } else if (levelNum === 2) {
    worldWidth = 800;
    worldHeight = 560;
    gate.x = 360;
    gate.y = 0;
    levelTitleEl.textContent = "Artifact Trade — Level 2 (Obsidian Vault)";
    objectiveBarEl.innerHTML =
      "<strong>Objective:</strong> Dodge sentinels, trade artifacts for both the <strong>Silver Key</strong> (35 cr) &amp; <strong>Gold Key</strong> (45 cr), and unlock the gate!";
    gate.requiredKeyIds = ["silver", "gold"];
    gate.requiredKeyNames = ["Silver Access Key", "Gold Access Key"];

    obstacles.push(
      { x: 220, y: 100, width: 40, height: 140, type: "pillar" },
      { x: 540, y: 100, width: 40, height: 140, type: "pillar" },
      { x: 220, y: 340, width: 40, height: 120, type: "pillar" },
      { x: 540, y: 340, width: 40, height: 120, type: "pillar" },
      { x: 340, y: 240, width: 120, height: 64, type: "table", stationName: "Central Trading Post" },
      { x: 64, y: 240, width: 64, height: 56, type: "table", stationName: "Western Merchant Stall" },
      { x: 672, y: 240, width: 64, height: 56, type: "table", stationName: "Eastern Artifact Booth" },
      { x: 80, y: 180, width: 44, height: 44, type: "crate" },
      { x: 676, y: 180, width: 44, height: 44, type: "crate" }
    );

    artifacts.push(
      { id: "scarab", name: "Emerald Scarab", shape: "hexagon", value: 15, x: 120, y: 100, radius: 12, color: "#34d399", collected: false, traded: false },
      { id: "crown", name: "Ruby Crown", shape: "star", value: 25, x: 680, y: 100, radius: 13, color: "#f87171", collected: false, traded: false },
      { id: "amulet", name: "Void Amulet", shape: "diamond", value: 35, x: 120, y: 460, radius: 13, color: "#a78bfa", collected: false, traded: false },
      { id: "feather", name: "Phoenix Feather", shape: "circle", value: 40, rare: true, x: 680, y: 460, radius: 12, color: "#fb923c", collected: false, traded: false },
      { id: "relic", name: "Ancient Relic", shape: "square", value: 50, rare: true, x: 400, y: 100, radius: 12, color: "#facc15", collected: false, traded: false }
    );

    hazards.push(
      { x: 140, y: 150, vx: 130, vy: 0, minX: 90, maxX: 700, minY: 150, maxY: 150, radius: 13 },
      { x: 640, y: 390, vx: -140, vy: 0, minX: 90, maxX: 700, minY: 390, maxY: 390, radius: 13 },
      { x: 400, y: 180, vx: 0, vy: 110, minX: 400, maxX: 400, minY: 90, maxY: 205, radius: 12 }
    );

    envObstacles.push(
      { x: 280, y: 350, width: 240, height: 36, type: "lava" },
      { x: 135, y: 295, width: 32, height: 32, type: "spikes" },
      { x: 635, y: 295, width: 32, height: 32, type: "spikes" }
    );
    movingPlatforms.push({
      x: 300,
      y: 352,
      width: 64,
      height: 32,
      vx: 115,
      vy: 0,
      minX: 284,
      maxX: 452,
      minY: 352,
      maxY: 352,
    });

    // Timed pathway & moving obstacle in Level 2
    shiftingBarriers.push({
      x: 360,
      y: 160,
      width: 80,
      height: 24,
      cycle: 6.0,
      openDuration: 3.0,
      timer: 0,
      closedProgress: 0,
    });
    movingObstacles.push({
      x: 280,
      y: 440,
      width: 36,
      height: 36,
      vx: 95,
      vy: 0,
      minX: 270,
      maxX: 490,
      minY: 440,
      maxY: 440,
    });

    // Special locked region in Level 3 requiring a rare artifact
    specialGate.active = true;
    specialGate.x = 1120;
    specialGate.y = 260;
    specialGate.width = 40;
    specialGate.height = 40;
    specialGate.requiredArtifactId = "prism";
    specialGate.requiredArtifactName = "Starlight Prism";

    enemies.push({
      x: 400,
      y: 145,
      width: 26,
      height: 26,
      vx: 110,
      vy: 0,
      minX: 310,
      maxX: 490,
      minY: 145,
      maxY: 145,
    });
  } else if (levelNum === 3) {
    worldWidth = 1400;
    worldHeight = 1000;
    gate.x = 660;
    gate.y = 0;
    timeRemaining = 180;
    levelTitleEl.textContent = "Artifact Trade — Level 3 (Ancient Citadel)";
    objectiveBarEl.innerHTML =
      "<strong>Objective:</strong> Explore the vast citadel, find <strong>hidden artifacts</strong>, trade for all <strong>3 Access Keys</strong>, and unlock the northern gate!";
    gate.requiredKeyIds = ["bronze", "silver", "gold"];
    gate.requiredKeyNames = ["Bronze Key", "Silver Key", "Gold Key"];

    obstacles.push(
      // Secret SW alcove walls
      { x: 200, y: 720, width: 40, height: 200, type: "pillar" },
      { x: 40, y: 720, width: 120, height: 40, type: "pillar" },
      // Secret NE chamber walls
      { x: 1120, y: 80, width: 40, height: 220, type: "pillar" },
      { x: 1160, y: 260, width: 140, height: 40, type: "pillar" },
      // Central & corridor pillars
      { x: 520, y: 360, width: 48, height: 180, type: "pillar" },
      { x: 840, y: 360, width: 48, height: 180, type: "pillar" },
      { x: 640, y: 680, width: 120, height: 48, type: "pillar" },
      // Trading stations
      { x: 640, y: 460, width: 120, height: 64, type: "table", stationName: "Citadel Grand Market" },
      { x: 280, y: 220, width: 64, height: 56, type: "table", stationName: "Northwest Outpost" },
      { x: 1060, y: 760, width: 64, height: 56, type: "table", stationName: "Southeast Bazaar" }
    );

    artifacts.push(
      { id: "prism", name: "Starlight Prism", shape: "hexagon", value: 20, x: 440, y: 200, radius: 12, color: "#6ec6ff", collected: false, traded: false },
      { id: "dagger", name: "Shadow Dagger", shape: "diamond", value: 30, hidden: true, x: 110, y: 860, radius: 12, color: "#94a3b8", collected: false, traded: false },
      { id: "orb", name: "Celestial Orb", shape: "circle", value: 45, rare: true, hidden: true, x: 1260, y: 150, radius: 13, color: "#38bdf8", collected: false, traded: false },
      { id: "heart", name: "Dragon Heart", shape: "star", value: 60, rare: true, hidden: true, x: 1280, y: 880, radius: 13, color: "#f43f5e", collected: false, traded: false },
      { id: "ages", name: "Crown of Ages", shape: "square", value: 50, rare: true, x: 700, y: 840, radius: 12, color: "#facc15", collected: false, traded: false }
    );

    hazards.push(
      { x: 460, y: 310, vx: 150, vy: 0, minX: 340, maxX: 1040, minY: 310, maxY: 310, radius: 13 },
      { x: 960, y: 620, vx: -150, vy: 0, minX: 340, maxX: 1040, minY: 620, maxY: 620, radius: 13 }
    );

    envObstacles.push(
      { x: 580, y: 580, width: 240, height: 36, type: "lava" },
      { x: 1180, y: 420, width: 32, height: 32, type: "spikes" }
    );

    movingPlatforms.push({
      x: 600,
      y: 582,
      width: 64,
      height: 32,
      vx: 110,
      vy: 0,
      minX: 584,
      maxX: 752,
      minY: 582,
      maxY: 582,
    });

    // Shifting barriers (limited-time pathways) & moving obstacles in Level 3
    shiftingBarriers.push(
      { x: 160, y: 720, width: 40, height: 40, cycle: 7.0, openDuration: 3.2, timer: 0, closedProgress: 0 },
      { x: 1120, y: 300, width: 40, height: 80, cycle: 6.5, openDuration: 3.0, timer: 2.0, closedProgress: 0 }
    );
    movingObstacles.push(
      { x: 400, y: 420, width: 40, height: 40, vx: 0, vy: 90, minX: 400, maxX: 400, minY: 360, maxY: 520 },
      { x: 940, y: 480, width: 40, height: 40, vx: 0, vy: -90, minX: 940, maxX: 940, minY: 360, maxY: 520 }
    );

    // Special locked region in Level 3 requiring a rare artifact
    specialGate.active = true;
    specialGate.x = 1120;
    specialGate.y = 260;
    specialGate.width = 40;
    specialGate.height = 40;
    specialGate.requiredArtifactId = "prism";
    specialGate.requiredArtifactName = "Starlight Prism";

    enemies.push(
      { x: 700, y: 780, width: 28, height: 28, vx: 120, vy: 0, minX: 580, maxX: 820, minY: 780, maxY: 780 },
      { x: 1240, y: 840, width: 28, height: 28, vx: 0, vy: 95, minX: 1240, maxX: 1240, minY: 780, maxY: 910 }
    );
  } else {
    worldWidth = 1400;
    worldHeight = 1000;
    gate.x = 660;
    gate.y = 0;
    timeRemaining = 200;
    levelTitleEl.textContent = "Artifact Trade — Level 4 (Astral Sanctum)";
    objectiveBarEl.innerHTML =
      "<strong>Final Countdown:</strong> Unlock both the <strong>Inner Seal</strong> (30 cr / Rare) &amp; <strong>Northern Gate</strong> (All 3 Keys) before time expires!";
    gate.requiredKeyIds = ["bronze", "silver", "gold"];
    gate.requiredKeyNames = ["Bronze Key", "Silver Key", "Gold Key"];

    specialGate.active = true;
    specialGate.x = 640;
    specialGate.y = 320;
    specialGate.width = 120;
    specialGate.height = 28;
    specialGate.requiredArtifactId = "scepter";
    specialGate.requiredArtifactName = "Astral Scepter";

    treasureChamber.active = true;

    obstacles.push(
      { x: 460, y: 260, width: 48, height: 220, type: "pillar" },
      { x: 880, y: 260, width: 48, height: 220, type: "pillar" },
      { x: 640, y: 460, width: 120, height: 64, type: "table", stationName: "Astral Exchange" },
      { x: 240, y: 740, width: 64, height: 56, type: "table", stationName: "Southwest Shrine" }
    );

    artifacts.push(
      { id: "prism", name: "Starlight Prism", shape: "hexagon", value: 30, x: 300, y: 180, radius: 12, color: "#6ec6ff", collected: false, traded: false },
      { id: "scepter", name: "Astral Scepter", shape: "diamond", value: 75, rare: true, x: 1140, y: 180, radius: 13, color: "#c084fc", collected: false, traded: false },
      { id: "eternity", name: "Eternity Crown", shape: "square", value: 90, rare: true, hidden: true, x: 700, y: 840, radius: 13, color: "#facc15", collected: false, traded: false },
      { id: "chalice", name: "Cosmic Chalice", shape: "star", value: 100, rare: true, hidden: true, x: 1200, y: 860, radius: 14, color: "#f43f5e", collected: false, traded: false }
    );

    hazards.push(
      { x: 520, y: 200, vx: 160, vy: 0, minX: 340, maxX: 1040, minY: 200, maxY: 200, radius: 13 },
      { x: 920, y: 680, vx: -160, vy: 0, minX: 340, maxX: 1040, minY: 680, maxY: 680, radius: 13 }
    );

    envObstacles.push(
      { x: 580, y: 580, width: 240, height: 36, type: "lava" },
      { x: 1160, y: 420, width: 32, height: 32, type: "spikes" },
      { x: 220, y: 420, width: 32, height: 32, type: "spikes" }
    );

    movingPlatforms.push({
      x: 600,
      y: 582,
      width: 64,
      height: 32,
      vx: 125,
      vy: 0,
      minX: 584,
      maxX: 752,
      minY: 582,
      maxY: 582,
    });

    shiftingBarriers.push(
      { x: 508, y: 360, width: 132, height: 24, cycle: 6.0, openDuration: 2.8, timer: 0, closedProgress: 0 },
      { x: 760, y: 360, width: 120, height: 24, cycle: 6.0, openDuration: 2.8, timer: 3.0, closedProgress: 0 }
    );

    movingObstacles.push(
      { x: 380, y: 400, width: 40, height: 40, vx: 0, vy: 110, minX: 380, maxX: 380, minY: 320, maxY: 540 },
      { x: 980, y: 480, width: 40, height: 40, vx: 0, vy: -110, minX: 980, maxX: 980, minY: 320, maxY: 540 }
    );

    enemies.push(
      { x: 700, y: 780, width: 28, height: 28, vx: 135, vy: 0, minX: 560, maxX: 840, minY: 780, maxY: 780 },
      { x: 1180, y: 780, width: 28, height: 28, vx: 0, vy: 110, minX: 1180, maxX: 1180, minY: 720, maxY: 880 }
    );
  }

  camera.x = Math.max(0, Math.min(worldWidth - canvas.width, player.x - canvas.width / 2));
  camera.y = Math.max(0, Math.min(worldHeight - canvas.height, player.y - canvas.height / 2));

  tradePanelEl.classList.add("hidden");
  victoryPanelEl.classList.add("hidden");
  statusTextEl.textContent =
    levelNum === 1
      ? "Explore the chamber and collect ancient artifacts."
      : "Welcome to the Obsidian Vault! Watch out for patrolling sentinels.";
  updateHUD();
}

function collidesWithRoom(rect) {
  const wallThickness = TILE_SIZE;
  if (
    rect.x < wallThickness ||
    rect.y < wallThickness ||
    rect.x + rect.width > worldWidth - wallThickness ||
    rect.y + rect.height > worldHeight - wallThickness
  ) {
    return true;
  }

  if (obstacles.some((obs) => rectsOverlap(rect, obs))) return true;
  if (movingObstacles.some((m) => rectsOverlap(rect, m))) return true;
  if (shiftingBarriers.some((b) => b.closedProgress > 0.5 && rectsOverlap(rect, b))) return true;
  if (specialGate.active && !specialGate.unlocked && rectsOverlap(rect, specialGate)) return true;
  if (treasureChamber.active && !treasureChamber.unlocked && rectsOverlap(rect, treasureChamber)) return true;
  return false;
}

function isNearGate() {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  const gx = gate.x + gate.width / 2;
  const gy = gate.y + gate.height;
  return Math.hypot(px - gx, py - gy) <= 64;
}

function getNearbyTradingStation() {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  for (const obs of obstacles) {
    if (obs.type !== "table") continue;
    const cx = obs.x + obs.width / 2;
    const cy = obs.y + obs.height / 2;
    if (Math.hypot(px - cx, py - cy) <= 85) {
      return obs;
    }
  }
  return null;
}

function updateHUD() {
  const heldCount = artifacts.filter((a) => a.collected && !a.traded).length;
  const ownedKeys = accessKeys.filter((k) => k.owned);

  const secs = Math.ceil(timeRemaining);
  hpDisplayEl.textContent = `HP: ${"♥".repeat(player.hp)}${"♡".repeat(player.maxHp - player.hp)}`;
  timerDisplayEl.textContent = `Time: ${secs}s`;
  timerDisplayEl.classList.toggle("urgent", secs <= 15);
  artifactCountEl.textContent = `Artifacts: ${heldCount} (${collectedCount}/${artifacts.length})`;
  creditCountEl.textContent = `Credits: ${credits}`;
  keyCountEl.textContent = `Keys: ${ownedKeys.length}`;
}

function renderTradePanel() {
  panelCreditsEl.textContent = credits;
  const ownedNames = accessKeys.filter((k) => k.owned).map((k) => k.name);
  panelKeysEl.textContent = ownedNames.length > 0 ? ownedNames.join(", ") : "None";

  inventoryListEl.innerHTML = "";

  for (const art of artifacts) {
    const qty = art.collected && !art.traded ? 1 : 0;
    const li = document.createElement("li");
    li.className = "trade-item";

    const info = document.createElement("div");
    info.className = "trade-item-info";
    const rareTag = art.rare ? `<span class="rare-badge">Rare</span>` : "";
    info.innerHTML = `<span class="swatch" style="background:${art.color}"></span><span><strong>${art.name}</strong> ${rareTag} &middot; Qty: ${qty} &middot; Value: ${art.value} cr</span>`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "trade-btn";
    if (qty > 0) {
      btn.textContent = `Trade +${art.value}`;
      btn.addEventListener("click", () => {
        if (!art.collected || art.traded) return;
        art.traded = true;
        tradesCompleted += 1;
        credits += art.value;
        const msg = `Trade Confirmed: Exchanged ${art.name} for +${art.value} credits!`;
        statusTextEl.textContent = msg;
        tradeConfirmationEl.textContent = `✓ ${msg}`;
        tradeConfirmationEl.classList.remove("hidden");
        updateHUD();
        renderTradePanel();
      });
    } else {
      btn.textContent = art.traded ? "Traded" : "Not Owned";
      btn.disabled = true;
    }

    li.appendChild(info);
    li.appendChild(btn);
    inventoryListEl.appendChild(li);
  }

  keyShopListEl.innerHTML = "";
  for (const keyItem of accessKeys) {
    const li = document.createElement("li");
    li.className = "trade-item";

    const info = document.createElement("div");
    info.className = "trade-item-info";
    info.innerHTML = `<span class="swatch" style="background:${keyItem.color}"></span><span>${keyItem.name} (${keyItem.cost} cr)</span>`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "trade-btn";
    if (keyItem.owned) {
      btn.textContent = "Owned";
      btn.disabled = true;
    } else {
      btn.textContent = "Exchange";
      btn.disabled = credits < keyItem.cost;
      btn.addEventListener("click", () => {
        if (credits >= keyItem.cost && !keyItem.owned) {
          credits -= keyItem.cost;
          tradesCompleted += 1;
          keyItem.owned = true;
          const msg = `Exchange Confirmed: Acquired ${keyItem.name}!`;
          statusTextEl.textContent = msg;
          tradeConfirmationEl.textContent = `✓ ${msg}`;
          tradeConfirmationEl.classList.remove("hidden");
          updateHUD();
          renderTradePanel();
        }
      });
    }

    li.appendChild(info);
    li.appendChild(btn);
    keyShopListEl.appendChild(li);
  }

  // Advanced Artifact Exchange Combinations for Special Keys
  for (const combo of specialCombos) {
    const reqArts = combo.requires
      .map((id) => artifacts.find((a) => a.id === id))
      .filter(Boolean);
    if (reqArts.length !== combo.requires.length) continue;

    const missing = reqArts.filter((a) => !a.collected || a.traded);
    const li = document.createElement("li");
    li.className = "trade-item";

    const info = document.createElement("div");
    info.className = "trade-item-info";
    const reqStatus = reqArts
      .map((a) => {
        const has = a.collected && !a.traded;
        return `${a.name} (${has ? "✓" : "✗"})`;
      })
      .join(", ");
    const hintHtml =
      !combo.owned && missing.length > 0
        ? `<br><small style="color:#f3c669">Hint: ${combo.hint}</small>`
        : "";
    info.innerHTML = `<span class="swatch" style="background:${combo.color}"></span><span><strong>${combo.name}</strong><br><small>Requires: ${reqStatus}</small>${hintHtml}</span>`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "trade-btn";
    if (combo.owned) {
      btn.textContent = "Owned";
      btn.disabled = true;
    } else {
      btn.textContent = "Combine";
      btn.disabled = missing.length > 0;
      btn.addEventListener("click", () => {
        if (missing.length > 0 || combo.owned) return;
        for (const a of reqArts) a.traded = true;
        tradesCompleted += 1;
        combo.owned = true;
        const msg = `Combination Confirmed: Forged ${combo.name}!`;
        statusTextEl.textContent = msg;
        tradeConfirmationEl.textContent = `✓ ${msg}`;
        tradeConfirmationEl.classList.remove("hidden");
        updateHUD();
        renderTradePanel();
      });
    }

    li.appendChild(info);
    li.appendChild(btn);
    keyShopListEl.appendChild(li);
  }
}

function toggleTradePanel(forceState, station) {
  tradeOpen = typeof forceState === "boolean" ? forceState : !tradeOpen;
  if (tradeOpen) {
    const activeStation = station || getNearbyTradingStation();
    tradeStationTitleEl.textContent = activeStation
      ? `Trading Post — ${activeStation.stationName}`
      : "Trading Post";
    tradeConfirmationEl.classList.add("hidden");
    renderTradePanel();
    tradePanelEl.classList.remove("hidden");
  } else {
    tradePanelEl.classList.add("hidden");
  }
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
      if (artifact.rare) {
        spawnRareParticles(artifact.x, artifact.y, artifact.color);
        playRarePickupSound();
        statusTextEl.textContent = `RARE ARTIFACT! Picked up ${artifact.name} (Value: ${artifact.value} cr).`;
      } else {
        statusTextEl.textContent = `Picked up ${artifact.name} (Value: ${artifact.value} cr).`;
      }
      updateHUD();
      return;
    }
  }

  if (treasureChamber.active && !treasureChamber.unlocked) {
    const tx = treasureChamber.x + treasureChamber.width / 2;
    const ty = treasureChamber.y + treasureChamber.height / 2;
    if (Math.hypot(px - tx, py - ty) <= 75) {
      const hasGrandKey = specialCombos.some((c) => c.id === "sanctum-grand-key" && c.owned);
      const hasAllThreeRare = ["scepter", "eternity", "chalice"].every((id) =>
        artifacts.some((a) => a.id === id && a.collected)
      );
      if (hasGrandKey || hasAllThreeRare) {
        treasureChamber.unlocked = true;
        spawnGateParticles();
        playGateUnlockSound();
        statusTextEl.textContent = "THE TREASURE CHAMBER OPENS! Claim your victory!";
      } else {
        statusTextEl.textContent = "Treasure Chamber Locked! Combine Astral Scepter + Eternity Crown + Cosmic Chalice.";
      }
      return;
    }
  }

  if (specialGate.active && !specialGate.unlocked) {
    const gx = specialGate.x + specialGate.width / 2;
    const gy = specialGate.y + specialGate.height / 2;
    if (Math.hypot(px - gx, py - gy) <= 64) {
      const hasRare = artifacts.some((a) => a.id === specialGate.requiredArtifactId && a.collected);
      const hasSpecialKey = specialCombos.some((c) => c.owned);
      const canPayCredits = credits >= 30;

      if (hasRare || hasSpecialKey || canPayCredits) {
        if (!hasRare && !hasSpecialKey && canPayCredits) {
          credits -= 30;
          updateHUD();
        }
        specialGate.unlocked = true;
        spawnGateParticles();
        playGateUnlockSound();
        statusTextEl.textContent = "Special Region Unlocked! Secret sanctuary is now open.";
      } else {
        statusTextEl.textContent = `Special Region Locked! Needs ${specialGate.requiredArtifactName}, a Master Key, or 30 Credits.`;
      }
      return;
    }
  }

  if (isNearGate() && !gate.unlocked) {
    const missingKeys = gate.requiredKeyIds
      .map((id, idx) => ({ id, name: gate.requiredKeyNames[idx] }))
      .filter((req) => !accessKeys.some((k) => k.id === req.id && k.owned));

    if (missingKeys.length === 0) {
      gate.unlocked = true;
      spawnGateParticles();
      playGateUnlockSound();
      statusTextEl.textContent = "Gate unlocked! The northern passage is now open.";
    } else {
      const needed = missingKeys.map((m) => m.name).join(" & ");
      statusTextEl.textContent = `Gate is locked! Trade artifacts for: ${needed}.`;
    }
    return;
  }

  const nearbyStation = getNearbyTradingStation();
  if (nearbyStation) {
    toggleTradePanel(true, nearbyStation);
  }
}

function update(dt) {
  if (isPaused) {
    player.isMoving = false;
    return;
  }

  if (!levelComplete && !levelFailed) {
    timeRemaining = Math.max(0, timeRemaining - dt);
    updateHUD();

    const secs = Math.ceil(timeRemaining);
    if (secs <= 20 && secs > 0 && secs !== lastWarningSec) {
      lastWarningSec = secs;
      statusTextEl.textContent = `HURRY! Only ${secs}s remaining!`;
    }

    if (timeRemaining <= 0) {
      levelFailed = true;
      tradeOpen = false;
      tradePanelEl.classList.add("hidden");
      victoryTitleEl.textContent = "Time's Up!";
      victoryDescEl.textContent = "You ran out of time to complete your trades and unlock the gate.";
      victoryStatsEl.textContent = `Artifacts Collected: ${collectedCount}/${artifacts.length} | Credits: ${credits}`;
      nextLevelBtn.style.display = "none";
      victoryPanelEl.classList.remove("hidden");
      return;
    }
  }

  if (gate.unlocked && gate.openProgress < 1) {
    gate.openProgress = Math.min(1, gate.openProgress + dt * 1.8);
  }
  if (specialGate.active && specialGate.unlocked && specialGate.openProgress < 1) {
    specialGate.openProgress = Math.min(1, specialGate.openProgress + dt * 1.8);
  }
  if (treasureChamber.active && treasureChamber.unlocked && treasureChamber.openProgress < 1) {
    treasureChamber.openProgress = Math.min(1, treasureChamber.openProgress + dt * 0.7);
  }

  // Final treasure collection & victory animation in Level 4
  if (
    treasureChamber.active &&
    treasureChamber.unlocked &&
    treasureChamber.openProgress >= 0.85 &&
    !treasureChamber.treasureCollected &&
    !levelComplete &&
    rectsOverlap(player, treasureChamber)
  ) {
    treasureChamber.treasureCollected = true;
    levelComplete = true;
    spawnVictoryFireworks();
    playGateUnlockSound();
    const secsLeft = Math.ceil(timeRemaining);
    const totalScore = collectedCount * 100 + credits * 10 + secsLeft * 5 + player.hp * 50 + 500;
    victoryTitleEl.textContent = "Grand Victory!";
    victoryDescEl.textContent =
      "You unlocked the Treasure Chamber, claimed the Grand Astral Treasure, and completed all objectives!";
    victoryStatsEl.textContent = `Final Score: ${totalScore} (+500 Treasure Bonus) | Time Left: ${secsLeft}s | Trades: ${tradesCompleted} | Artifacts: ${collectedCount}/${artifacts.length}`;
    nextLevelBtn.style.display = "none";
    victoryPanelEl.classList.remove("hidden");
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  // Smooth environmental state transition (Calm <-> Surge)
  envCycleTimer += dt;
  const targetBlend = Math.sin(envCycleTimer * 0.6) > 0 ? 1 : 0;
  envBlend += (targetBlend - envBlend) * Math.min(1, dt * 1.5);

  // Update shifting stage barriers (limited-time pathways)
  for (const b of shiftingBarriers) {
    b.timer = (b.timer + dt) % b.cycle;
    const isOpen = b.timer < b.openDuration;
    const targetClosed = isOpen ? 0 : 1;
    b.closedProgress += (targetClosed - b.closedProgress) * Math.min(1, dt * 6);
  }

  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (damageFlashTimer > 0) damageFlashTimer = Math.max(0, damageFlashTimer - dt);

  // Update guardian enemies with player detection
  const pCenterX = player.x + player.width / 2;
  const pCenterY = player.y + player.height / 2;
  for (const e of enemies) {
    const ex = e.x + e.width / 2;
    const ey = e.y + e.height / 2;
    const distToPlayer = Math.hypot(pCenterX - ex, pCenterY - ey);
    e.alerted = !tradeOpen && !levelComplete && !levelFailed && distToPlayer <= 115;

    if (e.alerted) {
      const speed = 95;
      const dx = (pCenterX - ex) / (distToPlayer || 1);
      const dy = (pCenterY - ey) / (distToPlayer || 1);
      e.x = Math.max(e.minX, Math.min(e.maxX, e.x + dx * speed * dt));
      e.y = Math.max(e.minY, Math.min(e.maxY, e.y + dy * speed * dt));
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < e.minX || e.x > e.maxX) e.vx *= -1;
      if (e.y < e.minY || e.y > e.maxY) e.vy *= -1;
    }

    if (!tradeOpen && !levelComplete && !levelFailed && rectsOverlap(player, e)) {
      const kx = player.x < e.x ? -24 : 24;
      const ky = player.y < e.y ? -24 : 24;
      damagePlayer("Caught by an Artifact Guardian!", kx, ky);
    }
  }

  // Update moving solid obstacles
  for (const m of movingObstacles) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x < m.minX || m.x > m.maxX) m.vx *= -1;
    if (m.y < m.minY || m.y > m.maxY) m.vy *= -1;
  }

  // Update moving platforms and carry player if standing on one
  for (const plat of movingPlatforms) {
    const stepX = plat.vx * dt;
    const stepY = plat.vy * dt;
    plat.x += stepX;
    plat.y += stepY;
    if (plat.x < plat.minX || plat.x > plat.maxX) plat.vx *= -1;
    if (plat.y < plat.minY || plat.y > plat.maxY) plat.vy *= -1;

    if (!tradeOpen && !levelComplete && rectsOverlap(player, plat)) {
      const carried = {
        x: player.x + stepX,
        y: player.y + stepY,
        width: player.width,
        height: player.height,
      };
      if (!collidesWithRoom(carried)) {
        player.x = carried.x;
        player.y = carried.y;
      }
    }
  }

  // Check environmental obstacles (pits/lava/spikes) unless safely on a moving platform
  if (!tradeOpen && !levelComplete) {
    const onPlatform = movingPlatforms.some((plat) => rectsOverlap(player, plat));
    for (const env of envObstacles) {
      if (rectsOverlap(player, env) && !onPlatform) {
        player.x = 120;
        player.y = 280;
        statusTextEl.textContent = "Avoid environmental hazards! Returned to the entrance.";
        break;
      }
    }
  }

  // Update patrolling sentinels (Level 2)
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  for (const h of hazards) {
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    if (h.x < h.minX || h.x > h.maxX) h.vx *= -1;
    if (h.y < h.minY || h.y > h.maxY) h.vy *= -1;

    if (!tradeOpen && !levelComplete && Math.hypot(px - h.x, py - h.y) < h.radius + 12) {
      player.x = 120;
      player.y = 280;
      statusTextEl.textContent = "Hit by a sentinel! Returned to the chamber entrance.";
    }
  }

  if (tradeOpen || levelComplete || levelFailed) {
    player.hp = player.maxHp;
    player.invulnTimer = 0;
    damageFlashTimer = 0;
    enemies.length = 0;
    return;
  }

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

    // Check if player stepped into the unlocked northern gate
    if (
      gate.unlocked &&
      gate.openProgress >= 0.8 &&
      player.y <= TILE_SIZE + 4 &&
      player.x + player.width / 2 >= gate.x &&
      player.x + player.width / 2 <= gate.x + gate.width
    ) {
      levelComplete = true;
      const ownedKeysCount = accessKeys.filter((k) => k.owned).length;
      const artifactScore = collectedCount * 100;
      const creditScore = credits * 10;
      const timeBonus = Math.ceil(timeRemaining) * 5;
      const efficiencyBonus = player.hp * 50 + (specialGate.unlocked ? 150 : 0);
      const totalScore = artifactScore + creditScore + timeBonus + efficiencyBonus;
      const secsLeft = Math.ceil(timeRemaining);
      victoryStatsEl.textContent = `Time Left: ${secsLeft}s | Trades: ${tradesCompleted} | Artifacts: ${collectedCount}/${artifacts.length} | Score: ${totalScore}`;
      if (currentLevel === 1) {
        victoryTitleEl.textContent = "Level 1 Complete!";
        victoryDescEl.textContent = "You traded your artifacts, unlocked the northern gate, and escaped the chamber.";
        nextLevelBtn.textContent = "Next Level (Level 2)";
        nextLevelBtn.style.display = "inline-block";
      } else if (currentLevel === 2) {
        victoryTitleEl.textContent = "Level 2 Complete!";
        victoryDescEl.textContent = "You conquered the Obsidian Vault! Ready for the Ancient Citadel?";
        nextLevelBtn.textContent = "Next Level (Level 3)";
        nextLevelBtn.style.display = "inline-block";
      } else if (currentLevel === 3) {
        victoryTitleEl.textContent = "Level 3 Complete!";
        victoryDescEl.textContent = "You uncovered the hidden artifacts and unlocked Level 4!";
        nextLevelBtn.textContent = "Next Level (Level 4)";
        nextLevelBtn.style.display = "inline-block";
      } else {
        victoryTitleEl.textContent = "Level 4 Complete!";
        victoryDescEl.textContent = "You conquered the Astral Sanctum and mastered Artifact Trade!";
        nextLevelBtn.style.display = "none";
      }
      victoryPanelEl.classList.remove("hidden");
    }
  } else {
    player.walkTimer = 0;
  }
  // Smooth camera follow
  const targetCamX = Math.max(0, Math.min(worldWidth - canvas.width, player.x + player.width / 2 - canvas.width / 2));
  const targetCamY = Math.max(0, Math.min(worldHeight - canvas.height, player.y + player.height / 2 - canvas.height / 2));
  camera.x += (targetCamX - camera.x) * Math.min(1, dt * 8);
  camera.y += (targetCamY - camera.y) * Math.min(1, dt * 8);
}

function drawRoom() {
  const cols = Math.ceil(worldWidth / TILE_SIZE);
  const rows = Math.ceil(worldHeight / TILE_SIZE);

  // Floor tiles
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;
      const isBorder =
        row === 0 || row === rows - 1 || col === 0 || col === cols - 1;

      if (isBorder) {
        // Stone perimeter walls
        ctx.fillStyle = currentLevel === 1 ? "#2d323e" : currentLevel === 2 ? "#3a222b" : currentLevel === 3 ? "#1e2e2a" : "#29244a";
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = currentLevel === 1 ? "#21252f" : currentLevel === 2 ? "#26141b" : currentLevel === 3 ? "#131f1c" : "#1a1633";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      } else {
        // Checkerboard stone floor
        if (currentLevel === 1) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#232732" : "#20242e";
        } else if (currentLevel === 2) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#261c24" : "#21171f";
        } else if (currentLevel === 3) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#182422" : "#15201e";
        } else {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#191730" : "#141226";
        }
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

  drawGate();
}

function drawGate() {
  // Archway background
  ctx.fillStyle = gate.unlocked ? "#14262e" : "#1a1c23";
  ctx.fillRect(gate.x, gate.y, gate.width, gate.height);

  if (gate.unlocked) {
    // Glowing open passage
    ctx.fillStyle = `rgba(110, 198, 255, ${0.22 * gate.openProgress})`;
    ctx.fillRect(gate.x + 6, gate.y + 4, gate.width - 12, gate.height - 6);
  }

  // Sliding iron/gold bars
  const slideOffset = gate.openProgress * (gate.width / 2 - 4);
  ctx.fillStyle = "#8a6d3b";
  // Left door
  ctx.fillRect(gate.x, gate.y + 2, gate.width / 2 - slideOffset, gate.height - 4);
  // Right door
  ctx.fillRect(
    gate.x + gate.width / 2 + slideOffset,
    gate.y + 2,
    gate.width / 2 - slideOffset,
    gate.height - 4
  );

  // Archway frame
  ctx.strokeStyle = gate.unlocked ? "#6ec6ff" : "#f3c669";
  ctx.lineWidth = 3;
  ctx.strokeRect(gate.x, gate.y + 1, gate.width, gate.height - 2);

  // Prompt when player is near locked gate
  if (!gate.unlocked && isNearGate() && !tradeOpen) {
    const hasAllKeys = gate.requiredKeyIds.every((id) =>
      accessKeys.some((k) => k.id === id && k.owned)
    );
    const label = hasAllKeys
      ? "Press E to Unlock Gate"
      : `Locked (Needs ${gate.requiredKeyNames.join(" + ")})`;
    ctx.fillStyle = "rgba(17, 19, 26, 0.9)";
    ctx.fillRect(gate.x - 75, gate.height + 6, 230, 20);
    ctx.fillStyle = hasAllKeys ? "#6ec6ff" : "#f3c669";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, gate.x + gate.width / 2, gate.height + 20);
  }
}

function drawEnvironmentalObstacles() {
  for (const env of envObstacles) {
    if (env.type === "lava") {
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(env.x, env.y, env.width, env.height);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.strokeRect(env.x, env.y, env.width, env.height);
    } else if (env.type === "spikes") {
      ctx.fillStyle = "#334155";
      ctx.fillRect(env.x, env.y, env.width, env.height);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(env.x + 6, env.y + env.height - 6);
      ctx.lineTo(env.x + env.width / 2, env.y + 6);
      ctx.lineTo(env.x + env.width - 6, env.y + env.height - 6);
      ctx.closePath();
      ctx.fill();
    } else {
      // Pit
      ctx.fillStyle = "#0f1117";
      ctx.fillRect(env.x, env.y, env.width, env.height);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(env.x, env.y, env.width, env.height);
    }
  }
}

function drawShiftingAndMovingObstacles() {
  // Shifting barriers (timed pathways)
  for (const b of shiftingBarriers) {
    if (b.closedProgress > 0.05) {
      ctx.globalAlpha = 0.25 + 0.75 * b.closedProgress;
      ctx.fillStyle = b.closedProgress > 0.5 ? "#7c3aed" : "#6ec6ff";
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeStyle = "#ddd6fe";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = "rgba(110, 198, 255, 0.35)";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.setLineDash([]);
    }
  }

  // Moving solid obstacles
  for (const m of movingObstacles) {
    ctx.fillStyle = "#475569";
    ctx.fillRect(m.x, m.y, m.width, m.height);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(m.x, m.y, m.width, m.height);
  }
}

function drawMovingPlatforms() {
  for (const plat of movingPlatforms) {
    ctx.fillStyle = "#855836";
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    ctx.strokeStyle = "#f3c669";
    ctx.lineWidth = 2;
    ctx.strokeRect(plat.x, plat.y, plat.width, plat.height);
  }
}

function drawEnemies() {
  for (const e of enemies) {
    const cx = e.x + e.width / 2;
    const cy = e.y + e.height / 2;

    // Detection radius ring
    ctx.beginPath();
    ctx.arc(cx, cy, 115, 0, Math.PI * 2);
    ctx.strokeStyle = e.alerted ? "rgba(239, 68, 68, 0.45)" : "rgba(239, 68, 68, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Danger aura
    ctx.beginPath();
    ctx.arc(cx, cy, e.width * 0.75, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.fill();

    // Guardian body
    ctx.fillStyle = "#991b1b";
    ctx.beginPath();
    ctx.roundRect(e.x, e.y, e.width, e.height, 6);
    ctx.fill();
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(cx - 5, cy - 3, 3, 3);
    ctx.fillRect(cx + 2, cy - 3, 3, 3);
  }
}

function drawHazards(timeSec) {
  for (const h of hazards) {
    const pulse = 1 + Math.sin(timeSec * 6) * 0.15;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius * pulse + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#7f1d1d";
    ctx.stroke();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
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

  const nearbyStation = getNearbyTradingStation();
  if (nearbyStation && !tradeOpen) {
    ctx.fillStyle = "rgba(17, 19, 26, 0.88)";
    ctx.fillRect(nearbyStation.x + nearbyStation.width / 2 - 60, nearbyStation.y - 26, 120, 20);
    ctx.fillStyle = "#f8e3b0";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Press E to Trade", nearbyStation.x + nearbyStation.width / 2, nearbyStation.y - 12);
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

    const dist = Math.hypot(px - artifact.x, py - artifact.y);
    if (artifact.hidden && dist > 120) {
      // Hidden artifact: only faintly shimmer until player is nearby
      continue;
    }

    const bob = Math.sin(timeSec * 3 + artifact.x) * 3;
    const drawY = artifact.y + bob;

    // Glow (rare artifacts get a pulsing outer aura)
    if (artifact.rare) {
      const pulse = 1 + Math.sin(timeSec * 5 + artifact.x) * 0.2;
      ctx.beginPath();
      ctx.arc(artifact.x, drawY, (artifact.radius + 10) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(artifact.x, drawY, artifact.radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = artifact.rare ? "rgba(250, 204, 21, 0.24)" : "rgba(243, 198, 105, 0.16)";
    ctx.fill();

    // Artifact body
    drawArtifactShape(artifact, drawY);

    // Interaction prompt when player is nearby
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
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 12) % 2 === 0) {
    return; // Blink during invulnerability frames
  }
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

function drawMinimap() {
  const mapW = 140;
  const mapH = Math.round((worldHeight / worldWidth) * mapW);
  const pad = 12;
  const mx = canvas.width - mapW - pad;
  const my = canvas.height - mapH - pad;
  const sx = mapW / worldWidth;
  const sy = mapH / worldHeight;

  ctx.fillStyle = "rgba(15, 17, 23, 0.82)";
  ctx.fillRect(mx, my, mapW, mapH);
  ctx.strokeStyle = "rgba(243, 198, 105, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mx, my, mapW, mapH);

  // Obstacles & trading stations
  for (const obs of obstacles) {
    ctx.fillStyle = obs.type === "table" ? "#f3c669" : "#4b5563";
    ctx.fillRect(mx + obs.x * sx, my + obs.y * sy, Math.max(2, obs.width * sx), Math.max(2, obs.height * sy));
  }

  // Gate
  ctx.fillStyle = gate.unlocked ? "#6ec6ff" : "#f59e0b";
  ctx.fillRect(mx + gate.x * sx, my + gate.y * sy, Math.max(4, gate.width * sx), 4);

  // Visible artifacts
  for (const art of artifacts) {
    if (art.collected || art.hidden) continue;
    ctx.fillStyle = art.color;
    ctx.fillRect(mx + art.x * sx - 1.5, my + art.y * sy - 1.5, 3, 3);
  }

  // Player dot
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mx + (player.x + player.width / 2) * sx, my + (player.y + player.height / 2) * sy, 3, 0, Math.PI * 2);
  ctx.fill();
}

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawRoom();
  drawEnvironmentalObstacles();
  drawMovingPlatforms();
  drawShiftingAndMovingObstacles();
  drawObstacles();
  if (treasureChamber.active && !treasureChamber.unlocked) {
    const tx = treasureChamber.x + treasureChamber.width / 2;
    const ty = treasureChamber.y + treasureChamber.height / 2;
    if (Math.hypot(px - tx, py - ty) <= 75) {
      const hasGrandKey = specialCombos.some((c) => c.id === "sanctum-grand-key" && c.owned);
      const hasAllThreeRare = ["scepter", "eternity", "chalice"].every((id) =>
        artifacts.some((a) => a.id === id && a.collected)
      );
      if (hasGrandKey || hasAllThreeRare) {
        treasureChamber.unlocked = true;
        spawnGateParticles();
        playGateUnlockSound();
        statusTextEl.textContent = "THE TREASURE CHAMBER OPENS! Claim your victory!";
      } else {
        statusTextEl.textContent = "Treasure Chamber Locked! Combine Astral Scepter + Eternity Crown + Cosmic Chalice.";
      }
      return;
    }
  }

  if (specialGate.active && !specialGate.unlocked) {
    ctx.fillStyle = "#581c87";
    ctx.fillRect(specialGate.x, specialGate.y, specialGate.width, specialGate.height);
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 2;
    ctx.strokeRect(specialGate.x, specialGate.y, specialGate.width, specialGate.height);
  }

  if (treasureChamber.active) {
    const slide = treasureChamber.openProgress * (treasureChamber.width / 2 - 4);
    ctx.fillStyle = `rgba(250, 204, 21, ${0.25 * treasureChamber.openProgress})`;
    ctx.fillRect(treasureChamber.x, treasureChamber.y, treasureChamber.width, treasureChamber.height);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(treasureChamber.x, treasureChamber.y, treasureChamber.width / 2 - slide, treasureChamber.height);
    ctx.fillRect(treasureChamber.x + treasureChamber.width / 2 + slide, treasureChamber.y, treasureChamber.width / 2 - slide, treasureChamber.height);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(treasureChamber.x, treasureChamber.y, treasureChamber.width, treasureChamber.height);

    if (treasureChamber.unlocked && !treasureChamber.treasureCollected) {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(treasureChamber.x + treasureChamber.width / 2, treasureChamber.y + treasureChamber.height / 2, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawArtifacts(now / 1000);
  drawHazards(now / 1000);
  drawEnemies();
  drawPlayer();
  drawParticles();
  ctx.restore();

  // Damage flash overlay
  if (damageFlashTimer > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${damageFlashTimer * 1.4})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Timer warning visual feedback when <= 20s remain
  if (!levelComplete && !levelFailed && timeRemaining <= 20 && timeRemaining > 0) {
    const pulse = 0.25 + 0.25 * Math.sin((now / 1000) * 8);
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  }

  // Subtle environmental state tint overlay
  if (envBlend > 0.01) {
    ctx.fillStyle = `rgba(124, 58, 237, ${0.07 * envBlend})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  drawMinimap();

  requestAnimationFrame(gameLoop);
}

loadLevel(1);
requestAnimationFrame(gameLoop);
