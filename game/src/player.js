// Người chơi: di chuyển, thu thập, xây dựng, chém rìu, ăn quả, đói và hồi máu.
// Mọi hành động của người chơi đều qua đây, để main.js chỉ việc gọi.

import {
  AXE_DAMAGE,
  AXE_RANGE,
  BERRY_FOOD_VALUE,
  CAMPFIRE_COST,
  CAMPFIRE_LIGHT_RADIUS,
  GATHER_COOLDOWN,
  GATHER_RANGE,
  HUNGER_DRAIN_SECONDS,
  MAX_CAMPFIRES,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  REGEN_NEAR_FIRE,
  REGEN_WHEN_FED,
  STARVE_DAMAGE,
  TORCH_COST,
  WALL_COST,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { blockedByWall, isOnIsland, nearestCampfire, nearestGatherable } from './world.js';import { addFloatingText, buildSpotInFront, currentScore, isNearCampfire, showMessage } from './state.js';
import { playBuildSound, playEatSound, playGatherSound, playHitSound, playPickSound } from './audio.js';

/** Di chuyển người chơi theo hướng nhập vào (hoặc click-to-move), chặn ở mép biển và tường. */
export function movePlayer(state, dir, dt) {
  const p = state.player;
  let mx = dir.x;
  let my = dir.y;
  if (mx === 0 && my === 0 && p.moveTarget) {
    const dx = p.moveTarget.x - p.x;
    const dy = p.moveTarget.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      p.moveTarget = null;
    } else {
      mx = dx / dist;
      my = dy / dist;
    }
  }
  p.moving = mx !== 0 || my !== 0;
  if (!p.moving) return;
  if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  p.walkPhase += dt * 11;
  const step = PLAYER_SPEED * dt;
  const nx = p.x + mx * step;
  const ny = p.y + my * step;
  // Chỉ đi trên đất liền, không lội ra biển, không xuyên tường gỗ.
  if (isOnIsland(nx, p.y) && !blockedByWall(state, nx, p.y, PLAYER_RADIUS)) p.x = nx;
  if (isOnIsland(p.x, ny) && !blockedByWall(state, p.x, ny, PLAYER_RADIUS)) p.y = ny;
  p.x = Math.max(20, Math.min(WORLD_WIDTH - 20, p.x));
  p.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, p.y));
}

/** Chặt cây / đào đá / hái quả gần nhất: mỗi lần chặt được một ít, hết lượt thì cây đổ. */
export function gatherNearest(state) {
  const p = state.player;
  if (p.gatherCooldown > 0) return;
  const node = nearestGatherable(state, p.x, p.y, GATHER_RANGE);
  if (!node) {
    showMessage(state, 'Lại gần cây, đá hoặc bụi quả rồi nhấn E để thu thập!');
    return;
  }
  p.gatherCooldown = GATHER_COOLDOWN;
  p.swingTimer = 0.28;
  node.hitsLeft -= 1;
  if (node.kind === 'tree') {
    state.inventory.wood += 3;
    state.gatheredCount += 1;
    addFloatingText(state, node.x, node.y - 30, '+3 Gỗ', '#ffd23e');
    playGatherSound();
    if (node.hitsLeft <= 0) addFloatingText(state, node.x, node.y - 52, 'Cây đã đốn xong!', '#fff6df');
  } else if (node.kind === 'rock') {
    state.inventory.stone += 2;
    state.gatheredCount += 1;
    addFloatingText(state, node.x, node.y - 26, '+2 Đá', '#dfe6ec');
    playGatherSound();
    if (node.hitsLeft <= 0) addFloatingText(state, node.x, node.y - 48, 'Đá đã đào hết!', '#fff6df');
  } else {
    state.inventory.berries += 2;
    state.gatheredCount += 1;
    addFloatingText(state, node.x, node.y - 26, '+2 Quả mọng', '#ff8fb3');
    playPickSound();
    if (node.hitsLeft <= 0) {
      node.regrowIn = 1;
      addFloatingText(state, node.x, node.y - 48, 'Bụi quả sẽ mọc lại vào sáng mai', '#fff6df');
    }
  }
  state.score = currentScore(state);
}

/** Đốt một đống lửa trại trước mặt: tốn gỗ + đá, sáng đêm, xua sói, hồi máu. */
export function buildCampfire(state) {
  const inv = state.inventory;
  if (state.campfires.length >= MAX_CAMPFIRES) {
    showMessage(state, `Đã đủ ${MAX_CAMPFIRES} đống lửa trên đảo rồi!`);
    return;
  }
  if (inv.wood < CAMPFIRE_COST.wood || inv.stone < CAMPFIRE_COST.stone) {
    showMessage(state, `Đốt lửa cần ${CAMPFIRE_COST.wood} gỗ và ${CAMPFIRE_COST.stone} đá!`);
    return;
  }
  inv.wood -= CAMPFIRE_COST.wood;
  inv.stone -= CAMPFIRE_COST.stone;
  const spot = buildSpotInFront(state, 44);
  state.campfires.push({ x: spot.x, y: spot.y, lit: true, flame: Math.random() * 10 });
  addFloatingText(state, spot.x, spot.y - 34, 'Lửa trại đã cháy!', '#ff8c2e');
  playBuildSound();
}

