// Mối đe dọa: sói xám và quỷ lửa. Ban đêm chúng xuất hiện ở rìa đảo, đuổi theo
// người chơi; lửa trại giữ chúng lùi lại ngoài vòng sáng; chạm vào thì mất máu.

import {
  CAMPFIRE_LIGHT_RADIUS,
  HURT_INVULN_SECONDS,
  IMP_HEALTH,
  IMP_SPEED,
  IMP_TOUCH_DAMAGE,
  SCORE_PER_KILL,
  WOLF_BITE_DAMAGE,
  WOLF_HEALTH,
  WOLF_SPEED,
} from './config.js';
import { isNight } from './daynight.js';
import { blockedByWall, isOnIsland, randomIslandPoint } from './world.js';
import { addFloatingText, currentScore, showMessage } from './state.js';
import { playHurtSound, playWolfHowlSound } from './audio.js';

/** Số sói của một đêm: đêm càng muộn, bầy càng đông. */
export function wolvesForNight(day) {
  return Math.min(6, 1 + Math.floor(day / 2));
}

/** Quỷ lửa chỉ xuất hiện từ đêm thứ hai trở đi. */
export function impsForNight(day) {
  return day >= 2 ? Math.min(4, day - 1) : 0;
}

/** Sinh bầy quái đêm nay ở rìa đảo, xa người chơi một khoảng. */
export function spawnNightThreats(state) {
  const rng = state.rng;
  const wolves = wolvesForNight(state.day);
  const imps = impsForNight(state.day);
  for (let i = 0; i < wolves; i += 1) {
    const p = randomIslandPoint(rng, 100);
    state.wolves.push({
      kind: 'wolf',
      x: p.x,
      y: p.y,
      health: WOLF_HEALTH,
      maxHealth: WOLF_HEALTH,
      biteCooldown: 0,
      flashTimer: 0,
      phase: rng.range(0, Math.PI * 2),
      circling: 0,
    });
  }
  for (let i = 0; i < imps; i += 1) {
    const p = randomIslandPoint(rng, 100);
    state.imps.push({
      kind: 'imp',
      x: p.x,
      y: p.y,
      health: IMP_HEALTH,
      maxHealth: IMP_HEALTH,
      touchCooldown: 0,
      flashTimer: 0,
      phase: rng.range(0, Math.PI * 2),
    });
  }
  if (wolves + imps > 0) {
    showMessage(state, `Đêm ${state.day}: ${wolves} con sói${imps > 0 ? ` và ${imps} quỷ lửa` : ''} đang tới!`);
    playWolfHowlSound();
  }
}

/** Sói có đang đứng trong ánh lửa trại không (nó sẽ không dám xông vào). */
function wolfRepelledByFire(state, wolf) {
  for (const fire of state.campfires) {
    if (Math.hypot(fire.x - wolf.x, fire.y - wolf.y) < CAMPFIRE_LIGHT_RADIUS) return fire;
  }
  return null;
}

/** Đuổi một con quái về phía người chơi, trừ khi lửa trại chặn đường nó. */
function chasePlayer(state, creature, speed, dt) {
  const p = state.player;
  const dx = p.x - creature.x;
  const dy = p.y - creature.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return dist;
  const fire = wolfRepelledByFire(state, creature);
  if (fire) {
    // Đứng ngoài vòng sáng, đi vòng vòng chờ lửa tắt — không xông vào lửa.
    const fx = creature.x - fire.x;
    const fy = creature.y - fire.y;
    const fd = Math.hypot(fx, fy) || 1;
    const want = CAMPFIRE_LIGHT_RADIUS + 12;
    const radial = (want - fd) / want;
    const tangent = creature.circling % 2 === 0 ? 1 : -1;
    creature.x += ((fx / fd) * radial + (-fy / fd) * tangent * 0.6) * speed * 0.6 * dt;
    creature.y += ((fy / fd) * radial + (fx / fd) * tangent * 0.6) * speed * 0.6 * dt;
    creature.circling += dt;
    return dist;
  }
  const step = speed * dt;
  const nx = creature.x + (dx / dist) * step;
  const ny = creature.y + (dy / dist) * step;
  if (isOnIsland(nx, creature.y) && !blockedByWall(state, nx, creature.y, 14)) creature.x = nx;
  if (isOnIsland(creature.x, ny) && !blockedByWall(state, creature.x, ny, 14)) creature.y = ny;
  return dist;
}

/** Cắn người chơi khi đủ gần (có thời gian chờ giữa hai lần cắn). */
function bitePlayer(state, creature, damage, dt) {
  const p = state.player;
  creature.biteCooldown -= dt;
  const dist = Math.hypot(p.x - creature.x, p.y - creature.y);
  if (dist < 30 && creature.biteCooldown <= 0 && p.hurtTimer <= 0) {
    creature.biteCooldown = 1.1;
    p.hurtTimer = HURT_INVULN_SECONDS;
    state.health -= damage;
    addFloatingText(state, p.x, p.y - 40, `-${damage} Máu!`, '#ff5a5a');
    playHurtSound();
    // Bị cắn thì văng ra một chút.
    const dx = p.x - creature.x;
    const dy = p.y - creature.y;
    const d = Math.hypot(dx, dy) || 1;
    p.x += (dx / d) * 18;
    p.y += (dy / d) * 18;
  }
}

/** Cập nhật toàn bộ quái: đuổi theo, cắn, chết thì biến mất và cộng điểm. */
export function updateEnemies(state, dt) {
  if (isNight(state.timeOfDay) && !state.nightSpawned) {
    state.nightSpawned = true;
    spawnNightThreats(state);
  }
  if (!isNight(state.timeOfDay)) {
    // Trời sáng: sói và quỷ lửa rút về rừng, đêm sau lại tới.
    state.nightSpawned = false;
    state.wolves = [];
    state.imps = [];
    return;
  }
  for (const wolf of state.wolves) {
    if (wolf.health <= 0) continue;
    wolf.phase += dt * 6;
    if (wolf.flashTimer > 0) wolf.flashTimer -= dt;
    chasePlayer(state, wolf, WOLF_SPEED, dt);
    bitePlayer(state, wolf, WOLF_BITE_DAMAGE, dt);
  }
  for (const imp of state.imps) {
    if (imp.health <= 0) continue;
    imp.phase += dt * 8;
    if (imp.flashTimer > 0) imp.flashTimer -= dt;
    chasePlayer(state, imp, IMP_SPEED, dt);
    bitePlayer(state, imp, IMP_TOUCH_DAMAGE, dt);
  }
  const deadWolves = state.wolves.filter((w) => w.health <= 0).length;
  const deadImps = state.imps.filter((i) => i.health <= 0).length;
  if (deadWolves + deadImps > 0) {
    state.kills += deadWolves + deadImps;
    state.score = currentScore(state);
    addFloatingText(
      state,
      state.player.x,
      state.player.y - 56,
      `Đã hạ ${deadWolves + deadImps} con! +${(deadWolves + deadImps) * SCORE_PER_KILL} điểm`,
      '#ffd23e',
    );
  }
  state.wolves = state.wolves.filter((w) => w.health > 0);
  state.imps = state.imps.filter((i) => i.health > 0);
}
