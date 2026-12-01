// Đảo Lửa — Ember Isle: mọi hằng số cân bằng game nằm ở đây, một chỗ duy nhất.
// Đổi số ở đây là đổi nhịp game (ngày dài bao lâu, đói nhanh cỡ nào, sói mạnh ra sao).

/** Kích thước khung vẽ cố định (canvas nội bộ), tỉ lệ 16:9. */
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

/** Kích thước hòn đảo (thế giới lớn hơn màn hình, camera đi theo người chơi). */
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;

/** Một ngày trong game dài bao nhiêu giây thật (ngày + đêm). */
export const DAY_LENGTH_SECONDS = 100;
/** Phần ngày trong một chu kỳ (0..1): trước mốc này là ban ngày. */
export const DAY_FRACTION = 0.62;
/** Hoàng hôn bắt đầu ở mốc này của chu kỳ ngày. */
export const DUSK_FRACTION = 0.55;

/** Bước vật lý cố định của vòng lặp game. */
export const STEP = 1 / 60;

/** Tốc độ di chuyển của người chơi (pixel/giây). */
export const PLAYER_SPEED = 235;
/** Bán kính va chạm của người chơi. */
export const PLAYER_RADIUS = 17;
/** Tầm thu thập: nút E chỉ chạm tới tài nguyên trong khoảng này. */
export const GATHER_RANGE = 64;
/** Thời gian chờ giữa hai lần thu thập (giây). */
export const GATHER_COOLDOWN = 0.35;

/** Chi phí xây dựng. */
export const CAMPFIRE_COST = { wood: 5, stone: 2 };
export const WALL_COST = { wood: 3 };
export const TORCH_COST = { wood: 2 };
/** Số đống lửa tối đa trên đảo cùng lúc. */
export const MAX_CAMPFIRES = 5;
/** Bán kính ánh sáng lửa trại giữ sói lùi lại. */
export const CAMPFIRE_LIGHT_RADIUS = 175;
/** Bán kính ánh sáng đuốc cầm tay. */
export const TORCH_LIGHT_RADIUS = 120;

/** Đói giảm hết 100 điểm trong từng này giây. */
export const HUNGER_DRAIN_SECONDS = 300;
/** Một quả mọng hồi lại bao nhiêu điểm đói. */
export const BERRY_FOOD_VALUE = 28;
/** Máu hồi mỗi giây khi đứng gần lửa trại. */
export const REGEN_NEAR_FIRE = 4;
/** Máu hồi mỗi giây khi no (đói trên 50) và không bị thương. */
export const REGEN_WHEN_FED = 0.6;
/** Máu mất mỗi giây khi đói cạn (đói = 0). */
export const STARVE_DAMAGE = 2.5;

/** Sói cắn một phát mất bao nhiêu máu. */
export const WOLF_BITE_DAMAGE = 12;
/** Quỷ lửa chạm vào mất bao nhiêu máu. */
export const IMP_TOUCH_DAMAGE = 8;
/** Thời gian bất tử ngắn sau khi bị cắn (giây), để không mất máu dồn dập. */
export const HURT_INVULN_SECONDS = 0.9;
/** Rìu chém một phát gây bao nhiêu sát thương. */
export const AXE_DAMAGE = 14;
/** Tầm chém của rìu. */
export const AXE_RANGE = 62;
/** Máu của sói / quỷ lửa. */
export const WOLF_HEALTH = 42;
export const IMP_HEALTH = 20;
/** Tốc độ sói / quỷ lửa. */
export const WOLF_SPEED = 132;
export const IMP_SPEED = 168;

/** Điểm: mỗi ngày sống sót, mỗi lần thu thập, mỗi con quái hạ được. */
export const SCORE_PER_DAY = 100;
export const SCORE_PER_GATHER = 2;
export const SCORE_PER_KILL = 15;

/** Màu chủ đạo của game: biển ngọc, cát ấm, lửa cam, đêm xanh đậm. */
export const PALETTE = {
  seaDeep: '#0b5a6b',
  sea: '#17808f',
  seaLight: '#2fa8a0',
  sand: '#e9cd8f',
  sandDark: '#d9b878',
  grass: '#7fae5a',
  grassDark: '#6b9a4c',
  leaf: '#3f8f4f',
  leafLight: '#5cb368',
  trunk: '#8a5a33',
  rock: '#9aa3ad',
  rockDark: '#6f7780',
  fireOrange: '#ff8c2e',
  fireYellow: '#ffd23e',
  night: '#0a1730',
  hudPanel: 'rgba(12, 24, 40, 0.72)',
  hudBorder: 'rgba(255, 220, 150, 0.55)',
  textLight: '#fff6df',
  textDark: '#3a2a18',
};
