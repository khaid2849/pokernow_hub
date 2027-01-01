# PLAN: Công cụ tính xác suất bài trực tiếp cho PokerNow

Chrome extension dùng cá nhân. Làm lần lượt từng giai đoạn, xong mỗi giai đoạn thì **dừng lại chờ duyệt**.

Độ tin cậy của thông tin về PokerNow:
- **[OK]**: đã thấy trên trang thật, trong `test/fixtures/recon/`.
- **[NGUỒN]**: lấy từ code mã nguồn mở, chưa thấy trên trang thật.
- **[CẦN KIỂM]**: phỏng đoán, xác nhận ở Giai đoạn 0.

---

## 1. Phạm vi

Một side panel của Chrome bên cạnh bàn chơi pokernow, hiển thị theo thời gian thực:
1. **Khả năng ra bài**: phần trăm có từng loại bài (đôi, sảnh, thùng...) khi ra đủ 5 lá chung.
2. **Lá giúp lên bài**: ở lá kế tiếp, những lá nào nâng loại bài, bao nhiêu lá, bao nhiêu phần trăm.
3. **Khả năng thắng**: phần trăm thắng và hòa với bài trên tay, coi bài đối thủ là **ngẫu nhiên**.
4. **Pot odds**: phần trăm tối thiểu cần để call hòa vốn, chỉ tính từ pot và mức cược.

Chỉ hỗ trợ No Limit Texas Hold'em.

### Không làm
- Không đoán bài, range hay cách chơi của đối thủ. Không tính EV.
- Không đọc log, không lưu ván, không theo dõi hay lưu thông tin đối thủ.
- Không tự bấm nút, không tự chơi, không hiện chữ CALL hay FOLD.
- Không gọi mạng. Không tài khoản, không analytics.
- Không che giấu extension.
- Không sao chép tên, giao diện, văn bản của extension khác.

