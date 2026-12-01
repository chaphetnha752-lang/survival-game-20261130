// Số ngẫu nhiên có hạt giống (seeded RNG): cùng một hạt giống luôn cho cùng một
// hòn đảo, để ảnh chụp màn hình (?shot=...&seed=...) tái lập được y hệt.

/** mulberry32: RNG nhỏ, nhanh, đủ tốt cho việc sinh thế giới. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    /** Số thực trong [0, 1). */
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Số nguyên trong [min, max] (bao cả hai đầu). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Số thực trong [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** Lấy ngẫu nhiên một phần tử trong mảng. */
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
