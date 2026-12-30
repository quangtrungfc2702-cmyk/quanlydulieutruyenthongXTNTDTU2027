# Quản lý truyền thông cơ sở - Xuân Tình Nguyện TDTU 2027

Web tĩnh (HTML, CSS, JavaScript) + Google Apps Script + Google Sheet. Không cần cài thư viện.

## Cài đặt
1. Tạo Google Sheet trống, chọn **Tiện ích mở rộng > Apps Script**, dán toàn bộ `backend/Code.js`, lưu.
2. Vào **Cài đặt dự án > Thuộc tính tập lệnh**, thêm `MATKHAU_ADMIN` với giá trị là mật khẩu admin. Rồi chọn hàm `caiDat`, bấm **Chạy** và cấp quyền.
3. **Triển khai > Tùy chọn triển khai mới > Ứng dụng web**: chạy với tư cách **Tôi**, ai được truy cập **Bất kỳ ai**.
4. Dán link `/exec` vào `js/config.js`.
5. Đăng nhập admin, tạo mật khẩu cho 16 Khoa và tạo hoạt động.

Sửa `Code.js` sau này: dán lại, rồi **Quản lý triển khai > Phiên bản mới**.

## Đưa lên GitHub
Tạo repository Public, chọn **Add file > Upload files**, kéo toàn bộ nội dung thư mục này vào, bấm Commit. Sau đó **Settings > Pages > Deploy from a branch > main / (root)**.

## Lưu ý
- Không ghi mật khẩu thật vào file nào trong repository.
- Tên 16 Khoa nằm ở đầu `backend/Code.js`. Hãy đối chiếu với danh sách của trường.
- Không chia sẻ Google Sheet công khai.