### Trước khi dùng
- [Điều khoản PokerNow](https://network.pokernow.com/service_terms) (đọc ngày 31/12/2026) không nhắc tới HUD, overlay hay extension, nhưng mục V cấm sao chép hoặc "scrape" dịch vụ khi chưa được phép. Không có nghĩa là công cụ này được cho phép; muốn chắc thì hỏi PokerNow.
- Đây là trợ giúp trực tiếp trong ván: báo cho cả bàn biết trước khi dùng.
- Luôn có công tắc tắt nhanh.

---

## 2. Quyết định kỹ thuật

| Vấn đề | Chọn |
|---|---|
| Nền tảng | Manifest V3: side panel, content script, và service worker chỉ để mở panel khi bấm icon |
| Ngôn ngữ | TypeScript + esbuild |
| Thư viện runtime | Không có |
| Dữ liệu | Đọc DOM |
| Lưu trữ | Không lưu gì |
| Quyền | Chỉ `sidePanel` (người dùng duyệt ngày 01/01/2027) |
| Test | Vitest cho phần tính toán và đọc DOM, Playwright cho e2e |

```
pokernow_hub/
├─ PLAN.md / CLAUDE.md / manifest.json
├─ package.json / tsconfig.json / build.mjs
├─ scripts/
│  ├─ recon.js           # ghi lại bàn chơi, dán vào Console
│  └─ replay.mjs         # chạy bản ghi qua code của extension
├─ src/
│  ├─ analyzer.ts        # chạy mô phỏng theo khối, hủy khi bàn đổi
│  ├─ core/              # thuần TypeScript, KHÔNG đụng DOM hay chrome.*
│  │  ├─ cards.ts
│  │  ├─ odds.ts         # pot odds
│  │  ├─ evaluator.ts
│  │  ├─ draws.ts        # khả năng ra bài, lá giúp lên bài
│  │  └─ equity.ts       # khả năng thắng
│  ├─ adapter/           # NƠI DUY NHẤT biết về PokerNow
│  │  ├─ selectors.ts
│  │  └─ dom-reader.ts   # DOM → TableState
│  ├─ ui/view.ts         # TableState + xác suất → nội dung panel
│  ├─ ui/panel.ts        # nội dung panel → DOM
│  ├─ sidepanel.ts       # nối với tab đang mở, chạy tính toán
│  ├─ background.ts      # bấm icon thì mở panel
│  └─ content.ts         # đọc bàn, gửi TableState sang panel
├─ static/               # HTML và CSS của side panel
├─ test/{unit,e2e,fixtures}/
└─ dist/                 # thư mục để "Load unpacked"
```

`core` không import từ thư mục khác. PokerNow đổi giao diện thì chỉ sửa `adapter`.

Content script khớp `https://www.pokernow.com/games/*` và `https://www.pokernow.club/games/*`, chạy ở `document_idle`.

---

## 3. Đọc bàn chơi

### 3.1 Selector
Đối chiếu ngày 31/12/2026 với `1-preflop.json` và `2-flop-bet.json` (bàn 2 người).

| Dữ liệu | Selector | Tin cậy |
|---|---|---|
| Bàn chơi | `.table` | [OK] |
| Người chơi (bỏ ghế trống) | `.table-player:not(.table-player-seat)` | [OK], riêng class ghế trống là [NGUỒN] |
| Bản thân | `.you-player` | [OK] |
| Đang chờ vào ván | `.you-player > .waiting, .you-player > .waiting-next-hand` | [NGUỒN] |
| Stack | `.table-player-stack .normal-value` | [OK] |
| Cược hiện tại | `.table-player-bet-value .normal-value`; check thì thẻ có class `check` và chữ `check` | [OK] |
| Người đang đến lượt | `.decision-current` trên `.table-player` | [OK] |
| Đã fold | class `fold` trên `.table-player`, bài bị gỡ khỏi trang hoặc ẩn bằng `hide` | [OK] |
| Vắng mặt | class `offline` trên `.table-player` | [NGUỒN] |
| All-in | `.table-player-stack` ghi `All In` | [OK] |
| Thắng ván | class `winner` trên `.table-player`, stack dạng `640 +930`, pot về 0 | [OK] |
| Pot chưa gồm cược vòng này | `.table-pot-size .main-value .normal-value` | [OK] |
| Pot tổng | `.table-pot-size .add-on-container .normal-value` | [OK] |
| Bài của mình | `.you-player .table-player-cards .card-container.flipped` | [OK] |
| Bài úp của đối thủ | `.card-container` không có `flipped`, bên trong không có `.value` | [OK] |
| Bài chung | `.table-cards .card-container.flipped` | [OK] |
| Giá trị / chất của một lá | `.value` / `.sub-suit`, chất là chữ `c d h s` | [OK] |
| Loại game | `.game-infos .current-type`, giá trị `NLH` | [OK] |
| Blind | `.game-infos .blind-value .normal-value`: số thứ nhất SB, số thứ hai BB | [OK] |

### 3.2 Bẫy
- **Pot có hai số.** Dùng `main-value` + các cược. Pot tổng đã gồm cược, cộng thêm sẽ bị tính hai lần. [OK]: preflop 0 + 20 + 20 = 40, flop 40 + 20 = 60.
- **Tự kiểm tra:** `main-value` + tổng cược phải bằng pot tổng. Lệch thì hiện `≈` ở dòng pot odds, và là dấu hiệu đọc sai.
- **Đọc số từ `.normal-value`**, nằm trong `.chips-value`. [OK] khi hiển thị theo chip. Không có `.normal-value` thì trả `null`, trừ ô `check`.
- **Hiển thị theo BB:** pot, cược và stack phải cùng đơn vị. [CẦN KIỂM]
- **Số không sạch:** `"400 +1200"`, `"1,000"`, `"All In"`. Lấy số đầu tiên, bỏ dấu phẩy, giữ phần thập phân. Ô cược `"check"` → 0.
- **Không đọc được thì trả `null`**, không trả 0 hay NaN. UI hiện `—`.
- **`card-s` là chất bích, `card-s-K` là quân K.** [OK] Vì vậy đọc từ `.value` và `.sub-suit`, không đọc từ tên class.
- Quân 10 có thể ghi `10` hoặc `T`: nhận cả hai.
- **Run it twice:** bài chung có thể có hai bộ; `.table-cards` có class `run-1` khi chạy một lần [OK]. Số lá không phải 0, 3, 4, 5 hoặc có lá trùng thì không tính xác suất. [CẦN KIỂM]
- **Flop ra úp rồi lật từng lá** trong khoảng nửa giây. [OK] Lúc đó không được coi là preflop: hiện `Đang lật bài chung`.
- `.table` có thể xuất hiện muộn hoặc bị render lại: chờ bằng `MutationObserver`, gắn lại khi node bị thay. Gộp các thay đổi trong một frame thành một lần đọc.

### 3.3 Kiểu dữ liệu
```ts
interface TableState {           // src/core/table.ts
  phase: 'playing' | 'dealing' | 'over'; // đang chơi, đang lật flop, đã có người thắng
  gameType: string | null;
  potMain: number | null;      // chưa gồm cược vòng này
  potTotal: number | null;     // chỉ để tự kiểm tra
  bigBlind: number | null;
  board: Card[] | null;        // null = bài chung bất thường
  heroCards: Card[] | null;
  players: SeatState[];
}
interface SeatState {
  stack: number | null;
  bet: number | null;          // không có cược = 0, không đọc được = null
  isHero: boolean; inHand: boolean; isTurn: boolean; allIn: boolean;
}
```

---

## 4. Công thức

### 4.1 Pot odds
```
mức cược = max(mọi cược)
call     = min(max(0, mức cược − cược của mình), stack của mình)
trần     = cược của mình + call
pot      = potMain + Σ min(cược từng đối thủ, trần) + cược của mình
cần      = call / (pot + call)
```
- `call = 0` thì không hiện pot odds.
- Cược của người đã fold trong vòng này vẫn tính vào pot.
- **BB all-in thiếu chip:** preflop, nếu còn đối thủ chưa all-in thì mức cược tối thiểu là 1 BB, kể cả khi ô cược của BB nhỏ hơn.
- Có side pot mà mình không được tranh thì kết quả chỉ gần đúng: hiện `≈`.

### 4.2 Khả năng ra bài và lá giúp lên bài
Chỉ dùng bài của mình và bài chung, không liên quan tới đối thủ.

- **Khả năng ra bài:** liệt kê mọi cách ra nốt bài chung, đếm loại bài tốt nhất cuối cùng. Các loại không chồng nhau, tổng 100%.
  - Flop 1.081 cách, turn 46 cách: tính **chính xác**.
  - Preflop hơn 2,1 triệu cách: đếm chung trong lượt mô phỏng ở 4.3.
  - River: chỉ hiện loại bài đang có.
- **Lá giúp lên bài:** chỉ ở flop và turn. Thử từng lá chưa thấy (flop 47, turn 46), gom những lá nâng **loại bài** theo loại đạt được. Phần trăm = số lá / số lá chưa thấy.
- Lá chưa thấy gồm cả bài trong tay đối thủ. Không trừ, vì không biết đó là lá nào.
- Ghi trong tooltip: lên loại bài không chắc là thắng. Ví dụ bài chung ra đôi thì đối thủ cũng có đôi đó.

### 4.3 Khả năng thắng: Monte Carlo
- Bộ đánh giá 7 lá trả về một số nguyên, so sánh trực tiếp.
- Mỗi lượt: chia ngẫu nhiên 2 lá cho từng đối thủ còn trong ván và nốt bài chung từ các lá chưa thấy, rồi so bài.
- Hiện riêng **Thắng** (thắng một mình) và **Hòa** (chia pot).
- 10.000 lượt, sai số chuẩn tối đa khoảng ±0,5 điểm. Chạy từng khối 2.000 lượt, nhường luồng giữa các khối, hiện số tạm rồi cập nhật.
- Chỉ tính lại khi bài của mình, bài chung hoặc số đối thủ thay đổi. Trạng thái đổi thì hủy lượt đang chạy.
- UI luôn ghi số đối thủ và chữ "bài ngẫu nhiên".
- Hạn chế, ghi trong tooltip: đối thủ cược hoặc raise thường có bài tốt hơn ngẫu nhiên, nên khả năng thắng thực tế thường **thấp hơn** số này. Vì vậy panel không tô xanh/đỏ để so với pot odds.

---

## 5. Giao diện

Side panel của Chrome, nằm ngoài trang nên không che nút nào. Từ trên xuống:

1. **Khả năng thắng:** phần trăm lớn, hòa, thanh tỉ lệ, số đối thủ và lời nhắc "bài ngẫu nhiên".
2. **Cần thắng để hòa vốn:** phần trăm, số chip call và pot.
3. **Khi ra đủ 5 lá:** mỗi loại bài một dòng có thanh tỉ lệ, cao trước. Loại 0% không hiện. River thì thay bằng **Bài của bạn**.
4. **Lá kế tiếp giúp lên bài:** số lá, phần trăm và từng lá cụ thể. Chỉ có ở flop và turn.

- Mở bằng icon của extension hoặc `Alt+H`. Đóng panel thì ngừng đọc trang và ngừng tính.
- Panel theo tab đang mở. Tab không có bàn PokerNow thì hướng dẫn mở bàn hoặc `F5`.
- Extension không chèn gì vào trang PokerNow.
- Đã fold hoặc chưa có bài: hiện trạng thái chờ, không giữ số cũ.
- Không đọc được phần nào thì ghi rõ phần đó.
- Chèn chữ bằng `textContent`, không dùng `innerHTML`.
- Thiết kế riêng, không sao chép tên, màu hay văn bản của extension khác.

---

## 6. Các giai đoạn

### Giai đoạn 0: Khảo sát trang thật (người dùng tự làm)
Mở một bàn riêng, `F12` → **Console**, dán nội dung `scripts/recon.js` rồi gõ `reconSave()` ở từng thời điểm. Chrome chặn dán thì gõ `allow pasting` trước.

| Thời điểm | Tên file |
|---|---|
| Preflop, đang đến lượt mình | `1-preflop.json` |
| Flop, đối thủ vừa cược | `2-flop-bet.json` |
| Có người all-in | `3-allin.json` |
| Đang trả tiền thắng | `4-payout.json` |
| Bật hiển thị theo BB, nếu có | `5-bb.json` |
| Run it twice, nếu gặp | `6-twice.json` |

Lưu vào `test/fixtures/recon/`. File có tên người chơi và bài của mình: không đăng công khai, đưa thư mục này vào `.gitignore`.

Có file 1 và 2 là bắt đầu được Giai đoạn 1.

**Tiến độ:** đã có preflop, flop, fold, all-in, trả tiền thắng. Còn thiếu hiển thị theo BB và run it twice.

**Xong khi:** các mục [NGUỒN] và [CẦN KIỂM] ở mục 3 được cập nhật theo file thật. Mục nào chưa có file thì giữ nguyên nhãn.

### Giai đoạn 1: Khung dự án + pot odds
**Trạng thái:** code xong, test đạt; chờ người dùng thử trên trang thật.

- Scaffold, build, `selectors.ts`, `dom-reader.ts`, `odds.ts`, panel tối thiểu, `Alt+H`.
- **Xong khi:** đạt test 7.1; đọc đúng các file recon (bảng dưới); bàn tải chậm 5 giây vẫn chạy.

| File | Bài | Bài chung | Pot | Cược đối thủ / mình | Panel |
|---|---|---|---|---|---|
| `1-preflop.json` | 5c 7c | chưa có | 40 | 20 / 20 | không có gì để call |
| `2-flop-bet.json` | 5c 7c | Ks 6s 9d | 60 | 20 / 0 | cần 25,0% để call 20 |

### Giai đoạn 2: Khả năng ra bài + khả năng thắng
**Trạng thái:** code xong, test đạt; chờ người dùng thử trên trang thật.

- `evaluator.ts`, `draws.ts`, `equity.ts` và các phần tương ứng trên panel.
- **Xong khi:** đạt test 7.2, 7.3 và 7.4; mỗi khối tính không quá 50 ms.

### Giai đoạn 3: Chơi thử
**Trạng thái:** đã sửa các lỗi từ bản ghi đầu tiên; chờ người dùng chơi thử bản mới.

- Người dùng dán `scripts/recon.js` vào Console một lần, chơi khoảng 50 ván, `Alt+M` khi panel sai, `reconSave()` để lưu vào `test/fixtures/recon/`.
- `npm run replay -- <file>` chạy bản ghi qua đúng code của extension và liệt kê chỗ đáng ngờ. Sửa lỗi, lưu trạng thái liên quan thành fixture bằng `--fixture`.
- Cần có trong bản ghi: fold ở bàn từ 3 người, all-in, trả tiền thắng. Nếu gặp thì thêm run it twice và hiển thị theo BB.
- Bản ghi đầu tiên (1.000 trạng thái, 01/01/2027): call đúng 11/11 lần, số đối thủ đúng 671/671 trạng thái, không lần nào lệch pot. Tìm ra và đã sửa: flop đang lật bị coi là preflop; hết ván vẫn hiện pot 0.
- Chưa gặp: run it twice, hiển thị theo BB, người vắng mặt.
- **Xong khi:** không còn lỗi sai pot, call hoặc bài đã biết.

---

## 7. Test bắt buộc

### 7.1 Pot odds
| potMain | Cược đối thủ | Cược mình | Stack mình | Call | Cần |
|---|---|---|---|---|---|
| 180 | 135 | 0 | 880 | 135 | 30,0% |
| 0.75 | 0.50 | 0 | 20.25 | 0.50 | 28,6% |
| 100 | 500 | 0 | 100 | 100 | 33,3% |
| 100 | 500 và 300 | 0 | 100 | 100 | 25,0% |
| 60 | 150 | 50 | 800 | 100 | 27,8% |
| 180 | không có | 0 | 880 | 0 | không hiện |

### 7.2 Khả năng thắng
Evaluator, đối thủ có bài cố định. Test tự liệt kê, không thêm chế độ này vào extension:

| Bài | Đối thủ | Bài chung | Thắng |
|---|---|---|---|
| Ah Kh | Qc Qd | 2h 7h 9c 3s | 15/44 = 34,09% |
| Ah Kh | Qc Qd | 2h 7h 9c | 536/990 = 54,14% |
| Ks Ad | 9h 8h | 6h Kc Tc Qh | 32/44 = 72,73% |
| As Ks | Ad Kd | 2h 7c 9c 3h | hòa 100% |
| 2c 3d | 4h 5s | As Ks Qs Js Ts | hòa 100% |

Trước 1 đối thủ ngẫu nhiên, giá trị chính xác do liệt kê hết. Mô phỏng được lệch ±1 điểm:

| Bài | Bài chung | Thắng | Hòa |
|---|---|---|---|
| Ah Kh | 2h 7h 9c | 70,31% | 0,72% |
| Ah Kh | 2h 7h 9c 3s | 58,43% | 0,69% |
| Ah Kh | 2h 7h 9c 3s Kd | 89,90% | 0,61% |
| 8s 9d | Ts Jc 2h | 48,46% | 3,89% |

Preflop, bài ngẫu nhiên. Cột cuối là thắng + phần được chia khi hòa, lệch ±1 điểm:

| Bài | Số đối thủ | Thắng + phần hòa |
|---|---|---|
| As Ah | 1 | 85,2% |
| As Ah | 3 | 63,9% |
| 7h 2c | 1 | 34,6% |

Mô phỏng trong test dùng seed cố định và đủ số lượt để không lúc qua lúc trượt.

Evaluator test riêng: sảnh A-2-3-4-5, hai bộ ba trong 7 lá thành cù lũ, ba đôi trong 7 lá, thùng 6 lá, sảnh và thùng cùng lúc nhưng không phải thùng phá sảnh.

### 7.3 Khả năng ra bài và lá giúp lên bài
Khi ra đủ 5 lá, phải khớp chính xác số cách. Loại không ghi là 0:

| Bài | Bài chung | Tổng | Số cách |
|---|---|---|---|
| Ah Kh | 2h 7h 9c | 1.081 | mậu thầu 252, đôi 360, hai đôi 78, sám cô 13, thùng 378 |
| 8s 9d | Ts Jc 2h | 1.081 | mậu thầu 240, đôi 396, hai đôi 90, sám cô 15, sảnh 340 |
| 7s 7d | 7h Kc 2d | 1.081 | sám cô 720, cù lũ 315, tứ quý 46 |
| Ah Kh | 2h 7h 9c 3s | 46 | mậu thầu 21, đôi 16, thùng 9 |

Preflop, mô phỏng được lệch ±1 điểm:

| Bài | Mậu thầu | Đôi | Hai đôi | Sám cô | Sảnh | Thùng | Cù lũ | Tứ quý | Thùng phá sảnh |
|---|---|---|---|---|---|---|---|---|---|
| Ah Kh | 18,22% | 43,27% | 22,14% | 4,34% | 3,09% | 6,53% | 2,22% | 0,13% | 0,05% |
| As Ah | 0% | 35,98% | 39,67% | 11,77% | 1,22% | 1,96% | 8,55% | 0,84% | 0,01% |

Lá kế tiếp giúp lên bài:

| Bài | Bài chung | Kết quả |
|---|---|---|
| Ah Kh | 2h 7h 9c | thùng 9/47, đôi 14/47 |
| 8s 9d | Ts Jc 2h | sảnh 8/47, đôi 15/47 |
| 7s 7d | 7h Kc 2d | tứ quý 1/47, cù lũ 6/47 |
| Ah Kh | 2h 7h 9c 3s | thùng 9/46, đôi 16/46 |

### 7.4 E2E
Playwright nạp `dist/` vào Chromium, trả HTML fixture cho cả `.com` và `.club`. Kiểm tra: panel hiện, số đúng sau khi đổi lượt và khi ra thêm bài chung, panel theo đúng tab đang mở và sau khi tải lại, không có lỗi console, trang không bị chèn gì, extension không gửi request nào.

---

## 8. Nội dung CLAUDE.md (tạo ở Giai đoạn 1)
```markdown
# Xác suất bài cho PokerNow
Đọc PLAN.md trước khi làm. Chỉ làm đúng giai đoạn được yêu cầu rồi dừng.

- Giải thích bằng tiếng Việt. Code, tên biến, commit bằng tiếng Anh.
- Thay đổi nhỏ gọn, không refactor ngoài phạm vi.
- `src/core` không được dùng DOM hay chrome.*. Selector chỉ nằm trong `src/adapter/selectors.ts`.
- Viết test trước cho odds, evaluator, draws và equity.
- Không thêm range, dự đoán hay chỉ số về đối thủ.
- Không sửa giá trị mong đợi ở mục 7 để test qua. Thấy sai thì dừng lại và hỏi.
- Không thêm dependency runtime, không thêm quyền vào manifest.
- Không gọi mạng. Không tự bấm nút trên bàn.
- Trước khi báo xong: `npm run typecheck && npm test && npm run build`.
```

## 9. Nguồn tham khảo
Giấy phép MIT, dùng lại code thì giữ ghi chú nguồn:
- [csong2022/pokernow-gpt](https://github.com/csong2022/pokernow-gpt): selector, trong `src/live/pokernow/`
- [Zehmosu/PokerNow](https://github.com/Zehmosu/PokerNow): selector

Không có giấy phép, chỉ xem ý tưởng, không sao chép code:
- [originalpete/pokernow-pot-odds-extension](https://github.com/originalpete/pokernow-pot-odds-extension): cách gắn widget vào bàn
