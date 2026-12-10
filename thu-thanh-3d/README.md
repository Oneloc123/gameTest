# Thủ Thành 3D

## Chạy
Trình duyệt chặn ES module qua file://, nên cần server tĩnh:

    cd thu-thanh-3d && python3 -m http.server 8000
    # mở http://localhost:8000

## Cấu trúc
| Thư mục | Vai trò | Khi nào sửa |
|---|---|---|
| `src/config/` | Dữ liệu thuần: bản đồ, luật, tháp, quái, wave | Thêm/cân bằng đơn vị, đổi map |
| `src/core/` | Game (vòng lặp, trạng thái), Grid, EventBus | Hiếm khi |
| `src/entities/` | Tower, Enemy, Projectile (hành vi từng đối tượng) | Thêm hành vi mới |
| `src/systems/` | Luật chơi: WaveSystem, BuildSystem | Thêm cơ chế (bán tháp, kỹ năng...) |
| `src/graphics/` | Three.js: scene, camera, mô hình | Nâng cấp đồ hoạ |
| `src/ui/` | HUD bằng DOM | Đổi giao diện |

## Cách mở rộng
- Tháp/quái mới: thêm 1 mục vào `config/units.js` (nút xây tự xuất hiện).
- Đồ hoạ tốt hơn: chỉ sửa `graphics/Models.js` (vd. nạp GLTF) và `SceneManager.js` (bóng, hậu kỳ).
- Cơ chế mới (nâng cấp tháp, vàng theo giờ, skill): tạo `systems/XxxSystem.js` rồi `game.addSystem(...)` trong `main.js`.
- Nhiều màn: thêm file map trong `config/` và truyền vào `Grid`/`Game`.
- Hành vi mới (quái bay, tháp làm chậm): kế thừa/ chỉnh `Enemy.js`, `Tower.js`, thêm field vào `def`.
