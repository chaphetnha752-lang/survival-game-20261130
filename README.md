# Đảo Lửa — Ember Isle

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/chaphetnha752-lang/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/chaphetnha752-lang/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Game sinh tồn 2D chạy hoàn toàn offline trên trình duyệt, viết bằng canvas thuần
(không thư viện ngoài, không gọi mạng, không file nhạc/ảnh ngoài).

Bạn một mình dạt vào một hòn đảo hoang. Ban ngày chặt cây, đào đá, hái quả mọng.
Khi trời tối, sói xám và quỷ lửa từ rừng kéo ra — chỉ có ánh lửa trại mới giữ
chúng lùi lại. Đói dần theo thời gian, đứng gần lửa trại thì hồi máu. Sống sót
càng nhiều ngày, điểm càng cao.

## Cách chơi

| Phím | Việc |
| --- | --- |
| WASD / mũi tên (hoặc click chuột) | Di chuyển |
| E | Chặt cây / đào đá / hái quả ở gần |
| Space | Chém rìu |
| Q | Đốt lửa trại (5 gỗ + 2 đá) |
| B | Dựng tường gỗ (3 gỗ) |
| T | Chế đuốc cầm tay (2 gỗ) |
| F | Ăn quả mọng (+28 đói) |
| P / Esc | Tạm dừng |
| M | Bật / tắt tiếng |

## Luật chơi nhanh

- Một ngày trong game dài 100 giây: khoảng 62 giây ban ngày, còn lại là đêm.
- Đêm nào cũng có sói; từ đêm thứ hai thêm quỷ lửa nhanh hơn.
- Sói không dám xông vào vòng sáng lửa trại — nó chỉ đi vòng vòng chờ lửa tắt.
- Gần lửa trại hồi 4 máu/giây; đói cạn thì mất 2,5 máu/giây.
- Cây/đá/bụi quả mọc lại vào mỗi sáng. Điểm = ngày sống sót × 100 + lần thu thập × 2 + quái đã hạ × 15.

## Chạy game

```sh
node serve.ts
# mở http://localhost:8080
```

Hoặc dùng bất kỳ máy chủ tĩnh nào trỏ vào thư mục `game/` (ví dụ
`python3 -m http.server` trong `game/`). Không cần build, mở `game/index.html`
qua HTTP là chơi được.

## Nộp bài (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# -> out/game/, out/screenshots/, out/dossier.json
```

Ảnh chụp trong `screenshots/` là ảnh thật render từ code game trong trình duyệt,
chụp bằng các cảnh `?shot=day|dusk|night|build` (xem `shots.json`).

## Giấy phép

MIT — xem file `LICENSE`.
