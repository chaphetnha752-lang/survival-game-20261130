// Trạng thái game: một object duy nhất chứa mọi thứ (người chơi, quái, lửa trại,
// tài nguyên, túi đồ, điểm số). Các module khác đọc/ghi vào đây, main.js giữ nó.

import { CAMPFIRE_LIGHT_RADIUS, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { generateIsland, randomIslandPoint } from './world.js';

/** Túi đồ ban đầu: tay trắng, chỉ có một cây rìu và cái bụng đói dần. */
export function emptyInventory() {
  return { wood: 0, stone: 0, berries: 0, torches: 0 };
}

/** Tạo trạng thái mới tinh từ một hạt giống (dùng cho chơi mới + chụp ảnh). */
export function createGameState(seed) {
  const rng = createRandom(seed);
  const world = generateIsland(rng);
  const start = randomIslandPoint(rng, 200);
  return {
    seed,
    rng,
    world,
    // Đồng hồ: ngày 1, sáng sớm (timeOfDay 0.08 ~ 8 giờ sáng).
    day: 1,
    timeOfDay: 0.08,
    animTime: 0,
    player: {
      x: start.x,
      y: start.y,
      facing: 1,
      moving: false,
      walkPhase: 0,
      swingTimer: 0,
      hurtTimer: 0,
      gatherCooldown: 0,
      moveTarget: null,
      torchLit: false,
    },
    health: 100,
    hunger: 100,
    inventory: emptyInventory(),
    campfires: [],
    walls: [],
    wolves: [],
    imps: [],
    floatingTexts: [],
    message: '',
    messageTimer: 0,
    hintTimer: 0,
    score: 0,
    gatheredCount: 0,
    kills: 0,
    daysSurvived: 0,
    nightSpawned: false,
    gameOver: false,
    bestDays: 0,
  };
}

/** Đặt lại trạng thái về đầu game, giữ nguyên hạt giống để đảo không đổi. */
export function resetGameState(state) {
  const fresh = createGameState(state.seed);
  fresh.bestDays = state.bestDays;
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** Chữ nổi bay lên (vd "+3 Gỗ") tại một vị trí trong thế giới. */
export function addFloatingText(state, x, y, text, color) {
  state.floatingTexts.push({ x, y, text, color: color || '#fff6df', life: 1.2 });
  if (state.floatingTexts.length > 24) state.floatingTexts.shift();
}

/** Dòng thông báo ngắn ở giữa màn hình (vd "Cần 5 gỗ, 2 đá!"). */
export function showMessage(state, text) {
  state.message = text;
  state.messageTimer = 2.2;
}

/** Tổng điểm hiện tại: ngày sống sót + tài nguyên đã thu thập + quái đã hạ. */
export function currentScore(state) {
  return state.daysSurvived * 100 + state.gatheredCount * 2 + state.kills * 15;
}

/** Người chơi có đang đứng trong ánh lửa trại không (để hồi máu). */
export function isNearCampfire(state) {
  for (const fire of state.campfires) {
    if (Math.hypot(fire.x - state.player.x, fire.y - state.player.y) < CAMPFIRE_LIGHT_RADIUS) return true;
  }
  return false;
}

/** Vị trí đặt công trình: phía trước mặt người chơi một khoảng ngắn. */
export function buildSpotInFront(state, distance) {
  const p = state.player;
  return { x: p.x + p.facing * distance, y: p.y };
}

/** Đọc kỷ lục số ngày sống sót đã lưu (localStorage, lỗi thì thôi). */
export function readBestDays() {
  try {
    return Number.parseInt(window.localStorage.getItem('ember-isle-best-days') ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** Lưu kỷ lục số ngày sống sót (localStorage, lỗi thì thôi). */
export function saveBestDays(days) {
  try {
    window.localStorage.setItem('ember-isle-best-days', String(days));
  } catch {
    // Bộ nhớ trình duyệt tắt thì kỷ lục chỉ tồn tại trong phiên chơi này.
  }
}
