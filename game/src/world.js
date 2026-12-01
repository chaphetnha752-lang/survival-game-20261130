// Hòn đảo: hình dáng đảo, cây cối, đá, bụi quả, lửa trại, tường gỗ.
// Mọi thứ đều sinh từ hạt giống nên cùng một seed luôn ra cùng một đảo.

import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

/** Bán kính đảo theo góc: đảo là một hình blob tròn méo, tâm ở giữa bản đồ. */
export function islandRadiusAt(angle, wobble) {
  return 1 + 0.16 * Math.sin(angle * 3 + wobble) + 0.09 * Math.sin(angle * 5 + wobble * 2);
}

/** true khi điểm (x, y) nằm trên đất liền (không phải biển). */
export function isOnIsland(x, y) {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;
  const dx = (x - cx) / (WORLD_WIDTH * 0.42);
  const dy = (y - cy) / (WORLD_HEIGHT * 0.42);
  const angle = Math.atan2(dy, dx);
  const r = Math.hypot(dx, dy);
  return r < islandRadiusAt(angle, 1.7);
}

/** Một điểm ngẫu nhiên trên đảo (không quá gần mép biển). */
export function randomIslandPoint(rng, margin) {
  for (let tries = 0; tries < 60; tries += 1) {
    const x = rng.range(margin, WORLD_WIDTH - margin);
    const y = rng.range(margin, WORLD_HEIGHT - margin);
    if (isOnIsland(x, y)) return { x, y };
  }
  return { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 };
}

/** Sinh toàn bộ tài nguyên trên đảo: cây dừa, đá, bụi quả mọng, cỏ, hoa, sao biển. */
export function generateIsland(rng) {
  const trees = [];
  const rocks = [];
  const bushes = [];
  const decorations = [];

  for (let i = 0; i < 46; i += 1) {
    const p = randomIslandPoint(rng, 140);
    trees.push({
      kind: 'tree',
      x: p.x,
      y: p.y,
      hitsLeft: 3,
      sway: rng.range(0, Math.PI * 2),
      size: rng.range(0.85, 1.25),
      palm: rng.next() < 0.7,
    });
  }
  for (let i = 0; i < 26; i += 1) {
    const p = randomIslandPoint(rng, 120);
    rocks.push({
      kind: 'rock',
      x: p.x,
      y: p.y,
      hitsLeft: 3,
      size: rng.range(0.8, 1.3),
      rot: rng.range(0, Math.PI * 2),
    });
  }
  for (let i = 0; i < 20; i += 1) {
    const p = randomIslandPoint(rng, 120);
    bushes.push({
      kind: 'bush',
      x: p.x,
      y: p.y,
      hitsLeft: 2,
      size: rng.range(0.9, 1.2),
      regrowIn: 0,
    });
  }
  for (let i = 0; i < 90; i += 1) {
    const p = randomIslandPoint(rng, 90);
    decorations.push({
      kind: rng.pick(['grass', 'flower', 'shell']),
      x: p.x,
      y: p.y,
      rot: rng.range(0, Math.PI * 2),
      tint: rng.pick(['#ff8fb3', '#ffd23e', '#ffffff', '#c9a0ff']),
    });
  }
  return { trees, rocks, bushes, decorations };
}

/** Mỗi sáng mọc thêm vài cây/đá/bụi mới để đảo không bao giờ cạn tài nguyên. */
export function regrowIsland(world, rng) {
  const fresh = generateIsland(rng);
  world.trees.push(...fresh.trees.slice(0, 6));
  world.rocks.push(...fresh.rocks.slice(0, 4));
  world.bushes.push(...fresh.bushes.slice(0, 4));
  for (const bush of world.bushes) {
    if (bush.hitsLeft <= 0) {
      bush.hitsLeft = 2;
      bush.regrowIn = 0;
    }
  }
}

/** Tài nguyên thu thập được gần nhất trong tầm tay (cây/đá/bụi còn lượt chặt). */
export function nearestGatherable(state, x, y, range) {
  let best = null;
  let bestDist = range;
  const nodes = [...state.world.trees, ...state.world.rocks, ...state.world.bushes];
  for (const node of nodes) {
    if (node.hitsLeft <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/** Lửa trại gần nhất trong bán kính cho trước (để hồi máu, xua sói). */
export function nearestCampfire(state, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const fire of state.campfires) {
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = fire;
    }
  }
  return best;
}

/** true khi điểm này bị tường gỗ chặn (va chạm hình tròn - hình chữ nhật). */
export function blockedByWall(state, x, y, radius) {
  for (const wall of state.walls) {
    const half = 26;
    const cx = Math.max(wall.x - half, Math.min(x, wall.x + half));
    const cy = Math.max(wall.y - 14, Math.min(y, wall.y + 14));
    if (Math.hypot(x - cx, y - cy) < radius) return true;
  }
  return false;
}
