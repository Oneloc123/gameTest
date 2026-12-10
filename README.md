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


## Cấu hình gameplay trong Admin
- Mở `admin.html`, đăng nhập admin rồi chọn **Cấu hình game**. Các mục gồm luật chơi, pháo, quái, địa hình, lính và anh hùng.
- Mỗi pháo có thể cấu hình giá, sát thương, tầm bắn, nhịp bắn, màu và máu. Quái có thể đi theo đường, đi tự do hướng về căn cứ hoặc săn tháp; có thể bật/tắt khả năng tấn công và phá hủy tháp.
- Địa hình hỗ trợ màu riêng, cấm/cho xây tháp, điều chỉnh tốc độ và sát thương theo thời gian. Trong mục Địa hình, chọn loại đất, bật chế độ tô, mở tab Màn chơi và bấm các ô cần đổi; trở lại phần cấu hình để lưu địa hình của màn.
- Có thể thêm loại pháo, quái, địa hình, lính và anh hùng. Wave của từng màn có thể sử dụng các loại quái đã tạo trong cấu hình admin.
- **Lưu cấu hình** ghi vào `localStorage` của trình duyệt admin. Muốn phát hành cho người chơi khác, bấm **Xuất cấu hình cho người chơi** hoặc nút xuất bản ở thanh trên cùng; thay file `data/published.js` bằng file vừa tải và deploy lại trang.
- `src/gameplay-runtime.js` và `src/admin/GameplayAdmin.js` là các script mở rộng chạy trực tiếp trong trình duyệt. Chúng được nạp từ `play.html` và `admin.html`, nên không cần bundle lại hai script này khi chạy `npm run build`.
- Mật khẩu admin vẫn là cơ chế phía client như phiên bản hiện tại; không dùng làm cơ chế bảo mật cho bản triển khai công khai. Muốn bảo vệ dữ liệu thực sự cần xác thực và lưu cấu hình ở backend.


## Trình chỉnh sửa màn chơi mới
- Tab **Màn chơi** giữ trình chỉnh sửa trực tiếp trên trang: danh sách màn ở bên trái, thông tin tổng quan và bản xem trước bản đồ ở khu vực chính. Các nút **Thông tin màn**, **Bản đồ & địa hình**, **Đợt quái** và **Công trình chỉ huy** mở từng modal độc lập; không đặt toàn bộ trang chỉnh sửa vào một modal.
- Trong modal **Bản đồ & địa hình**, chọn **Vẽ đường** để đặt điểm xuất phát/điểm ngoặt/căn cứ; chọn **Tô địa hình** rồi chọn **Nước**, **Rừng**, **Núi** hoặc loại đất khác để tô từng ô. Chọn **Mặc định theo ô/đường đi** để xóa địa hình riêng của ô.
- Công trình chỉ huy xuất hiện ở cuối đường và có thanh máu. Quái sẽ tấn công công trình khi đến gần; khi công trình bị phá hủy, trận đấu kết thúc. Có thể bật/tắt và cấu hình máu của công trình theo từng màn trong modal.
