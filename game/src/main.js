// Đảo Lửa — Ember Isle: khởi động + vòng lặp chính.
// Màn hình: title -> play <-> paused -> over -> play lại.
// ?seed=N cố định hòn đảo. ?shot=day|dusk|night|build (+&seed=N) dựng một cảnh
// chụp ảnh rồi vẽ đúng khung đó và bật window.__shotReady cho trình duyệt chụp.

import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { advanceClock, isNight } from './daynight.js';
import { createGameState, readBestDays, resetGameState, saveBestDays } from './state.js';
import { createInput, ACTION_ATTACK, ACTION_BUILD_FIRE, ACTION_BUILD_WALL, ACTION_CONFIRM, ACTION_EAT, ACTION_GATHER, ACTION_MUTE, ACTION_PAUSE, ACTION_TORCH } from './input.js';
import { buildCampfire, buildWall, craftTorch, eatBerry, gatherNearest, movePlayer, swingAxe, updateVitals } from './player.js';
import { updateEnemies } from './enemies.js';
import { regrowIsland } from './world.js';
import { drawWorld } from './render.js';
import { drawGameOverScreen, drawHud, drawPausedScreen, drawTitleScreen } from './hud.js';
import { stageShot } from './shots.js';
import { playDawnSound, toggleMute, unlockAudio } from './audio.js';

/** Khung hình dài nhất vòng lặp bù kịp; tab ẩn lâu thì bỏ qua, không tua lại. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const ctx = canvas.getContext('2d');

/** Một bước vật lý: đồng hồ, người chơi, quái, đói/máu. Dùng chung cho chơi thật và chụp ảnh. */
export function stepGame(state, dt) {
  state.animTime += dt;
  const wasNight = isNight(state.timeOfDay);
  const newDays = advanceClock(state, dt);
  if (newDays > 0) {
    state.daysSurvived += 1;
    regrowIsland(state.world, state.rng);
    playDawnSound();
  }
  if (!wasNight && isNight(state.timeOfDay)) {
    // Hoàng hôn vừa dứt: quái đêm sắp xuất hiện (enemies.js lo việc sinh).
  }
  updateEnemies(state, dt);
  updateVitals(state, dt);
}

/** Vẽ một khung hình đầy đủ: thế giới + HUD + màn hình đang đứng (nếu có). */
function drawFrame(state, screen) {
  drawWorld(ctx, state);
  if (screen === 'play' || screen === 'paused') drawHud(ctx, state);
  if (screen === 'title') drawTitleScreen(ctx, state);
  else if (screen === 'paused') drawPausedScreen(ctx, state);
  else if (screen === 'over') drawGameOverScreen(ctx, state);
}

/** Chế độ chụp ảnh: dựng cảnh, vẽ hai khung cho chắc, báo sẵn sàng. */
function runShot(name) {
  const { state, screen } = stageShot(name);
  state.bestDays = readBestDays();
  let painted = 0;
  function paint() {
    drawFrame(state, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Chế độ chơi thật. */
function runGame() {
  const state = createGameState(seed);
  state.bestDays = readBestDays();
  state.hintTimer = 9;
  const input = createInput(canvas);
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGameState(state);
    state.bestDays = readBestDays();
    state.hintTimer = 9;
    accumulator = 0;
    screen = 'play';
    announce('Đang chơi. Ban ngày hãy thu thập gỗ, đá, quả mọng.');
  }

  function endGame() {
    screen = 'over';
    if (state.daysSurvived > state.bestDays) {
      state.bestDays = state.daysSurvived;
      saveBestDays(state.bestDays);
    }
    announce(`Game over. Bạn sống sót ${state.daysSurvived} ngày.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMute();
      announce(muted ? 'Đã tắt tiếng.' : 'Đã bật tiếng.');
    }
    if (screen === 'title' || screen === 'over') {
      // Space (chém) cũng bắt đầu/chơi lại cho đúng hướng dẫn trên màn hình.
      if (actions & (ACTION_CONFIRM | ACTION_ATTACK)) {
        unlockAudio();
        startGame();
      }
      return;
    }
    if (screen === 'paused') {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_ATTACK)) {
        screen = 'play';
        announce('Tiếp tục chơi.');
      }
      return;
    }
    // Đang chơi:
    if (actions & ACTION_PAUSE) {
      screen = 'paused';
      announce('Đã tạm dừng.');
      return;
    }
    if (actions & ACTION_GATHER) gatherNearest(state);
    if (actions & ACTION_BUILD_FIRE) buildCampfire(state);
    if (actions & ACTION_BUILD_WALL) buildWall(state);
    if (actions & ACTION_TORCH) craftTorch(state);
    if (actions & ACTION_EAT) eatBerry(state);
    if (actions & ACTION_ATTACK) swingAxe(state);
    const click = input.takeClickPoint();
    if (click) {
      unlockAudio();
      // Click vào quái gần thì chém, còn không thì đi tới điểm đó.
      const camX = Math.max(0, Math.min(2600 - VIEW_WIDTH, state.player.x - VIEW_WIDTH / 2));
      const camY = Math.max(0, Math.min(1800 - VIEW_HEIGHT, state.player.y - VIEW_HEIGHT / 2));
      const wx = click.x + camX;
      const wy = click.y + camY;
      const nearEnemy =
        state.wolves.some((w) => Math.hypot(w.x - wx, w.y - wy) < 46) ||
        state.imps.some((i) => Math.hypot(i.x - wx, i.y - wy) < 40);
      if (nearEnemy) {
        state.player.facing = wx >= state.player.x ? 1 : -1;
        swingAxe(state);
      } else {
        state.player.moveTarget = { x: wx, y: wy };
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === 'title') {
      // Màn hình tiêu đề vẫn cho thế giới chạy nền nhẹ (cây đung đưa, sóng vỗ).
      state.animTime += Math.min(accumulator, MAX_FRAME);
      accumulator = 0;
    } else if (screen === 'play') {
      while (accumulator >= STEP) {
        movePlayer(state, input.moveDirection(), STEP);
        stepGame(state, STEP);
        accumulator -= STEP;
        if (state.gameOver) {
          endGame();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    drawFrame(state, screen);
  }

  // Ẩn tab giữa chừng thì tự tạm dừng, quái không cắn lén.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Đã tạm dừng.');
    }
  });

  // Click chuột trên màn hình tiêu đề / game over cũng bắt đầu chơi lại.
  canvas.addEventListener('mousedown', () => {
    if (screen === 'title' || screen === 'over') {
      unlockAudio();
      startGame();
    }
  });

  // Cửa sổ kiểm tra nhỏ cho người làm game (và cho test tự động): đọc trạng
  // thái + màn hình hiện tại. Không ảnh hưởng gì tới lối chơi.
  window.__emberIsle = {
    state,
    get screen() {
      return screen;
    },
  };

  announce('Đảo Lửa. Nhấn Space hoặc click để bắt đầu.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
