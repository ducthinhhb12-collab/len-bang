# LÊN BẢNG! — Game show gọi tên học sinh 🎡💣🚪⚔️

Web mini-game tiếng Việt để **gọi học sinh lên bảng** theo phong cách game show lớp học: kịch tính, hài hước, cả lớp cười nghiêng ngả. Chơi trực tiếp trên trình duyệt, không cần cài đặt, không cần đăng nhập — mọi dữ liệu chỉ nằm trong máy của bạn.

> **Chơi ngay:** https://ducthinhhb12-collab.github.io/len-bang/

## 4 mini-game

| Mini-game | Cách chơi | Điểm nhấn |
| --- | --- | --- |
| 🎡 **Vòng quay vận mệnh** | Bấm quay, kim dừng ở ai người đó lên bảng. | Vòng quay SVG vẽ theo danh sách lớp, quay 6–8 vòng có tiếng tích tắc, pháo giấy. |
| 💣 **Bom nổ chậm** | Châm ngòi, tên cả lớp nhấp nháy theo nhịp, bom nổ “BÙM!” và chọn ra người “may mắn”. | Đồng hồ đếm ngược, thanh ngòi rút ngắn, quả bom rung lắc và đổ mồ hôi. |
| 🚪 **Ô cửa bí mật** | Chọn một trong tối đa 8 cánh cửa để lộ tên người lên bảng kèm **nhiệm vụ bí mật** hài hước. | Hiệu ứng lật cửa 3D, nhiệm vụ kiểu “giải thích bài này như đang bán rau”, “cấm dùng từ thì/là/mà”… |
| ⚔️ **Song đấu 1v1** | Bốc ngẫu nhiên 2 đấu sĩ cùng lên bảng, xóc tên kịch tính rồi chốt từng bên. | Hai phe Đỏ – Xanh, tên xóc liên tục, pháo giấy đôi. |

## Tính năng

- **Danh sách lớp riêng:** mỗi dòng một tên (tối đa 60), tự dọn khoảng trắng, bỏ trùng, có nút khôi phục danh sách mẫu 16 bạn. Dán cả cột từ Excel/Word cũng được.
- **Chế độ công bằng:** mỗi bạn tối đa 1 lần trong một vòng; gọi hết lớp sẽ tự mở vòng mới. Có thể tắt để “cho tái xuất”.
- **Sổ đầu bài:** lưu lịch sử từng lượt gọi (game nào, lúc nào, lần thứ mấy lên bảng), xóa bằng cách bấm hai lần để tránh nhầm.
- **Âm thanh & đọc tên:** âm thanh tổng hợp bằng Web Audio (không cần tệp rời) và đọc “Mời bạn … lên bảng!” bằng giọng tiếng Việt nếu trình duyệt hỗ trợ. Tắt/bật riêng từng phần.
- **Trình chiếu:** nút toàn màn hình, phím `Space` để chơi tiếp / quay / châm ngòi, `Esc` để đóng kết quả, drawer hoặc thoát game. Giao diện responsive cho cả điện thoại.
- **Tôn trọng người dùng:** tự giảm hiệu ứng chuyển động khi bật `prefers-reduced-motion`; toàn bộ dữ liệu lưu cục bộ trong `localStorage` (khóa `len-bang-v1`), không gửi đi đâu cả.

## Cách dùng nhanh

1. Mở trang, bấm **Sửa danh sách lớp** (hoặc “Dán danh sách lớp”) và nhập tên mỗi dòng một bạn.
2. Chọn một trong 4 mini-game.
3. Chiếu lên màn hình lớn (bấm nút toàn màn hình cho hoành tráng), bấm `Space` hoặc nút trên màn hình và… xem ai lên bảng.
4. Kết quả hiện ra kèm câu bình luận hài hước; bấm “Chơi tiếp / Quay tiếp / Chơi lại” để gọi người kế tiếp.

## Công nghệ & cấu trúc

Web tĩnh thuần **HTML + CSS + JavaScript**, không build step, không thư viện ngoài, font được bundle cục bộ nên chạy được cả khi không có mạng.

```
len-bang/
├── index.html                  # Toàn bộ giao diện (trang chủ, drawer, 4 game, modal kết quả)
├── favicon.svg                 # Biểu tượng mini vòng quay
├── site.webmanifest            # Khai báo ứng dụng web
├── .nojekyll                   # Để GitHub Pages phục vụ đúng mọi tệp
└── assets/
    ├── css/
    │   ├── fonts.css           # @font-face (Be Vietnam Pro + Bungee)
    │   └── styles.css          # Giao diện, hiệu ứng, responsive
    ├── fonts/                  # 10 tệp .woff2 (subset latin + vietnamese)
    └── js/
        └── app.js              # Toàn bộ logic: state, 4 game, âm thanh, pháo giấy
```

## Chạy thử ở máy

Vì là web tĩnh, bạn chỉ cần mở `index.html` bằng trình duyệt. Nếu muốn chạy qua HTTP (giống GitHub Pages):

```bash
# Python 3
python -m http.server 8080
# rồi mở http://localhost:8080
```

hoặc với Node.js: `npx serve .`

## Triển khai lên GitHub Pages

Repo đã bật sẵn GitHub Pages từ nhánh `main`, thư mục gốc. Mỗi lần bạn push thay đổi lên `main`, trang sẽ tự cập nhật sau ít phút.

## Ghi chú

- Lần bấm đầu tiên, trình duyệt có thể yêu cầu tương tác trước khi phát âm thanh (chính sách autoplay) — chỉ cần bấm một nút bất kỳ là âm thanh hoạt động.
- Giọng đọc tiếng Việt phụ thuộc vào hệ điều hành/trình duyệt. Nếu máy chưa có giọng `vi`, trình duyệt sẽ đọc bằng giọng mặc định.
- Nội dung câu bình luận và nhiệm vụ chỉ mang tính vui vẻ, lành mạnh trong lớp học.

Chúc bạn và cả lớp có những phút “lên bảng” thật đáng nhớ! ✦
