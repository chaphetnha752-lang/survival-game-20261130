// Âm thanh tự tạo bằng WebAudio: chỉ là các tiếng bíp ngắn tổng hợp trong code,
// không file nhạc nào, không tải gì từ mạng. Im lặng hoàn toàn nếu trình duyệt
// chặn audio hoặc người chơi tắt tiếng (phím M).

let audioContext = null;
let muted = false;

/** Mở AudioContext sau thao tác đầu tiên của người chơi (trình duyệt yêu cầu vậy). */
export function unlockAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** Một nốt bíp: tần số trượt từ `fromHz` xuống `toHz` trong `seconds` giây. */
function blip(fromHz, toHz, seconds, type, volume) {
  if (muted || !audioContext || audioContext.state !== 'running') return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Âm thanh là phần phụ: lỗi thì bỏ qua, game vẫn chơi bình thường.
  }
}

/** Tiếng chặt cây / đào đá: cộc, trầm. */
export function playGatherSound() {
  blip(190, 90, 0.09, 'triangle', 0.16);
  globalThis.setTimeout(() => blip(320, 180, 0.07, 'sine', 0.1), 40);
}

/** Tiếng hái quả: nhẹ, cao. */
export function playPickSound() {
  blip(660, 880, 0.12, 'sine', 0.12);
}

/** Tiếng đặt lửa trại / dựng tường: hai nhịp gỗ. */
export function playBuildSound() {
  blip(150, 110, 0.1, 'square', 0.1);
  globalThis.setTimeout(() => blip(120, 80, 0.12, 'square', 0.1), 90);
}

/** Tiếng rìu chém trúng: xoẹt ngắn. */
export function playHitSound() {
  blip(520, 140, 0.08, 'sawtooth', 0.1);
}

/** Tiếng bị sói cắn: trầm, gắt. */
export function playHurtSound() {
  blip(220, 60, 0.22, 'sawtooth', 0.16);
}

/** Tiếng ăn quả: hai nốt vui. */
export function playEatSound() {
  blip(500, 700, 0.09, 'sine', 0.12);
  globalThis.setTimeout(() => blip(700, 950, 0.1, 'sine', 0.1), 80);
}

/** Tiếng sói tru lúc đêm xuống: hú dài, trầm. */
export function playWolfHowlSound() {
  blip(300, 520, 0.7, 'sine', 0.07);
  globalThis.setTimeout(() => blip(520, 260, 0.8, 'sine', 0.06), 650);
}

/** Tiếng gà gáy... à không, tiếng chuông ngày mới: sáng, trong. */
export function playDawnSound() {
  blip(523, 523, 0.12, 'sine', 0.1);
  globalThis.setTimeout(() => blip(659, 659, 0.12, 'sine', 0.1), 120);
  globalThis.setTimeout(() => blip(784, 784, 0.2, 'sine', 0.1), 240);
}
