// Bàn phím + chuột: đọc phím đang giữ, ghi lại phím vừa nhấn (edge) để các hành
// động một lần (thu thập, xây, tấn công, tạm dừng) không bị lặp liên tục.

// Mã hành động một lần (bitmask), main.js đọc qua takeActions().
export const ACTION_GATHER = 1;
export const ACTION_BUILD_FIRE = 2;
export const ACTION_BUILD_WALL = 4;
export const ACTION_ATTACK = 8;
export const ACTION_EAT = 16;
export const ACTION_TORCH = 32;
export const ACTION_PAUSE = 64;
export const ACTION_CONFIRM = 128;
export const ACTION_MUTE = 256;

const KEY_ACTIONS = {
  KeyE: ACTION_GATHER,
  KeyQ: ACTION_BUILD_FIRE,
  KeyB: ACTION_BUILD_WALL,
  Space: ACTION_ATTACK,
  KeyF: ACTION_EAT,
  KeyT: ACTION_TORCH,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM,
  KeyM: ACTION_MUTE,
};

/** Tạo bộ đọc input gắn vào canvas; trả về hướng di chuyển + hành động vừa nhấn. */
export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  /** Điểm chuột click gần nhất (tọa độ trong canvas), để click-to-move. */
  let clickPoint = null;
  /** Vị trí chuột hiện tại (tọa độ trong canvas), để xem trước vị trí xây. */
  let mousePoint = null;

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      if (!event.repeat) queued |= action;
      event.preventDefault();
    }
    held.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onMouseDown(event) {
    clickPoint = canvasPoint(event);
  }

  function onMouseMove(event) {
    mousePoint = canvasPoint(event);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  return {
    /** Hướng di chuyển từ phím WASD / mũi tên, đã chuẩn hóa (x, y). */
    moveDirection() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    /** Các hành động vừa nhấn kể từ lần đọc trước (đọc xong là xóa). */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** Điểm click-to-move gần nhất, đọc xong là xóa (null nếu không có). */
    takeClickPoint() {
      const point = clickPoint;
      clickPoint = null;
      return point;
    },
    /** Vị trí chuột hiện tại (null nếu chuột chưa vào canvas). */
    mousePoint() {
      return mousePoint;
    },
  };
}
