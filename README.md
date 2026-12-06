Dưới đây là bản `README.md` hoàn chỉnh cho repository **Tutien**, trình bày rõ ràng, đầy đủ các phần bạn yêu cầu để đưa thẳng lên GitHub:

```markdown
# Tu Tiên 3D (Tutien)

Tựa game nhập vai sinh tồn tu tiên thế giới mở 3D xây dựng bằng **Three.js** và **Vite**, tập trung vào trải nghiệm khám phá địa hình tự nhiên, tu luyện cảnh giới, chế tạo đan dược/pháp khí, chiến đấu ngự kiếm và lưu trữ tiến trình trực tiếp trên trình duyệt.

## Tính năng đã hoàn thiện

* **Thế giới mở & Môi trường sống động**
  * Địa hình đồi núi, sông suối tạo thủ tục bám sát độ cao thực tế (`getTerrainHeight`), kết hợp hiệu ứng mặt nước chuyển động và sương mù.
  * Chu kỳ **Ngày – Đêm** mượt mà (Bình minh / Hoàng hôn, Ban ngày, Đêm tĩnh lặng), tự động điều chỉnh ánh sáng mặt trời và màu sương mù theo thời gian.
  * Hệ thống **Linh Mạch** phát sáng trên đồi cao giúp tăng tốc độ tu luyện khi đả tọa gần khu vực linh khí.
  * Quần thể kiến trúc & điểm nhấn Tiên hiệp dựng thủ tục: **Sơn Môn Cổ Kính**, **Đình Vọng Nguyệt**, **Tháp Trấn Yêu** và các cụm đá tiên cảnh.
* **Nhân vật, Trang phục & Tu luyện**
  * Nhân vật đa khớp chuyển động (bước chân, vung tay, tà áo đung đưa, nhảy, đả tọa xếp bằng, hiệu ứng đột phá và vòng kiếm hộ thể).
  * Hệ thống **Trang phục** tùy biến hình dáng & màu sắc (như *Thanh Sam Đạo Bào*, *Huyền Minh Kiếm Tu Y*, *Xích Diễm Liệt Hỏa Bào*) có thể chuyển đổi trong Túi trữ vật.
  * Hệ thống **Cảnh giới & Tu luyện**: theo dõi Sinh Mệnh (HP), Linh Lực (Qi), Thể Lực (Stamina) và Tu Vi (Exp), hỗ trợ ngồi đả tọa tích lũy và đột phá cảnh giới.
* **Thu thập, Luyện đan, Rèn khí & Chiến đấu**
  * Thu thập tài nguyên thiên nhiên (*Linh Mộc*, *Linh Thạch*, *Linh Thảo*) và săn linh thú (*Linh Lộc*, *Hắc Lang*).
  * **Luyện đan & Chế tạo** đan dược (*Tụ Khí Đan*, *Hồi Xuân Đan*), trang phục và **Phi Kiếm** (*Thanh Phong Phi Kiếm*, *Huyền Thiết Trọng Kiếm*).
  * Chiến đấu cận chiến và phóng kiếm khí tầm xa tiêu hao Linh Lực, đối đầu **Hỏa Kỳ Yêu Vương** với thanh máu riêng và phần thưởng giá trị.
* **Lưu trữ tiến trình (`localStorage`)**
  * Tự động lưu/khôi phục cảnh giới, tu vi, chỉ số, túi đồ, trang bị/trang phục, vị trí nhân vật và chu kỳ ngày đêm; hỗ trợ nút **Lưu tiến trình** và **Chơi lại từ đầu** ngay trên HUD.

## Phím tắt điều khiển

| Phím / Thao tác | Chức năng |
| :--- | :--- |
| `W` `A` `S` `D` | Di chuyển nhân vật |
| `Chuột` | Xoay góc nhìn camera thứ ba |
| `Space` | Nhảy |
| `C` (giữ) | Ngồi đả tọa tu luyện / hồi phục |
| `B` (hoặc nút trên HUD) | Đột phá cảnh giới khi Tu Vi viên mãn |
| `E` | Thu thập tài nguyên gần đó |
| `F` | Tấn công cận chiến / Phóng kiếm khí Phi Kiếm |
| `I` | Mở / đóng **Túi Trữ Vật** (dùng đan, trang bị phi kiếm & trang phục) |
| `H` | Mở / đóng **Luyện Đan & Chế Tạo** |

## Hướng dẫn cài đặt và chạy

### 1. Cài đặt thư viện
```bash
npm install

```

### 2. Chạy môi trường phát triển (Dev)

```bash
npm run dev

```

### 3. Xem trên điện thoại cùng mạng Wi-Fi (tùy chọn)

```bash
npx vite --host

```

Sau đó mở địa chỉ `http://<IPv4-của-máy-tính>:5173/` trên trình duyệt điện thoại khi kết nối chung mạng Wi-Fi với máy tính.

### 4. Đóng gói bản build sản phẩm (Production)

```bash
npm run build

```

Để xem thử bản đã build xong:

```bash
npm run preview

```

## Cấu trúc thư mục chính

```text
src/
├── camera/      # Camera góc nhìn thứ ba
├── character/   # Mô hình nhân vật, trang phục & hoạt ảnh
├── game/        # Vòng lặp game chính & lưu/tải tiến trình
├── input/       # Xử lý bàn phím, chuột & hành động
├── player/      # Cảnh giới, túi đồ, trang phục & luyện đan/rèn
├── ui/          # Giao diện HUD, túi đồ, chế tạo & thanh Boss
└── world/       # Địa hình, ánh sáng, tài nguyên, linh thú, linh mạch, kiến trúc & Boss

```

```

Bạn chỉ cần tạo file `README.md` ở thư mục gốc của repo `TuanAnh2502/Tutien`, dán nội dung này vào và commit lên GitHub là xong. Nếu bạn muốn thêm ảnh chụp màn hình (screenshot) hoặc chỉnh lại tên phím/tính năng nào cho khớp 100% với bản mới nhất của bạn thì cứ báo mình nhé!

```