/** Dựng một đoạn tường gỗ trước mặt: tốn gỗ, chặn sói (và cả người chơi). */
export function buildWall(state) {
  const inv = state.inventory;
  if (inv.wood < WALL_COST.wood) {
    showMessage(state, `Dựng tường cần ${WALL_COST.wood} gỗ!`);
    return;
  }
  const spot = buildSpotInFront(state, 46);
  if (!isOnIsland(spot.x, spot.y)) {
    showMessage(state, 'Không dựng tường ngoài biển được!');
    return;
  }
  inv.wood -= WALL_COST.wood;
  state.walls.push({ x: spot.x, y: spot.y });
  addFloatingText(state, spot.x, spot.y - 30, 'Tường gỗ đã dựng!', '#d9a05b');
  playBuildSound();
}

/** Chế một cây đuốc cầm tay: tốn gỗ, soi sáng một vòng nhỏ quanh người vào ban đêm. */
export function craftTorch(state) {
  const inv = state.inventory;
  if (inv.wood < TORCH_COST.wood) {
    showMessage(state, `Chế đuốc cần ${TORCH_COST.wood} gỗ!`);
    return;
  }
  inv.wood -= TORCH_COST.wood;
  inv.torches += 1;
  state.player.torchLit = true;
  addFloatingText(state, state.player.x, state.player.y - 40, 'Đã chế đuốc!', '#ffd23e');
  playBuildSound();
}

/** Ăn một quả mọng trong túi: hồi đói ngay lập tức. */
export function eatBerry(state) {
  if (state.inventory.berries <= 0) {
    showMessage(state, 'Hết quả mọng rồi — hái ở bụi quả màu đỏ!');
    return;
  }
  state.inventory.berries -= 1;
  state.hunger = Math.min(100, state.hunger + BERRY_FOOD_VALUE);
  addFloatingText(state, state.player.x, state.player.y - 40, `+${BERRY_FOOD_VALUE} Đói`, '#ff8fb3');
  playEatSound();
}

/** Chém rìu về phía trước mặt: trúng sói/quỷ lửa trong tầm thì chúng mất máu. */
export function swingAxe(state) {
  const p = state.player;
  if (p.swingTimer > 0.05) return;
  p.swingTimer = 0.32;
  const hitX = p.x + p.facing * 34;
  const hitY = p.y;
  let hitAnything = false;
  for (const wolf of state.wolves) {
    if (wolf.health <= 0) continue;
    if (Math.hypot(wolf.x - hitX, wolf.y - hitY) < AXE_RANGE) {
      wolf.health -= AXE_DAMAGE;
      wolf.flashTimer = 0.15;
      wolf.x += p.facing * 14;
      hitAnything = true;
      addFloatingText(state, wolf.x, wolf.y - 26, `-${AXE_DAMAGE}`, '#ffd23e');
    }
  }
  for (const imp of state.imps) {
    if (imp.health <= 0) continue;
    if (Math.hypot(imp.x - hitX, imp.y - hitY) < AXE_RANGE) {
      imp.health -= AXE_DAMAGE;
      imp.flashTimer = 0.15;
      imp.x += p.facing * 16;
      hitAnything = true;
      addFloatingText(state, imp.x, imp.y - 22, `-${AXE_DAMAGE}`, '#ffd23e');
    }
  }
  if (hitAnything) playHitSound();
}

/** Đói giảm dần theo thời gian; đói cạn thì mất máu; gần lửa hoặc đang no thì hồi máu. */
export function updateVitals(state, dt) {
  const p = state.player;
  state.hunger = Math.max(0, state.hunger - (100 / HUNGER_DRAIN_SECONDS) * dt);
  if (state.hunger <= 0) {
    state.health -= STARVE_DAMAGE * dt;
  } else if (isNearCampfire(state)) {
    state.health = Math.min(100, state.health + REGEN_NEAR_FIRE * dt);
  } else if (state.hunger > 50) {
    state.health = Math.min(100, state.health + REGEN_WHEN_FED * dt);
  }
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
  if (p.gatherCooldown > 0) p.gatherCooldown -= dt;
  if (p.swingTimer > 0) p.swingTimer -= dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.hintTimer > 0) state.hintTimer -= dt;
  for (const text of state.floatingTexts) {
    text.life -= dt;
    text.y -= 26 * dt;
  }
  state.floatingTexts = state.floatingTexts.filter((t) => t.life > 0);
  if (state.health <= 0) {
    state.health = 0;
    state.gameOver = true;
  }
}

/** Lửa trại có đang soi sáng người chơi không (đuốc hoặc lửa trại gần). */
export function playerLightRadius(state) {
  let radius = 0;
  if (state.player.torchLit && state.inventory.torches > 0) radius = 120;
  const fire = nearestCampfire(state, state.player.x, state.player.y, CAMPFIRE_LIGHT_RADIUS + 60);
  if (fire) radius = Math.max(radius, 90);
  return radius;
}
