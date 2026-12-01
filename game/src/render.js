// Vẽ thế giới: biển, đảo, cây đá, lửa trại, người chơi, sói, quỷ lửa,
// rồi phủ lớp sáng/tối theo ngày đêm (đêm tối, lửa trại phát sáng).
// Toàn bộ hình vẽ bằng canvas thuần, không ảnh ngoài, không font ngoài.

import {
  CAMPFIRE_LIGHT_RADIUS,
  PALETTE,
  TORCH_LIGHT_RADIUS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { daylightAt, isNight } from './daynight.js';
import { islandRadiusAt } from './world.js';

/** Tạo canvas phụ dùng cho lớp ánh sáng ban đêm. */
function makeLayer() {
  const layer = document.createElement('canvas');
  layer.width = VIEW_WIDTH;
  layer.height = VIEW_HEIGHT;
  return layer;
}

let lightLayer = null;

/** Tính vị trí camera đi theo người chơi, kẹp trong biên thế giới. */
export function cameraFor(state) {
  const p = state.player;
  const x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, p.x - VIEW_WIDTH / 2));
  const y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, p.y - VIEW_HEIGHT / 2));
  return { x, y };
}

/** Vẽ biển: nền xanh ngọc + sóng lăn tăn + bọt trắng quanh mép đảo. */
function drawSea(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, PALETTE.seaLight);
  grad.addColorStop(0.5, PALETTE.sea);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Sóng: các vòng cung mờ trôi theo thời gian.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const wx = ((i * 173 + time * 12) % (VIEW_WIDTH + 160)) - 80;
    const wy = (i * 97) % VIEW_HEIGHT;
    ctx.beginPath();
    ctx.arc(wx, wy, 26 + (i % 3) * 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  // Bọt trắng quanh mép đảo.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
    const r = islandRadiusAt(a, 1.7);
    const px = WORLD_WIDTH / 2 + Math.cos(a) * r * WORLD_WIDTH * 0.42 - cam.x;
    const py = WORLD_HEIGHT / 2 + Math.sin(a) * r * WORLD_HEIGHT * 0.42 - cam.y;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

/** Vẽ đảo: bãi cát viền ngoài, thảm cỏ bên trong, vài mảng cát khô. */
function drawIsland(ctx, cam) {
  const cx = WORLD_WIDTH / 2 - cam.x;
  const cy = WORLD_HEIGHT / 2 - cam.y;
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
    const r = islandRadiusAt(a, 1.7);
    const px = cx + Math.cos(a) * r * WORLD_WIDTH * 0.42;
    const py = cy + Math.sin(a) * r * WORLD_HEIGHT * 0.42;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.sand;
  ctx.fill();

  // Thảm cỏ: đảo nhỏ hơn một chút, cùng hình blob.
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
    const r = islandRadiusAt(a, 1.7) * 0.88;
    const px = cx + Math.cos(a) * r * WORLD_WIDTH * 0.42;
    const py = cy + Math.sin(a) * r * WORLD_HEIGHT * 0.42;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.grass;
  ctx.fill();

  // Mảng cỏ đậm + bãi cát khô cho mặt đất đỡ trống.
  ctx.fillStyle = PALETTE.grassDark;
  for (const [ox, oy, rad] of [[-420, -260, 150], [380, 180, 170], [120, -380, 120], [-180, 330, 130]]) {
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rad, rad * 0.7, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.sandDark;
  for (const [ox, oy, rad] of [[-300, 240, 90], [420, -200, 80], [60, 120, 70]]) {
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rad, rad * 0.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Vẽ cỏ, hoa, vỏ sò rải rác trên đảo. */
function drawDecorations(ctx, cam, decorations) {
  for (const d of decorations) {
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    if (x < -20 || x > VIEW_WIDTH + 20 || y < -20 || y > VIEW_HEIGHT + 20) continue;
    if (d.kind === 'grass') {
      ctx.strokeStyle = '#5d8a42';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x - 7, y - 9);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 11);
      ctx.moveTo(x + 5, y);
      ctx.lineTo(x + 7, y - 9);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = d.tint;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(d.rot);
      ctx.fillStyle = '#fff2d6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/** Vẽ một cây dừa (thân cong + tàu lá) hoặc cây lá rộng. */
function drawTree(ctx, x, y, tree, time) {
  const sway = Math.sin(time * 1.4 + tree.sway) * 3;
  const s = tree.size;
  // Bóng đổ.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 8, 22 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  if (tree.palm) {
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.quadraticCurveTo(x + sway, y - 22 * s, x + sway * 1.6, y - 44 * s);
    ctx.stroke();
    const topX = x + sway * 1.6;
    const topY = y - 44 * s;
    ctx.strokeStyle = PALETTE.leaf;
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 22 * s,
        topY + Math.sin(a) * 14 * s - 8,
        topX + Math.cos(a) * 34 * s,
        topY + Math.sin(a) * 22 * s + 6,
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.arc(topX - 5, topY + 4, 4 * s, 0, Math.PI * 2);
    ctx.arc(topX + 5, topY + 4, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(x - 4 * s, y - 22 * s, 8 * s, 30 * s);
    ctx.fillStyle = PALETTE.leafLight;
    ctx.beginPath();
    ctx.arc(x, y - 34 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(x - 14 * s, y - 24 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(x + 14 * s, y - 24 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath();
    ctx.arc(x, y - 40 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cây sắp đổ thì nghiêng hẳn và nhạt đi.
  if (tree.hitsLeft === 1) {
    ctx.fillStyle = 'rgba(255,210,62,0.9)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 58 * s);
  }
}

/** Vẽ tảng đá xám có vết nứt khi sắp vỡ. */
function drawRock(ctx, x, y, rock) {
  const s = rock.size;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 8, 20 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(-18 * s, 8 * s);
  ctx.lineTo(-14 * s, -10 * s);
  ctx.lineTo(2 * s, -16 * s);
  ctx.lineTo(18 * s, -6 * s);
  ctx.lineTo(14 * s, 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(-18 * s, 8 * s);
  ctx.lineTo(14 * s, 9 * s);
  ctx.lineTo(10 * s, 2 * s);
  ctx.lineTo(-10 * s, 2 * s);
  ctx.closePath();
  ctx.fill();
  if (rock.hitsLeft === 1) {
    ctx.strokeStyle = '#3d444c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -12 * s);
    ctx.lineTo(0, -2 * s);
    ctx.lineTo(-6 * s, 6 * s);
    ctx.stroke();
  }
  ctx.restore();
}

/** Vẽ bụi quả mọng: lá xanh + quả đỏ, hết quả thì chỉ còn lá. */
function drawBush(ctx, x, y, bush) {
  const s = bush.size;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 20 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c8a3f';
  ctx.beginPath();
  ctx.arc(x - 10 * s, y - 4 * s, 11 * s, 0, Math.PI * 2);
  ctx.arc(x + 10 * s, y - 4 * s, 11 * s, 0, Math.PI * 2);
  ctx.arc(x, y - 12 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  if (bush.hitsLeft > 0) {
    ctx.fillStyle = '#e63950';
    for (const [ox, oy] of [[-8, -8], [6, -14], [12, -2], [-2, -2], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(x + ox * s, y + oy * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Vẽ lửa trại: vòng đá, củi, ngọn lửa ba lớp nhấp nháy theo thời gian. */
function drawCampfire(ctx, x, y, fire, time) {
  const flick = Math.sin(time * 9 + fire.flame) * 2 + Math.sin(time * 13 + fire.flame * 2) * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Vòng đá.
  ctx.fillStyle = PALETTE.rock;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 12, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Củi xếp chéo.
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 6);
  ctx.lineTo(x + 12, y - 6);
  ctx.moveTo(x + 12, y + 6);
  ctx.lineTo(x - 12, y - 6);
  ctx.stroke();
  if (fire.lit) {
    // Ngọn lửa: lớp ngoài cam, giữa vàng, lõi trắng vàng.
    ctx.fillStyle = '#ff6a00';
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 2);
    ctx.quadraticCurveTo(x - 12, y - 22 - flick, x, y - 30 - flick * 1.4);
    ctx.quadraticCurveTo(x + 12, y - 22 - flick, x + 13, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireOrange;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 2);
    ctx.quadraticCurveTo(x - 8, y - 16 - flick, x, y - 22 - flick);
    ctx.quadraticCurveTo(x + 8, y - 16 - flick, x + 9, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireYellow;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 2);
    ctx.quadraticCurveTo(x - 4, y - 10 - flick * 0.7, x, y - 14 - flick * 0.7);
    ctx.quadraticCurveTo(x + 4, y - 10 - flick * 0.7, x + 5, y + 2);
    ctx.closePath();
    ctx.fill();
  }
}

/** Vẽ tường gỗ: ba cọc nhọn buộc ngang bằng dây. */
function drawWall(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8763e';
  for (const ox of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.moveTo(x + ox - 7, y + 12);
    ctx.lineTo(x + ox - 7, y - 16);
    ctx.lineTo(x + ox, y - 24);
    ctx.lineTo(x + ox + 7, y - 16);
    ctx.lineTo(x + ox + 7, y + 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x - 24, y - 8, 48, 4);
}

/** Vẽ người chơi: bóng, thân áo xanh, đầu đội nón rơm, rìu khi chém. */
function drawPlayer(ctx, x, y, player, time) {
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  const flash = player.hurtTimer > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chân bước.
  ctx.fillStyle = '#5b3a1e';
  const stepSwing = player.moving ? Math.sin(player.walkPhase) * 5 : 0;
  ctx.fillRect(x - 8 + stepSwing, y + 4, 6, 9);
  ctx.fillRect(x + 2 - stepSwing, y + 4, 6, 9);
  // Thân áo.
  ctx.fillStyle = flash ? '#ff8a8a' : '#2e8b8b';
  ctx.beginPath();
  ctx.arc(x, y - 2 + bob * 0.4, 13, 0, Math.PI * 2);
  ctx.fill();
  // Đầu + nón rơm.
  ctx.fillStyle = flash ? '#ffb0a0' : '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - 18 + bob * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath();
  ctx.ellipse(x, y - 22 + bob * 0.4, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 23 + bob * 0.4, 7, Math.PI, 0);
  ctx.fill();
  // Mắt nhìn theo hướng đi.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + player.facing * 4, y - 19 + bob * 0.4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Rìu: vung khi chém, còn lại cầm bên hông.
  const swing = player.swingTimer > 0 ? (0.32 - player.swingTimer) / 0.32 : 0;
  const armAngle = player.swingTimer > 0 ? -2.2 + swing * 3.4 : 0.5;
  const handX = x + player.facing * 14;
  const handY = y - 4 + bob * 0.4;
  const axeX = handX + Math.cos(armAngle) * player.facing * 16;
  const axeY = handY + Math.sin(armAngle) * 16;
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(axeX, axeY);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(axeX, axeY, 6, 0, Math.PI * 2);
  ctx.fill();
  // Đuốc cầm tay: que + lửa nhỏ, soi sáng ban đêm.
  if (player.torchLit) {
    const tx = x - player.facing * 14;
    const ty = y - 6 + bob * 0.4;
    ctx.strokeStyle = '#7a4a22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx, ty - 6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fireOrange;
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 5 + Math.sin(time * 11) * 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireYellow;
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Vẽ sói xám: thân dài, tai nhọn, đuôi, mắt đỏ lúc đêm. */
function drawWolf(ctx, x, y, wolf, time) {
  const run = Math.sin(wolf.phase) * 3;
  const flash = wolf.flashTimer > 0;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = flash ? '#d8d8d8' : '#7d838c';
  const dark = flash ? '#bbbbbb' : '#5d636c';
  // Đuôi.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 2);
  ctx.quadraticCurveTo(x - 30, y - 6 + run, x - 28, y - 14 + run);
  ctx.stroke();
  // Thân.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chân.
  ctx.fillStyle = dark;
  ctx.fillRect(x - 14 + run, y + 6, 5, 8);
  ctx.fillRect(x + 8 - run, y + 6, 5, 8);
  // Đầu + tai.
  const dir = 1;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x + 20 * dir, y - 6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 14);
  ctx.lineTo(x + 16, y - 24);
  ctx.lineTo(x + 21, y - 14);
  ctx.closePath();
  ctx.fill();
  // Mõm + mắt đỏ.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(x + 28, y - 3, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(x + 22, y - 8, 2, 0, Math.PI * 2);
  ctx.fill();
  // Thanh máu nhỏ trên đầu khi đã bị thương.
  if (wolf.health < wolf.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 16, y - 30, 32, 5);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(x - 15, y - 29, 30 * (wolf.health / wolf.maxHealth), 3);
  }
}

/** Vẽ quỷ lửa: khối lửa nhỏ có mắt, nhảy tưng tưng, phát sáng. */
function drawImp(ctx, x, y, imp, time) {
  const hop = Math.abs(Math.sin(imp.phase)) * -6;
  const flash = imp.flashTimer > 0;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const glow = ctx.createRadialGradient(x, y - 8 + hop, 2, x, y - 8 + hop, 26);
  glow.addColorStop(0, 'rgba(255,140,46,0.55)');
  glow.addColorStop(1, 'rgba(255,140,46,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 8 + hop, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffd23e' : '#ff6a00';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 4 + hop);
  ctx.quadraticCurveTo(x - 11, y - 16 + hop, x, y - 22 + hop);
  ctx.quadraticCurveTo(x + 11, y - 16 + hop, x + 10, y + 4 + hop);
  ctx.closePath();
  ctx.fill();
  // Mắt trắng + đồng tử đen, lúc nào cũng nhìn người chơi.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 4, y - 8 + hop, 3, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 8 + hop, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x - 4, y - 8 + hop, 1.4, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 8 + hop, 1.4, 0, Math.PI * 2);
  ctx.fill();
  if (imp.health < imp.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 12, y - 28 + hop, 24, 4);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(x - 11, y - 27 + hop, 22 * (imp.health / imp.maxHealth), 2);
  }
}

/** Vẽ chữ nổi bay lên ("+3 Gỗ", "-12 Máu!"). */
function drawFloatingTexts(ctx, cam, texts) {
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(t.text, t.x - cam.x, t.y - cam.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x - cam.x, t.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

/** Phủ lớp tối ban đêm + khoét lỗ sáng quanh lửa trại, đuốc, người chơi. */
function drawNightLight(ctx, state, cam) {
  const daylight = daylightAt(state.timeOfDay);
  const darkness = 1 - daylight;
  if (darkness < 0.04) return;
  if (!lightLayer) lightLayer = makeLayer();
  const lctx = lightLayer.getContext('2d');
  lctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(8, 20, 48, ${0.78 * darkness})`;
  lctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Khoét sáng: lửa trại, đuốc, và một vòng nhỏ quanh người chơi.
  lctx.globalCompositeOperation = 'destination-out';
  const punch = (x, y, radius) => {
    const g = lctx.createRadialGradient(x, y, 8, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.6)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(x, y, radius, 0, Math.PI * 2);
    lctx.fill();
  };
  for (const fire of state.campfires) {
    if (fire.lit) punch(fire.x - cam.x, fire.y - cam.y, CAMPFIRE_LIGHT_RADIUS);
  }
  if (state.player.torchLit && state.inventory.torches > 0) {
    punch(state.player.x - cam.x, state.player.y - cam.y, TORCH_LIGHT_RADIUS);
  }
  punch(state.player.x - cam.x, state.player.y - cam.y, 70);
  ctx.drawImage(lightLayer, 0, 0);
  // Ánh cam ấm phủ lên vùng quanh lửa trại (để lửa trông phát sáng thật).
  lctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const fire of state.campfires) {
    if (!fire.lit) continue;
    const g = ctx.createRadialGradient(fire.x - cam.x, fire.y - cam.y, 4, fire.x - cam.x, fire.y - cam.y, CAMPFIRE_LIGHT_RADIUS * 0.85);
    g.addColorStop(0, `rgba(255,150,50,${0.5 * (0.4 + darkness * 0.6)})`);
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fire.x - cam.x, fire.y - cam.y, CAMPFIRE_LIGHT_RADIUS * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Vẽ sao trên trời lúc đêm (sao cố định theo hạt giống, nhấp nháy nhẹ). */
function drawStars(ctx, state) {
  if (!isNight(state.timeOfDay)) return;
  const daylight = daylightAt(state.timeOfDay);
  const alpha = Math.min(1, (1 - daylight) * 1.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 70; i += 1) {
    const sx = ((i * 211 + state.seed * 7) % VIEW_WIDTH);
    const sy = ((i * 137 + state.seed * 13) % (VIEW_HEIGHT * 0.55));
    const tw = 0.5 + 0.5 * Math.sin(state.animTime * 2 + i);
    ctx.globalAlpha = alpha * (0.4 + 0.6 * tw);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

/** Vẽ toàn bộ thế giới (chưa có HUD): biển, đảo, tài nguyên, công trình, nhân vật, quái, ánh sáng. */
export function drawWorld(ctx, state) {
  const cam = cameraFor(state);
  const time = state.animTime;
  drawSea(ctx, cam, time);
  drawIsland(ctx, cam);
  drawDecorations(ctx, cam, state.world.decorations);
  // Vẽ theo thứ tự y (thấp trước, cao sau) cho đúng chiều sâu.
  const drawables = [];
  for (const t of state.world.trees) if (t.hitsLeft > 0) drawables.push({ y: t.y, draw: (c) => drawTree(c, t.x - cam.x, t.y - cam.y, t, time) });
  for (const r of state.world.rocks) if (r.hitsLeft > 0) drawables.push({ y: r.y, draw: (c) => drawRock(c, r.x - cam.x, r.y - cam.y, r) });
  for (const b of state.world.bushes) drawables.push({ y: b.y, draw: (c) => drawBush(c, b.x - cam.x, b.y - cam.y, b) });
  for (const w of state.walls) drawables.push({ y: w.y, draw: (c) => drawWall(c, w.x - cam.x, w.y - cam.y) });
  // Bóng ma tường đang xem trước khi xây (ảnh chụp cảnh build): vẽ mờ, viền vàng.
  if (state.ghostWall) {
    const g = state.ghostWall;
    drawables.push({
      y: g.y,
      draw: (c) => {
        c.save();
        c.globalAlpha = 0.55;
        drawWall(c, g.x - cam.x, g.y - cam.y);
        c.globalAlpha = 0.9;
        c.strokeStyle = '#ffd23e';
        c.lineWidth = 2;
        c.setLineDash([6, 4]);
        c.strokeRect(g.x - cam.x - 26, g.y - cam.y - 26, 52, 40);
        c.setLineDash([]);
        c.restore();
      },
    });
  }
  for (const f of state.campfires) drawables.push({ y: f.y, draw: (c) => drawCampfire(c, f.x - cam.x, f.y - cam.y, f, time) });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: (c) => drawWolf(c, wolf.x - cam.x, wolf.y - cam.y, wolf, time) });
  for (const imp of state.imps) drawables.push({ y: imp.y, draw: (c) => drawImp(c, imp.x - cam.x, imp.y - cam.y, imp, time) });
  drawables.push({ y: state.player.y, draw: (c) => drawPlayer(c, state.player.x - cam.x, state.player.y - cam.y, state.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw(ctx);
  drawFloatingTexts(ctx, cam, state.floatingTexts);
  drawStars(ctx, state);
  drawNightLight(ctx, state, cam);
}
