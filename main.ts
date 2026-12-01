// Đảo Lửa — Ember Isle: chương trình nộp bài (Node 22, chỉ dùng stdlib).
// Nó chép game/ và screenshots/ từ cạnh file này sang thư mục đầu ra rồi viết
// dossier.json bằng thư viện make.fun đã vendored (vendor/makefun-game.ts).
// Chạy ngoài grader: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_DIR = join(here, 'game');
const SHOTS_DIR = join(here, 'screenshots');

mkdirSync(outDir, { recursive: true });
cpSync(GAME_DIR, join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(SHOTS_DIR)) cpSync(SHOTS_DIR, join(outDir, 'screenshots'), { recursive: true });

// Các giới hạn của gate (xem RULES.txt): dossier tối đa 160 KiB text, tối đa
// 4 ảnh chụp, mỗi ảnh tối đa 256 KiB, game/ tối đa 993 file/thư mục và 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`dossier.json đã ghi vào ${join(outDir, 'dossier.json')} (game/ + screenshots/ đã chép xong).`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outDir, caps, err));
  process.exitCode = 1;
}

/**
 * Kiểm tra lại toàn bộ entry (game/ + screenshots/) và liệt kê mọi vi phạm
 * giới hạn, để người nộp bài thấy hết trong một lần chạy thay vì sửa từng lỗi
 * một theo thông báo dừng ở lỗi đầu tiên của buildDossier.
 */
function refusalReport(dir: string, limits: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');

  // Đếm cây game/: số mục, tổng byte, đường dẫn quá dài, file lạ (symlink...).
  const gameRoot = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (rel: string): void => {
    let items;
    try {
      items = readdirSync(rel === '' ? gameRoot : join(gameRoot, rel), { withFileTypes: true });
    } catch {
      problems.push(`game/: không đọc được thư mục ${rel === '' ? 'gốc' : rel}`);
      return;
    }
    for (const item of items) {
      const path = rel === '' ? item.name : `${rel}/${item.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path}: đường dẫn dài ${fmt(Buffer.byteLength(path))} byte (tối đa 1000)`);
      const full = join(gameRoot, path);
      if (item.isDirectory()) walk(path);
      else if (item.isFile()) bytes += lstatSync(full).size;
      else problems.push(`game/${path}: không phải file thường (game/ chỉ chứa file và thư mục)`);
    }
  };
  if (!existsSync(gameRoot)) problems.push('game/: thiếu thư mục game/');
  else walk('');
  if (entries > 993) problems.push(`game/: có ${fmt(entries)} mục (tối đa 993)`);
  if (bytes > 50331648) problems.push(`game/: nặng ${fmt(bytes)} byte (tối đa 48 MiB)`);
  const indexHtml = join(gameRoot, 'index.html');
  if (!existsSync(indexHtml)) problems.push('game/index.html: thiếu file trang chính');
  else if (lstatSync(indexHtml).size > 1048576) problems.push(`game/index.html: nặng ${fmt(lstatSync(indexHtml).size)} byte (tối đa 1 MiB)`);

  // Kiểm tra screenshots/: 3-4 ảnh, tên hợp lệ, PNG hoặc JPEG, tối đa 256 KiB.
  const shotsRoot = join(dir, 'screenshots');
  if (!existsSync(shotsRoot)) {
    problems.push('screenshots/: thiếu thư mục ảnh chụp');
  } else {
    const shots = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length < 3) problems.push(`screenshots/: chỉ có ${shots.length} ảnh (cần 3-4 ảnh)`);
    if (shots.length > 4) problems.push(`screenshots/: có ${shots.length} ảnh (tối đa 4 ảnh)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: tên ảnh chỉ dùng chữ, số và . _ -`);
        continue;
      }
      const full = join(shotsRoot, name);
      const size = lstatSync(full).size;
      if (size > 262144) problems.push(`screenshots/${name}: nặng ${fmt(size)} byte (tối đa 256 KiB)`);
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name}: không phải PNG hay JPEG`);
    }
  }

  if (problems.length === 0) return `main.ts: không ghi được dossier.json: ${err.message}`;
  return [
    `main.ts: không ghi được dossier.json: buildDossier từ chối entry (${problems.length} lý do):`,
    ...problems.map((p) => `  - ${p}`),
    `(buildDossier dừng ở lỗi đầu tiên nó gặp: ${err.message})`,
    `Giới hạn dossier dùng trong lần chạy này: text ${fmt(limits.text_max_bytes)} byte, tối đa ${limits.screenshots?.max ?? DOSSIER_MAX_IMAGES} ảnh, mỗi ảnh ${fmt(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES)} byte.`,
  ].join('\n');
}
