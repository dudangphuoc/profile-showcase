# DESIGN.md — Profile Showcase (`42U Open Modular Server Rack`)

Đặc tả thiết kế cho `profile.hexbox.vn`, đồng bộ hệ màu `hexbox.vn` (`#09090b`, lưới chấm `.dot-grid`, vầng sáng tím `#8b5cf6` / `#a78bfa`), dựng mô hình **Tủ máy chủ mô-đun 42U mở khung (`01`–`16`)** bằng khung nhôm/titanium phay xước, 16 khay mô-đun rút nóng và trục bus lưng phát sáng tím trên canvas WebGL trong suốt (`alpha: true`, `frameloop="demand"`, 0% tải GPU khi đứng yên).

## 1. Kiến trúc 16 khay rút nóng theo cuộn (`16-Sled Guided Tour`)

- Tài liệu cuộn liên tục `min-h-[2160vh]` (`16 × 135vh`, `Lenis` on-demand RAF) dẫn camera dọc đường cong `CatmullRomCurve3` qua **16 khay mô-đun (`01` `U42–U41` đến `16` `U02–U01`)** gắn trực tiếp với hồ sơ kỹ thuật thật của Vũ Võ Hoàng (`Rack Overview` đến `Career & Direct Connect`).
- Khay đang xem tự trượt ra theo trục `+Z` (`+0.52` trên thanh ray titanium), bật sáng dải LED tím `#8b5cf6` / `#a78bfa`, sợi quang nội bộ và cổng quang trên trục bus lưng (`Backplane Bus Spine`), đồng thời nối đường dẫn SVG (`LeaderLineOverlay`) tới mặt trước khay và cổng kết nối phía sau.
- Trên di động (`< 768px`), vùng vẽ WebGL tính `THREE.Box3` thực của toàn bộ tủ 42U (bao gồm cả khay đang trượt `+Z` và trạng thái `EXPLODE`) kết hợp `PerspectiveCamera.setViewOffset` để khung tủ nằm trọn giữa thanh đỉnh và thẻ đáy mà không cần cắt khung scissor.
- `EXPLODE` tách dọc 16 khay, đẩy so le khay chẵn/lẻ ra phía trước và kéo trục `Backplane Bus Spine` về sau; `X-RAY` chuyển toàn bộ nắp vỏ obsidian `#18181b` sang độ mờ `16%` để lộ bo mạch PCB, tản nhiệt nhôm phay, khe DIMM/NVMe và cáp quang tím.
- Thanh điều khiển dưới đáy (`ControlDock`) hiển thị đủ 16 nút `01`–`16` từ `1024px` trở lên và chuyển sang mũi tên `< >` gọn trên di động/tablet.

## 2. Hệ màu `hexbox.vn`

| Token | Giá trị | Mục đích |
| --- | --- | --- |
| `--t-bg` | `#09090b` | Nền chính toàn viewport cùng `.dot-grid` & radial glow tím |
| `--t-surface` | `#111113` | Bảng điều khiển, thẻ đáy di động, hộp nhãn đường dẫn |
| `--t-surface-2` | `#18181b` | Khung tủ, vỏ khay mô-đun, nút phụ, khung tin nhắn trợ lý |
| `--t-overlay` | `#1c1c1f` | Trạng thái hover cho điều khiển |
| `--t-fg` | `#f4f4f5` | Tiêu đề, chữ chính, nút CTA chính (`#f4f4f5` / `#09090b`) |
| `--t-fg-muted` | `#a1a1aa` | Mô tả kỹ thuật, nhãn phụ |
| `--t-line` | `#27272a` | Viền mảnh 1px |
| `--t-primary` | `#8b5cf6` | Mốc đang chọn, thanh tiến độ, dải LED & trục bus lưng |
| `--t-accent` | `#a78bfa` | Chỉ số khay, tín hiệu quang, biểu tượng điểm nhấn |

## 3. Hiệu năng, Favicon, Chat bền vững & CV PDF sạch

- Canvas WebGL dùng `frameloop="demand"`, `dpr={1}`, `shadows={false}`, nền trong suốt `gl.setClearColor(0x000000, 0)` và dừng vẽ ngay khi hoàn tất nội suy (`idleDraws === 0`).
- Favicon `/favicon.svg?v=2` (`32×32`, `rx="7"`, `#09090b`, nét hồ sơ `#f4f4f5`, chấm tím `#a78bfa`) đi kèm tiêu đề `<title>Profile — Vu Vo Hoang</title>`.
- Hộp thoại `Ask` lưu `sessionKey` (`threadId`) và lịch sử hội thoại trong `localStorage` (`profile.chat.session.v1`), tự khôi phục sau khi tải lại trang và hỗ trợ nút `New chat` xóa phiên.
- Tab `Request CV` sinh tệp PDF nhị phân A4 2 trang (`Lato`) với siêu dữ liệu sạch (`Title: Vu Vo Hoang — Senior Software Engineer`, giữ nguyên `.NET/C#`).
