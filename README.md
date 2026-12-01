# lab4_CSW434

Bài Lab 4 môn Advanced Mobile Programming: ứng dụng React Native Android ghi chú với Firebase Firestore và Firebase Cloud Messaging.

## Nội dung

- [Mã nguồn ứng dụng](Lab4/)
- [Đề bài Lab 4](<Lab 4.pdf>)
- [Hướng dẫn Firebase của bài lab](Lab4_Firebase_Setup_and_Implementation_Guide.docx)
- [Video demo](<Screen Recording 2026-12-01 114017.mp4>)

## Chạy dự án

Yêu cầu Node.js 22 trở lên, JDK 17, Android SDK và thiết bị Android có Google Play services.

```powershell
cd Lab4
npm.cmd ci
npm.cmd --prefix functions ci
```

Thiết lập Firebase:

1. Tạo project trong [Firebase Console](https://console.firebase.google.com/), đăng ký Android app với package **`com.lab4`**. Tải `google-services.json` vào `Lab4/android/app/`.
2. Tạo Firestore Database **`(default)`**, chọn Standard edition. Mở tab Rules, chép nội dung `Lab4/firestore.rules` và Publish. Đổi ngày hết hạn trong rules nếu chạy sau 31/12/2026.
3. Vào Project settings → Service accounts → Generate new private key. Lưu JSON thành `Lab4/functions/service-account-key.json`. Hai file cấu hình phải thuộc cùng project và không được đưa lên Git.
4. Trong thư mục `Lab4`, chạy `npm.cmd run check:config` để kiểm tra.

Xem thêm các bước cấu hình trong [hướng dẫn Firebase](Lab4_Firebase_Setup_and_Implementation_Guide.docx).

Chạy mỗi lệnh trong một terminal tại thư mục `Lab4`:

```powershell
npm.cmd start
npm.cmd run android
npm.cmd run sender
```

Cấp quyền thông báo khi Android hỏi. Chờ nút **Push on** và sender báo **Listening** rồi thêm ghi chú. Khi app chạy nền hoặc đã đóng, tạo ghi chú từ terminal khác để thử thông báo:

```powershell
npm.cmd --prefix functions run add-note -- "Demo notification from my computer"
```

Chạm thông báo để mở danh sách Notes. Không dùng Force stop để mô phỏng đóng app; hãy vuốt khỏi Recent apps.

## Chức năng

- Thêm ghi chú và lưu thời gian từ server.
- Danh sách ghi chú cập nhật thời gian thực bằng Firestore `onSnapshot`.
- Chạm ghi chú và xác nhận để xóa.
- Phát thông báo FCM đến topic `notes` khi có ghi chú mới.
- Nhận thông báo khi app đang mở, chạy nền hoặc đã đóng; chạm thông báo mở danh sách Notes.
- Sender tự nối lại khi mất kết nối và tránh gửi lại thông báo cho ghi chú đã xử lý.

Đã build và chạy với Firebase thật trên Pixel 9 Android 15. Source có 8 kiểm thử cho ứng dụng và 6 kiểm thử cho sender. Chạy kiểm tra bằng `npm.cmd run verify` trong thư mục `Lab4`.
