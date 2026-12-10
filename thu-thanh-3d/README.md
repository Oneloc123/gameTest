# Thủ Thành 3D

## Chạy
Chỉ cần **bấm đúp `index.html`**. Không cần server hay lệnh nào (game đã được đóng gói sẵn trong `dist/`, gồm cả Three.js nên chạy được cả khi offline).

## Khi sửa code trong `src/`
Trình duyệt chạy file trong `dist/`, nên sau khi sửa `src/` cần đóng gói lại (cần Node.js, chỉ dành cho người phát triển):

    npm install      # lần đầu
    npm run build    # hoặc: npm run watch (tự build khi lưu file)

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

## Admin & chiến dịch (mới)
- `index.html`: menu người chơi (chiến dịch đã đăng, màn khoá/mở theo tiến độ). `play.html`: màn chơi. `admin.html`: trang admin (mật khẩu mặc định trong `src/config/admin.js`).
- Màn chơi là JSON (xem `src/data/schema.js`): kích thước, đường đi, vàng, mạng, waves. Chiến dịch = danh sách id màn có thứ tự + cờ `published`.
- `src/data/LevelStore.js` là nơi duy nhất đọc/ghi dữ liệu (async). Nháp admin nằm trong localStorage của trình duyệt admin.
- Đăng cho mọi người: Admin → "Xuất published.js" → ghi đè `data/published.js` rồi deploy.
- Mật khẩu admin chạy ở client nên KHÔNG an toàn. Khi cần thật sự: viết backend, chỉ đổi `LevelStore.js` (gọi API) và thay cổng đăng nhập.
- Muốn thêm trường vào màn (vd. giới hạn loại tháp): thêm vào `schema.js` + form `LevelEditor.js` + đọc ở nơi dùng.
