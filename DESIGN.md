# DESIGN.md — Profile Showcase (`16-Layer Quantum Dilution Chandelier`)

Đặc tả thiết kế cho `profile.hexbox.vn`, đồng bộ hệ màu `hexbox.vn` (`#09090b`, lưới chấm `.dot-grid`, vầng sáng tím `#8b5cf6` / `#a78bfa`), mô hình 3D đèn chùm lượng tử 16 lớp (`01`–`16`) dựng trên canvas WebGL trong suốt (`alpha: true`, `frameloop="demand"`, 0% tải GPU khi đứng yên).

## 1. Kiến trúc trải nghiệm (`16-Layer Scroll Choreography`)

- Tài liệu cuộn liên tục `min-h-[1760vh]` (`Lenis` on-demand RAF) dẫn camera telephoto (`fov: 32` desktop / `38` di động) qua **16 lớp vật lý (`01`–`16`)** gắn chặt với hồ sơ kỹ thuật thật của Vũ Võ Hoàng (`System Overview` đến `Career & Contact`).
- Mốc `01` trình diễn toàn khối 16 lớp; mốc `02`–`16` tạo tách trục dọc (`axial split`) trên và dưới lớp đang chọn, nối đường dẫn kỹ thuật SVG (`LeaderLineOverlay`) tới tọa độ 3D thật của lớp đó.
- `EXPLODE` tách đều cả 16 lớp theo trục dọc; `X-RAY` chuyển vỏ ngoài và gân cong sang độ mờ `22%` để lộ cuộn lò xo vàng, khối RF bạc và bó cáp đồng trục xám bên trong.
- Thanh điều khiển dưới đáy (`ControlDock`) hiển thị đủ 16 nút `01`–`16` từ `1024px` trở lên và chuyển sang mũi tên `< >` gọn trên di động/tablet.

## 2. Hệ màu `hexbox.vn`

| Token | Giá trị | Mục đích |
| --- | --- | --- |
| `--t-bg` | `#09090b` | Nền chính toàn viewport cùng `.dot-grid` & radial glow tím |
| `--t-surface` | `#111113` | Bảng điều khiển, thẻ đáy di động, hộp nhãn đường dẫn |
| `--t-surface-2` | `#18181b` | Nút phụ, thẻ gợi ý, khung tin nhắn trợ lý |
| `--t-overlay` | `#1c1c1f` | Trạng thái hover cho điều khiển |
| `--t-fg` | `#f4f4f5` | Tiêu đề, chữ chính, nút CTA chính (`#f4f4f5` / `#09090b`) |
| `--t-fg-muted` | `#a1a1aa` | Mô tả kỹ thuật, nhãn phụ |
| `--t-line` | `#27272a` | Viền mảnh 1px |
| `--t-primary` | `#8b5cf6` | Mốc đang chọn, thanh tiến độ, viền focus |
| `--t-accent` | `#a78bfa` | Chỉ số lớp, biểu tượng điểm nhấn |

## 3. Hiệu năng, Favicon, Chat bền vững & CV PDF sạch

- Canvas WebGL dùng `frameloop="demand"`, `dpr={1}`, `shadows={false}`, nền trong suốt `gl.setClearColor(0x000000, 0)` để `.dot-grid` và vầng tím hiển thị liền mạch phía sau mô hình 3D.
- Favicon `/favicon.svg` (`32×32`, `rx="7"`, `#09090b`, chữ `P` `#f4f4f5`, chấm tím `#a78bfa`) đi kèm tiêu đề `<title>Profile — Vu Vo Hoang</title>`.
- Hộp thoại `Ask` lưu `sessionKey` (`threadId`) và lịch sử hội thoại trong `localStorage` (`profile.chat.session.v1`), tự khôi phục sau khi tải lại trang và hỗ trợ nút `New chat` xóa phiên.
- Tab `Request CV` sinh tệp PDF nhị phân A4 2 trang (`Lato`) với siêu dữ liệu sạch (`Title: Vu Vo Hoang — Senior Software Engineer`, không chứa đường dẫn, ngày in trình duyệt hay hậu tố `.html`).
