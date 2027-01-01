# Xác suất bài cho PokerNow
Đọc PLAN.md trước khi làm. Chỉ làm đúng giai đoạn được yêu cầu rồi dừng.

- Giải thích bằng tiếng Việt. Code, tên biến, commit bằng tiếng Anh.
- Thay đổi nhỏ gọn, không refactor ngoài phạm vi.
- `src/core` không được dùng DOM hay chrome.*. Selector chỉ nằm trong `src/adapter/selectors.ts`.
- Viết test trước cho odds, evaluator, draws và equity.
- Không thêm range, dự đoán hay chỉ số về đối thủ.
- Không sửa giá trị mong đợi ở mục 7 để test qua. Thấy sai thì dừng lại và hỏi.
- Không thêm dependency runtime, không thêm quyền vào manifest ngoài `sidePanel` (đã duyệt).
- Không gọi mạng. Không tự bấm nút trên bàn.
- Trước khi báo xong: `npm run typecheck && npm test && npm run build`.
