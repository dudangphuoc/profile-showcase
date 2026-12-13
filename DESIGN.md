# DESIGN.md — Profile Showcase (`7-Tier / 14-Session Precision Architecture Stack`)

Đặc tả thiết kế công nghiệp cho `profile.hexbox.vn`, kết hợp phong cách **Monochrome Graphite Studio** (`#0A0B0E`), điểm nhấn kỹ thuật đồng/hổ phách đơn sắc (`#D97706`), ánh sáng phản chiếu cửa sổ HDR (`PMREMGenerator`), và tương tác cuộn liên tục 14 phiên (`S01`–`S14`) đạt mức 0% tải GPU khi đứng yên.

## 1. Kiến trúc trải nghiệm (`14-Session Scroll Choreography`)

- Tài liệu cuộn liên tục `min-h-[1540vh]` (`Lenis` on-demand RAF) dẫn camera telephoto (`fov: 32` desktop / `38` mobile) đi qua **7 tầng phần cứng CNC (`T1`–`T7`)** và **14 phiên phân lớp vi mô (`S01`–`S14`)** mà không đòi hỏi nhấp chuột mở khoá.
- 4 phiến tính toán đa runtime tại `T5` (`.NET / C#`, `Golang gRPC`, `Node.js / TS`, `Python & MAF`) tự động trượt `+0.30m` và bung 4 tiểu lớp dọc lần lượt ở `S07`–`S10`; 3 tấm kính quang học `T6` tự bung hình quạt ở `S11`; 6 hộp tính năng độc lập `T7A` tự trượt vào rãnh hợp đồng ở `S12`; vỏ `T7B` tự hạ xuống ở chế độ X-Ray `16%` tại `S13` rồi khóa chặt 4 chốt cam thành khối thống nhất ở `S14`.
- Bố cục chữ biên tập không khung hộp (`unboxed editorial`) tràn màn hình rộng (`1440px`–`3440px`) đi kèm lưới phân tích kiến trúc 2 cột, giữ thẻ đáy gọn trên di động (`< 768px`).
- Cột đường dẫn kỹ thuật SVG bên phải (`LeaderLineOverlay`, tối đa 7 khe, kiểu đường viền trái `border-l-2`) tự đồng bộ theo khung hình 3D thật, ẩn gọn trên màn hình dưới `768px` và thay bằng thẻ đọc nhanh đơn giản.
- Thanh điều khiển dưới đáy (`ControlDock`) cung cấp thanh tua 14 mốc (`01`..`14`) cùng công tắc `EXPLODE` và `X-RAY`.

## 2. Bảng màu đơn sắc & điểm nhấn duy nhất

| Token | Giá trị | Mục đích |
| --- | --- | --- |
| `--bg-studio` | `#0A0B0E` | Nền studio than chì mờ toàn viewport |
| `--surface-panel` | `rgba(10, 11, 14, 0.86)` | Bảng mô tả phiên bên trái & hộp nhãn đường dẫn |
| `--surface-elevated` | `#14161C` | Thẻ thông số, nút phụ, ô nhập liệu |
| `--border-hairline` | `rgba(255, 255, 255, 0.09)` | Viền kỹ thuật mảnh 1px |
| `--text-platinum` | `#F3F4F6` | Tiêu đề, chữ chính, nút CTA chính |
| `--text-muted` | `#9CA3AF` | Mô tả kiến trúc, nhãn phụ |
| `--accent-amber` | `#D97706` | Điểm nhấn duy nhất cho mốc hoạt động & thanh chỉ thị 1mm |

- Không dùng gradient tím/đa sắc, không dùng hiệu ứng phát sáng neon hoặc hậu kỳ bloom.

## 3. Chữ viết, Phân tầng Z-Index & Vùng an toàn

- Phông chữ: `Space Grotesk` (tiêu đề, `text-balance`), `Inter` (nội dung, `text-pretty`), `JetBrains Mono` (chỉ số, mã tầng `T1`–`T7`, `tabular-nums`), `Lato` (mẫu in CV A4 hai trang).
- Thang Z-index cố định:
  - `z-0`: Canvas WebGL 3D cố định & lớp tối góc CSS tĩnh
  - `z-10`: Đường dẫn SVG kỹ thuật & bảng nội dung 14 phiên (`pointer-events-none` ngoài, `pointer-events-auto` trong thẻ)
  - `z-20`: Thanh đỉnh và thanh điều khiển 14 phiên dưới đáy (tôn trọng `env(safe-area-inset-*)`)
  - `z-30`: Thanh tiến độ cuộn 2px đỉnh trang
  - `z-40`: Hộp thoại Radix Dialog (`Ask`, `Request CV`, `Direct Contact`)

## 4. Hiệu năng 0% GPU khi đứng yên (`frameloop="demand"`)

- `<Canvas frameloop={isDocumentVisible ? 'demand' : 'never'} dpr={1} shadows={false} gl={{ antialias: true, powerPreference: 'low-power' }}>`.
- Mọi dịch chuyển tầng, tiểu lớp, hộp tính năng, phiến kính và camera dùng `trackLerp`, chỉ gọi `invalidate()` khi `moving === true` và tự dừng hẳn (`0` WebGL draw calls) khi cuộn dừng.
- Không `EffectComposer`, không shadow map động (dùng bản đồ bóng tiếp xúc sàn tĩnh `256×256`), không gắn `pointermove` kích hoạt render WebGL, và vòng lặp `Lenis` chỉ chạy khi có thao tác cuộn.

## 5. Kết nối Copilot trực tiếp & Giao diện nhà tuyển dụng

- Không tồn tại backend API riêng trong repo: `apps/web` gọi trực tiếp `copilot.v1.ChatService/Stream` qua gRPC-Web tới workspace cô lập và agent `profile-assistant` (`public/copilot-runtime.json`) được Nginx của `profile-web` chuyển tiếp vào cụm `copilot` (`copilot.copilot.svc.cluster.local:8080`).
- Hộp thoại Radix (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`) phục vụ 3 tab `Ask`, `Request CV` (in/lưu PDF A4 chuẩn `Lato`), và `Direct Contact`.
