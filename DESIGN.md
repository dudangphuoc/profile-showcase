# DESIGN.md — Profile Showcase (`16-Zone 3D Quantum Factory Tour`)

Đặc tả thiết kế cho `profile.hexbox.vn`, đồng bộ hệ màu `hexbox.vn` (`#09090b`, lưới chấm `.dot-grid`, vầng sáng tím `#8b5cf6` / `#a78bfa`), biến máy tính lượng tử 16 lớp thành **Nhà máy Lượng tử 3D gồm 16 khu vực (`01`–`16`)** với khung cầu trục, sàn công tác nhiều tầng và 4 phân khu vệ tinh dựng trên canvas WebGL trong suốt (`alpha: true`, `frameloop="demand"`, 0% tải GPU khi đứng yên).

## 1. Kiến trúc tham quan theo cuộn (`16-Zone Guided Camera Tour`)

- Tài liệu cuộn liên tục `min-h-[2160vh]` (`16 × 135vh`, `Lenis` on-demand RAF) dẫn camera dọc đường cong `CatmullRomCurve3` qua **16 khu vực nhà máy (`01`–`16`)** gắn chặt với hồ sơ kỹ thuật thật của Vũ Võ Hoàng (`Factory Overview` đến `Career & Contact`).
- Mốc `01` và `16` mở toàn cảnh nhà máy 16 khu vực; mốc `02`–`15` đưa camera tiến vào từng phân khu sản xuất kết nối với lõi lượng tử trung tâm, bật đèn điểm nhấn tím cục bộ và nối đường dẫn kỹ thuật SVG (`LeaderLineOverlay`) tới tọa độ 3D thật của khu vực.
- Trên di động (`< 768px`), vùng vẽ WebGL dùng `PerspectiveCamera.setViewOffset`, `THREE.Box3` từng khu vực và cắt khung scissor (`gl.setScissorTest(true)`) trong khoảng giữa thanh đỉnh và thẻ đáy để cận cảnh luôn sắc nét và không chạm giao diện.
- `EXPLODE` tách đều lõi trung tâm và đẩy 4 phân khu vệ tinh giãn hướng tâm; `X-RAY` chuyển cột cầu trục, đĩa ngoài và vỏ tủ rack sang độ mờ `22%`.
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
