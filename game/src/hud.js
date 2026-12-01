// HUD và các màn hình: thanh máu/đói, ngày + mặt trời/mặt trăng, túi đồ,
// thông báo, màn hình tiêu đề, tạm dừng, game over. Chữ tiếng Việt, vẽ bằng canvas.

import { PALETTE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { celestialAngle, clockText, isNight, phaseName } from './daynight.js';
import { currentScore } from './state.js';

/** Khung panel mờ bo tròn dùng chung cho HUD. */
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

/** Một thanh chỉ số có nhãn + số (máu đỏ, đói cam). */
function statBar(ctx, x, y, w, label, value, color, dark) {
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText(label, x, y + 15);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x + 46, y + 3, w - 46, 14, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 46, y + 3, Math.max(0, (w - 46) * (value / 100)), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(value)}`, x + w - 5, y + 14);
  ctx.textAlign = 'left';
}

/** Vẽ mặt trời hoặc mặt trăng nhỏ trên mặt đồng hồ tròn. */
function drawCelestial(ctx, cx, cy, angle, night) {
  const x = cx + Math.cos(angle) * 26;
  const y = cy + Math.sin(angle) * 26;
  if (night) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d2b8';
    ctx.beginPath();
    ctx.arc(x - 3, y - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 4, y + 3, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
      ctx.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      ctx.stroke();
    }
  }
}

/** HUD trong lúc chơi: máu/đói trái trên, ngày + đồng hồ phải trên, túi đồ dưới. */
export function drawHud(ctx, state) {
  // Góc trái trên: máu + đói.
  panel(ctx, 14, 14, 250, 64);
  statBar(ctx, 26, 22, 226, 'Máu', state.health, '#e63950', '#7a1f2b');
  statBar(ctx, 26, 48, 226, 'Đói', state.hunger, '#ff8c2e', '#8a4a12');

  // Góc phải trên: ngày, buổi, giờ, mặt trời/mặt trăng.
  panel(ctx, VIEW_WIDTH - 264, 14, 250, 86);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Ngày ${state.day}`, VIEW_WIDTH - 252, 36);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`${phaseName(state.timeOfDay)} · ${clockText(state.timeOfDay)}`, VIEW_WIDTH - 252, 58);
  ctx.fillText(`Điểm: ${currentScore(state)}`, VIEW_WIDTH - 252, 80);
  // Đồng hồ tròn: vạch chia ngày/đêm + mặt trời/mặt trăng chạy vòng.
  const cx = VIEW_WIDTH - 44;
  const cy = 46;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Nửa đêm tô tối.
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, 29, celestialAngle(0.62), celestialAngle(1.0));
  ctx.closePath();
  ctx.fillStyle = 'rgba(10,23,48,0.85)';
  ctx.fill();
  drawCelestial(ctx, cx, cy, celestialAngle(state.timeOfDay), isNight(state.timeOfDay));

  // Dưới cùng: túi đồ 4 ô — Gỗ, Đá, Quả, Đuốc.
  const slots = [
    { key: 'wood', label: 'Gỗ', count: state.inventory.wood, draw: drawWoodIcon },
    { key: 'stone', label: 'Đá', count: state.inventory.stone, draw: drawStoneIcon },
    { key: 'berries', label: 'Quả', count: state.inventory.berries, draw: drawBerryIcon },
    { key: 'torches', label: 'Đuốc', count: state.inventory.torches, draw: drawTorchIcon },
  ];
  const slotW = 92;
  const totalW = slots.length * slotW + (slots.length - 1) * 10;
  let sx = (VIEW_WIDTH - totalW) / 2;
  const sy = VIEW_HEIGHT - 66;
  for (const slot of slots) {
    panel(ctx, sx, sy, slotW, 52);
    slot.draw(ctx, sx + 20, sy + 26);
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${slot.count}`, sx + 42, sy + 31);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(slot.label, sx + 42, sy + 16);
    sx += slotW + 10;
  }

  // Thanh phím tắt gợi ý (mờ dần sau vài giây đầu game).
  ctx.save();
  ctx.globalAlpha = state.hintTimer > 0 ? 1 : 0.55;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText(
    'WASD / Mũi tên: đi · E: thu thập · Q: đống lửa · B: tường gỗ · T: đuốc · F: ăn quả · Space: chém · P: tạm dừng',
    VIEW_WIDTH / 2,
    VIEW_HEIGHT - 78,
  );
  ctx.restore();

  // Thông báo giữa màn hình.
  if (state.messageTimer > 0 && state.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(state.message).width;
    panel(ctx, VIEW_WIDTH / 2 - tw / 2 - 16, 92, tw + 32, 34);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(state.message, VIEW_WIDTH / 2, 115);
    ctx.restore();
  }

  // Cảnh báo đói/máu thấp.
  if (state.hunger < 25 && !state.gameOver) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.animTime * 5);
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8fb3';
    ctx.fillText('Đang đói! Nhấn F để ăn quả mọng.', VIEW_WIDTH / 2, 150);
    ctx.restore();
  }
  if (isNight(state.timeOfDay) && state.campfires.length === 0 && !state.gameOver) {
    ctx.save();
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(state.animTime * 4);
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb066';
    ctx.fillText('Trời tối rồi! Đốt lửa trại (Q) để xua sói.', VIEW_WIDTH / 2, 172);
    ctx.restore();
  }
}

/** Icon khúc gỗ. */
function drawWoodIcon(ctx, x, y) {
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 5, 20, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#d9a05b';
  ctx.beginPath();
  ctx.arc(x + 10, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.arc(x + 10, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Icon hòn đá. */
function drawStoneIcon(ctx, x, y) {
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 6);
  ctx.lineTo(x - 7, y - 7);
  ctx.lineTo(x + 3, y - 9);
  ctx.lineTo(x + 10, y - 2);
  ctx.lineTo(x + 7, y + 7);
  ctx.closePath();
  ctx.fill();
}

/** Icon quả mọng. */
function drawBerryIcon(ctx, x, y) {
  ctx.fillStyle = '#e63950';
  ctx.beginPath();
  ctx.arc(x - 4, y - 2, 5, 0, Math.PI * 2);
  ctx.arc(x + 5, y + 2, 5, 0, Math.PI * 2);
  ctx.arc(x + 1, y - 6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c8a3f';
  ctx.beginPath();
  ctx.arc(x + 1, y - 9, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Icon đuốc. */
function drawTorchIcon(ctx, x, y) {
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 9);
  ctx.lineTo(x, y - 3);
  ctx.stroke();
  ctx.fillStyle = PALETTE.fireOrange;
  ctx.beginPath();
  ctx.arc(x, y - 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireYellow;
  ctx.beginPath();
  ctx.arc(x, y - 7, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** Lớp phủ tối + chữ lớn ở giữa (dùng cho tiêu đề, tạm dừng, game over). */
function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 14, 30, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

/** Màn hình tiêu đề: tên game, hướng dẫn, kỷ lục, phím bắt đầu. */
export function drawTitleScreen(ctx, state) {
  overlay(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('ĐẢO LỬA', VIEW_WIDTH / 2, 190);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— EMBER ISLE —', VIEW_WIDTH / 2, 232);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Một mình trên đảo hoang. Ngày thu thập, đêm chống sói, lửa trại là bạn thân.', VIEW_WIDTH / 2, 272);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '16px sans-serif';
  const lines = [
    'WASD / Mũi tên — di chuyển (hoặc click chuột để đi tới)',
    'E — chặt cây, đào đá, hái quả · Space — chém rìu đuổi sói',
    'Q — đốt lửa trại (5 gỗ + 2 đá) · B — dựng tường gỗ (3 gỗ)',
    'T — chế đuốc (2 gỗ) · F — ăn quả mọng khi đói · P — tạm dừng',
    '',
    'Ban ngày thu thập, ban đêm sói và quỷ lửa kéo tới.',
    'Đứng gần lửa trại để hồi máu. Đói cạn thì mất máu dần.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_WIDTH / 2, 318 + i * 26);
  });
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.animTime * 3);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Nhấn SPACE hoặc CLICK để bắt đầu', VIEW_WIDTH / 2, 560);
  ctx.restore();
  if (state.bestDays > 0) {
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`Kỷ lục của bạn: sống sót ${state.bestDays} ngày`, VIEW_WIDTH / 2, 600);
  }
}

/** Màn hình tạm dừng. */
export function drawPausedScreen(ctx, state) {
  overlay(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('TẠM DỪNG', VIEW_WIDTH / 2, 300);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`Ngày ${state.day} · Điểm ${currentScore(state)} · Gỗ ${state.inventory.wood} · Đá ${state.inventory.stone} · Quả ${state.inventory.berries}`, VIEW_WIDTH / 2, 344);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Nhấn P hoặc SPACE để chơi tiếp', VIEW_WIDTH / 2, 400);
}

/** Màn hình game over: số ngày sống sót, điểm, chơi lại. */
export function drawGameOverScreen(ctx, state) {
  overlay(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('BẠN ĐÃ GỤC NGÃ', VIEW_WIDTH / 2, 250);
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '20px sans-serif';
  ctx.fillText(`Bạn đã sống sót ${state.daysSurvived} ngày trên Đảo Lửa.`, VIEW_WIDTH / 2, 306);
  ctx.fillText(`Điểm: ${currentScore(state)} · Đã thu thập ${state.gatheredCount} lần · Đã hạ ${state.kills} con quái.`, VIEW_WIDTH / 2, 340);
  if (state.daysSurvived >= state.bestDays && state.daysSurvived > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Kỷ lục mới!', VIEW_WIDTH / 2, 376);
  }
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.animTime * 3);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Nhấn SPACE hoặc CLICK để chơi lại', VIEW_WIDTH / 2, 440);
  ctx.restore();
}
