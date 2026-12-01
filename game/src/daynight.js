// Chu kỳ ngày/đêm: đồng hồ trong game, mức sáng, mặt trời/mặt trăng.
// `timeOfDay` chạy 0..1 trong một ngày: 0 = bình minh, 0.62 = hoàng hôn,
// 0.62..1 = đêm. Mức sáng 1 = trưa nắng, 0 = nửa đêm.

import { DAY_FRACTION, DAY_LENGTH_SECONDS, DUSK_FRACTION } from './config.js';

/** Mức sáng (0..1) tại một thời điểm trong ngày: sáng dần, tối dần mượt mà. */
export function daylightAt(timeOfDay) {
  if (timeOfDay < DUSK_FRACTION) {
    // Sáng sớm lên tới trưa: 0.75 -> 1.
    const t = timeOfDay / DUSK_FRACTION;
    return 0.75 + 0.25 * Math.sin((t * Math.PI) / 2);
  }
  if (timeOfDay < DAY_FRACTION) {
    // Hoàng hôn: tắt dần từ 0.75 xuống 0.12.
    const t = (timeOfDay - DUSK_FRACTION) / (DAY_FRACTION - DUSK_FRACTION);
    return 0.75 - 0.63 * (t * t);
  }
  if (timeOfDay < 0.97) {
    // Đêm sâu: tối nhất.
    return 0.12;
  }
  // Rạng đông: sáng dần trở lại.
  const t = (timeOfDay - 0.97) / 0.03;
  return 0.12 + 0.63 * t;
}

/** true khi đang là ban đêm (quái xuất hiện, lửa trại phát huy tác dụng). */
export function isNight(timeOfDay) {
  return timeOfDay >= DAY_FRACTION;
}

/** true khi đang hoàng hôn (bầu trời cam, sắp tối — báo hiệu chuẩn bị). */
export function isDusk(timeOfDay) {
  return timeOfDay >= DUSK_FRACTION && timeOfDay < DAY_FRACTION;
}

/** Tên buổi trong ngày, hiển thị trên HUD. */
export function phaseName(timeOfDay) {
  if (timeOfDay < 0.08) return 'Bình minh';
  if (timeOfDay < DUSK_FRACTION) return 'Ban ngày';
  if (timeOfDay < DAY_FRACTION) return 'Hoàng hôn';
  if (timeOfDay < 0.85) return 'Ban đêm';
  return 'Gần sáng';
}

/** Góc của mặt trời/mặt trăng trên mặt đồng hồ tròn (radian, 0 = trên đỉnh). */
export function celestialAngle(timeOfDay) {
  return -Math.PI / 2 + timeOfDay * Math.PI * 2;
}

/** Giờ trong ngày (6:00 sáng = bắt đầu ngày) để hiển thị đồng hồ. */
export function clockHours(timeOfDay) {
  const total = 6 + timeOfDay * 24;
  const hours = Math.floor(total) % 24;
  const minutes = Math.floor((total - Math.floor(total)) * 60);
  return { hours, minutes };
}

/** Định dạng giờ kiểu "18:24". */
export function clockText(timeOfDay) {
  const { hours, minutes } = clockHours(timeOfDay);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Bước thời gian: trả về số ngày đã qua thêm (0 hoặc 1) khi sang ngày mới. */
export function advanceClock(state, dt) {
  state.timeOfDay += dt / DAY_LENGTH_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
    return 1;
  }
  return 0;
}
