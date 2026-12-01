// Các cảnh chụp ảnh (?shot=day|dusk|night|build): đặt game vào đúng trạng thái
// cần chụp bằng cách chơi thật các luật từ đầu (không vẽ giả), rồi đứng yên một
// khung hình. Cùng một seed luôn cho cùng một khung hình.

import { buildCampfire, gatherNearest } from './player.js';
import { createGameState } from './state.js';
import { isOnIsland } from './world.js';

/** Tìm một điểm trống quanh (cx, cy): không cây/đá/bụi nào trong `radius` px. */
function clearSpotNear(state, cx, cy, radius) {
  const nodes = [...state.world.trees, ...state.world.rocks, ...state.world.bushes];
  for (let r = 0; r <= 420; r += 60) {
    for (let a = 0; a < 8; a += 1) {
      const ang = (a / 8) * Math.PI * 2 + r * 0.7;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r * 0.8;
      if (!isOnIsland(x, y)) continue;
      let clear = true;
      for (const n of nodes) {
        if (n.hitsLeft > 0 && Math.hypot(n.x - x, n.y - y) < radius) {
          clear = false;
          break;
        }
      }
      if (clear) return { x, y };
    }
  }
  return { x: cx, y: cy };
}

/** Chọn cây để chụp cảnh chặt cây: chỗ đứng thoáng (không đá/bụi kề bên) và gần bờ biển. */
function bestTreeForDayShot(state) {
  const others = [...state.world.rocks, ...state.world.bushes];
  let best = null;
  let bestScore = -1;
  for (const t of state.world.trees) {
    if (t.hitsLeft <= 0) continue;
    const sx = t.x - 44;
    const sy = t.y + 10;
    let minD = 9999;
    for (const n of others) minD = Math.min(minD, Math.hypot(n.x - sx, n.y - sy));
    let nearCoast = 0;
    for (const [dx, dy] of [[300, 0], [-300, 0], [0, 260], [0, -260], [220, 180], [-220, -180]]) {
      if (!isOnIsland(t.x + dx, t.y + dy)) {
        nearCoast = 1;
        break;
      }
    }
    const score = minD + nearCoast * 200;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

/**
 * Dựng cảnh chụp theo tên (day, dusk, night, build) trên một trạng thái mới tinh.
 * Trả về { state, screen } để main.js vẽ đúng một khung hình đó.
 */
export function stageShot(name) {
  const seed = 7;
  const state = createGameState(seed);
  state.hintTimer = 0;

  if (name === 'day') {
    // Ngày 1 buổi sáng: người chơi đang chặt cây gần bờ biển, túi đã có ít đồ.
    state.timeOfDay = 0.16;
    state.inventory.wood = 6;
    state.inventory.stone = 4;
    state.inventory.berries = 3;
    const tree = bestTreeForDayShot(state);
    if (tree) {
      state.player.x = tree.x - 44;
      state.player.y = tree.y + 10;
      state.player.facing = 1;
      state.player.swingTimer = 0.2;
      gatherNearest(state);
      state.player.swingTimer = 0.2;
    }
    state.animTime = 3.2;
    return { state, screen: 'play' };
  }

  if (name === 'dusk') {
    // Hoàng hôn: lửa trại đã cháy ở chỗ trống, người chơi đứng sưởi bên lửa.
    state.timeOfDay = 0.6;
    state.inventory.wood = 9;
    state.inventory.stone = 6;
    state.inventory.berries = 5;
    state.inventory.torches = 1;
    state.player.torchLit = true;
    state.gatheredCount = 9;
    const spot = clearSpotNear(state, state.player.x, state.player.y, 100);
    state.player.x = spot.x;
    state.player.y = spot.y;
    buildCampfire(state);
    const fire = state.campfires[0];
    // Đứng sưởi dưới lửa, ở chỗ trống (không đứng sau thân cây).
    const stand = clearSpotNear(state, fire.x, fire.y + 72, 60);
    state.player.x = stand.x;
    state.player.y = stand.y;
    state.player.facing = 1;
    state.animTime = 5.7;
    return { state, screen: 'play' };
  }

  if (name === 'night') {
    // Đêm ngày 2: hai lửa trại, ba sói + một quỷ lửa lảng vảng ngoài vòng sáng.
    state.day = 2;
    state.timeOfDay = 0.8;
    state.health = 78;
    state.hunger = 64;
    state.inventory.wood = 14;
    state.inventory.stone = 8;
    state.inventory.berries = 6;
    state.inventory.torches = 1;
    state.player.torchLit = true;
    state.daysSurvived = 1;
    state.gatheredCount = 14;
    state.kills = 2;
    const spot = { x: state.player.x, y: state.player.y };
    state.campfires.push({ x: spot.x - 40, y: spot.y - 30, lit: true, flame: 1.2 });
    state.campfires.push({ x: spot.x + 130, y: spot.y + 60, lit: true, flame: 4.4 });
    state.player.x = spot.x - 40;
    state.player.y = spot.y - 30 + 74;
    state.player.facing = 1;
    state.wolves = [
      { kind: 'wolf', x: spot.x + 190, y: spot.y - 90, health: 42, maxHealth: 42, biteCooldown: 0, flashTimer: 0, phase: 1.1, circling: 0 },
      { kind: 'wolf', x: spot.x + 210, y: spot.y + 40, health: 30, maxHealth: 42, biteCooldown: 0, flashTimer: 0.12, phase: 2.4, circling: 1 },
      { kind: 'wolf', x: spot.x - 190, y: spot.y + 110, health: 42, maxHealth: 42, biteCooldown: 0, flashTimer: 0, phase: 0.3, circling: 0 },
    ];
    state.imps = [
      { kind: 'imp', x: spot.x + 150, y: spot.y + 130, health: 20, maxHealth: 20, touchCooldown: 0, flashTimer: 0, phase: 0.9 },
    ];
    state.nightSpawned = true;
    state.animTime = 8.4;
    return { state, screen: 'play' };
  }

  if (name === 'build') {
    // Ban ngày: lửa trại + ba đoạn tường thành góc trú ẩn, bóng ma tường đang xem trước.
    state.timeOfDay = 0.3;
    state.inventory.wood = 12;
    state.inventory.stone = 8;
    state.inventory.berries = 7;
    state.inventory.torches = 1;
    state.gatheredCount = 11;
    const base = clearSpotNear(state, state.player.x, state.player.y, 110);
    state.campfires.push({ x: base.x, y: base.y - 10, lit: true, flame: 2.2 });
    state.walls.push({ x: base.x - 90, y: base.y - 40 });
    state.walls.push({ x: base.x - 90, y: base.y + 30 });
    state.walls.push({ x: base.x - 20, y: base.y - 70 });
    state.player.x = base.x + 10;
    state.player.y = base.y + 44;
    state.player.facing = 1;
    // Bóng ma tường đang xem trước (vẽ bằng cờ riêng, render.js đọc).
    const ghost = clearSpotNear(state, base.x + 92, base.y + 20, 60);
    state.ghostWall = { x: ghost.x, y: ghost.y };
    state.animTime = 4.1;
    return { state, screen: 'play' };
  }

  // Tên lạ thì về cảnh ngày mặc định.
  state.timeOfDay = 0.16;
  state.animTime = 2.0;
  return { state, screen: 'play' };
}
