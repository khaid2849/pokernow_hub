# PokerNow Odds

Extension Chrome dùng cá nhân, hiện xác suất bài và pot odds ở thanh bên phải của Chrome khi chơi No Limit Texas Hold'em của [PokerNow](https://www.pokernow.com).

Ví dụ cầm 5♣ 7♣, bài chung K♠ 6♠ 9♦, một đối thủ vừa cược 20:

```
Khả năng thắng            30%   Hòa 5%
Cần thắng để hòa vốn      25,0%   Call 20 vào pot 60

Khi ra đủ 5 lá
  Pair              42,7%
  High Card         29,6%
  Straight          17,9%
  Two Pair           8,3%
  Three of a Kind    1,4%

Lá kế tiếp giúp lên bài
  Straight   4 lá    8,5%   8♣ 8♦ 8♥ 8♠
  Pair      15 lá   31,9%   ...
```

- **Thắng / Hòa:** mô phỏng 10.000 lượt, coi bài đối thủ là ngẫu nhiên. Người cược hoặc raise thường có bài tốt hơn thế, nên khả năng thắng thực tế thường **thấp hơn**.
- **Cần 25%:** phải bỏ thêm 20 vào pot 60, nên cần thắng ít nhất 25% số lần thì call mới hòa vốn.
- **Khi ra đủ 5 lá:** cuối ván có bao nhiêu phần trăm ra từng loại bài. Từ flop trở đi là số chính xác, preflop là mô phỏng.
- **Lá kế tiếp:** liệt kê cụ thể từng lá. Lên loại bài không chắc là thắng.

> Dự án không liên quan tới PokerNow. Đây là trợ giúp trực tiếp trong ván: hãy báo cho cả bàn biết trước khi dùng, và tự đọc [điều khoản của PokerNow](https://network.pokernow.com/service_terms).

## Trạng thái

| Tính năng | |
|---|---|
| Pot odds, tính cả trường hợp stack ngắn và số lẻ | Đã có |
| Khả năng ra từng loại bài, lá giúp lên bài | Đã có |
| Khả năng thắng trước bài ngẫu nhiên | Đã có |
| Chơi thử trên trang thật | Đang làm |

Đã kiểm tra với bản ghi 1.000 trạng thái từ bàn thật, gồm fold, all-in và trả tiền thắng. Run it twice và hiển thị theo BB chưa được đối chiếu với trang thật.

Extension không đoán bài hay cách chơi của đối thủ, không tự bấm nút và không gửi dữ liệu ra ngoài. Nó không lưu gì và không chèn gì vào trang.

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
4. Bấm icon **My PokerNow Odds** trên thanh công cụ để mở panel. Nên ghim icon cho dễ bấm.

Sau khi cập nhật code, chạy lại `npm run build`, bấm nút tải lại của extension rồi `F5` trang.

## Sử dụng

- Bấm icon hoặc `Alt+H` để mở panel. Nếu `Alt+H` không chạy, đặt lại ở `chrome://extensions/shortcuts`.
- Đóng panel thì extension ngừng đọc trang.

| Panel hiện | Ý nghĩa |
|---|---|
| `Không có gì để call` | Có thể check |
| `≈` trước con số | Hai số pot trên trang không khớp, kết quả chỉ gần đúng |
| `Không tính xác suất: bài chung bất thường` | Số lá chung không hợp lệ hoặc có lá trùng, ví dụ khi run it twice |
| `Không đọc được: ...` | Không lấy được phần dữ liệu đó từ trang |

## Phát triển

```bash
npm run typecheck
npm test                          # unit test
npx playwright install chromium   # chỉ cần một lần
npm run test:e2e                  # build rồi test trên Chromium
```

- `src/core`: phần tính toán, không phụ thuộc trình duyệt.
- `src/analyzer.ts`: chạy mô phỏng theo từng khối để trang không bị khựng.
- `src/adapter`: đọc trang PokerNow. Trang đổi giao diện thì sửa ở đây.
- `src/ui`: nội dung và giao diện panel.
- `scripts/recon.js`: dán vào Console để ghi lại bàn chơi khi cần tìm lỗi. `Alt+M` đánh dấu lúc panel sai, `reconSave()` tải bản ghi về. Tên người chơi được thay bằng "Player N", nhưng bài thì còn, nên đừng đăng công khai.
- `npm run replay -- <file>`: chạy bản ghi qua code của extension và báo chỗ đáng ngờ.

Kế hoạch chi tiết nằm trong [PLAN.md](PLAN.md).
