# PokerNow Odds

Extension Chrome dùng cá nhân, hiện pot odds trực tiếp trên bàn No Limit Texas Hold'em của [PokerNow](https://www.pokernow.com).

```
Cần 25,0% để call 20 vào pot 60
```

Nghĩa là: phải bỏ thêm 20 vào pot 60, nên cần thắng ít nhất 25% số lần thì call mới hòa vốn.

> Dự án không liên quan tới PokerNow. Đây là trợ giúp trực tiếp trong ván: hãy báo cho cả bàn biết trước khi dùng, và tự đọc [điều khoản của PokerNow](https://network.pokernow.com/service_terms).

## Trạng thái

| Tính năng | |
|---|---|
| Pot odds, tính cả trường hợp stack ngắn và số lẻ | Đã có |
| Khả năng ra từng loại bài, lá giúp lên bài | Chưa làm |
| Khả năng thắng trước bài ngẫu nhiên | Chưa làm |

Đã kiểm tra với HTML lấy từ bàn thật ở preflop và flop. Fold, all-in, run it twice và hiển thị theo BB chưa được đối chiếu với trang thật.

Extension không đoán bài hay cách chơi của đối thủ, không tự bấm nút và không gửi dữ liệu ra ngoài. Nó chỉ lưu vị trí và trạng thái ẩn/hiện của panel.

## Cài đặt

Cần Node.js 22 trở lên và Chrome 120 trở lên.

```bash
git clone https://github.com/khaid2849/pokernow_hub.git
cd pokernow_hub
npm install
npm run build
```

1. Mở `chrome://extensions`, bật **Developer mode**.
2. Bấm **Load unpacked**, chọn thư mục `dist`.
3. Vào bàn PokerNow và nhấn `F5`.

Sau khi cập nhật code, chạy lại `npm run build`, bấm nút tải lại của extension rồi `F5` trang.

## Sử dụng

- Kéo panel để di chuyển.
- `Alt+H` để ẩn hoặc hiện.

| Panel hiện | Ý nghĩa |
|---|---|
| `Không có gì để call` | Có thể check |
| `≈` ở đầu | Hai số pot trên trang không khớp, kết quả chỉ gần đúng |
| `Không đọc được: ...` | Không lấy được phần dữ liệu đó từ trang |

## Phát triển

```bash
npm run typecheck
npm test                          # unit test
npx playwright install chromium   # chỉ cần một lần
npm run test:e2e                  # build rồi test trên Chromium
```

- `src/core`: phần tính toán, không phụ thuộc trình duyệt.
- `src/adapter`: đọc trang PokerNow. Trang đổi giao diện thì sửa ở đây.
- `src/ui`: nội dung và giao diện panel.
- `scripts/recon.js`: dán vào Console để lưu HTML của bàn khi panel đọc sai. File có tên người chơi, đừng đăng công khai.

Kế hoạch chi tiết nằm trong [PLAN.md](PLAN.md).
