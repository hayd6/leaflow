# Matcha LEAFLOW · Own Your Pace

Landing page cho Case Study 03, IMCO334008_02, Nhóm 10. Trang chạy tĩnh, ưu tiên điện thoại. Bộ mã nguồn chứa sẵn toàn bộ tài nguyên cần để build và deploy.

## Xem trên máy

Dùng Node.js 24 và npm. Trong thư mục có `package.json`, chạy lần lượt

```sh
npm ci
npm run dev
```

Mở URL Vite in ra. Chọn Quản lý QR ở chân trang và nhập mật khẩu để mở công cụ. Dùng `npm run build` rồi `npm run preview` để chạy thử bản phát hành qua HTTP.

## Đưa lên GitHub Pages

1. Đưa **nội dung** gói mã nguồn lên nhánh `main`. Giữ cả `.github/workflows/pages.yml`, `.gitignore` và `package-lock.json`. Nếu làm trực tiếp trong thư mục dự án, dùng Git để áp dụng quy tắc bỏ qua tệp. Khi tải bằng giao diện web, chỉ dùng nội dung ZIP đã lọc.
2. Trong repository, mở **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Vào **Actions → Publish LEAFLOW → Run workflow** nếu lần chạy đầu diễn ra trước khi bật Pages. Những lần đẩy thay đổi lên `main` sau đó sẽ tự build và phát hành thư mục `dist/`.
4. Mở URL do GitHub trả về, thường có dạng `https://TEN.github.io/REPO/`. Xác nhận phim, xoay lon và quà tặng. Kiểm tra chuyển hướng `qr.html?go=event_openday` trước khi in QR. Trang dùng đường dẫn tương đối cho cả tên miền riêng và thư mục con.

Nếu chọn phát hành trực tiếp từ nhánh tĩnh, chỉ giải nén gói **leaflow-pages.zip** vào nhánh đó và chọn **Deploy from a branch**. Gói tĩnh dùng `campaign-config.json` ngay cạnh `index.html`.

Tham khảo [hướng dẫn triển khai Vite trên GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).

## Đổi QR

Mở Quản lý QR ở chân trang và nhập mật khẩu. Nút Khóa lại hoặc tải lại trang sẽ khóa giao diện. Mật khẩu chỉ kiểm soát giao diện trên trình duyệt. Việc cập nhật cấu hình công khai vẫn cần quyền ghi vào kho mã nguồn và triển khai lại.

- **QR chiến dịch** dùng URL trung gian cố định, ví dụ `qr.html?go=event_openday`. Chọn nguồn và tải PNG 900 × 900. Đích đến nhận thêm `?src=event_openday` để hiện tên nguồn. Giữ nguyên URL trung gian đã in. Có thể đổi đích riêng từng nguồn hoặc đích chung. Nếu cả hai để trống, mã đưa người xem về trang chủ cùng thư mục.
- **QR voucher** thay `{code}` bằng mã trên thẻ. Ví dụ `https://example.org/doi-ma?id={code}`. Mặc định QR chứa riêng mã. Để mỗi khách nhận QR khác nhau, giữ `{code}` trong mẫu. Đổi cấu hình sẽ áp dụng cho QR hiển thị sau khi cập nhật trang. Ảnh QR voucher đã lưu trước đó vẫn chứa nội dung cũ.
- **Áp dụng thay đổi** bằng cách tải `campaign-config.json`, thay tệp cùng tên trong `public/` và đưa mã nguồn mới lên GitHub. Kiểm tra đích mới trước khi phát hành. Ô URL thư mục website chỉ phục vụ tạo đường dẫn in trên mã.
- **Gian hàng** dùng các khóa `shopLinks.single`, `shopLinks.student`, `shopLinks.discovery` trong cùng JSON. Chỉ điền URL thật của gian hàng khi có. Không đặt khóa bí mật hay dữ liệu cá nhân trong cấu hình công khai.

| Nguồn | Giá trị src |
|---|---|
| Tiếp sức mùa thi | event_tsmt |
| Open Day | event_openday |
| Career Fair | event_career |
| Trạm mùa thi đại học | event_tramdh |
| Poster CVS | cvs_poster |
| Strip CVS | cvs_strip |
| LCD thang máy | lcd_ktx |
| Video chiến dịch | video_hero |
| Video 55 giây | video_55s |

## Kịch bản demo

1. Mở `?src=event_openday`. Cuộn qua ba cảnh hoặc chọn các nút vị. Kéo ngang để xoay 360°, nhấn **Lật lon** để xem mặt sau. Khi canvas có tiêu điểm, dùng phím mũi tên và Home. Nếu máy thiếu WebGL, trang tự dùng ảnh và nút lật. Chế độ giảm chuyển động ưu tiên điều khiển thủ công.
2. Ở chân trang, mở **Tùy chọn đo lường** và chọn **Cho phép**. Xem phim trên 7,5 giây, lật thẻ, làm mini-test, nhận mã, tải quà, rồi mở lại bảng này để xem sự kiện trong phiên. Trang chỉ phát sự kiện nội bộ `leaflow:measurement`, không cài pixel bên thứ ba.
3. Thử A–B–C để nhận gợi ý Yuzu, bấm nút nhận mã và kiểm tra vị điền sẵn. Chọn dưới 16 tuổi để xem form bị chặn. Nhóm 16–17 ẩn lời nhắc và có cờ `no_retarget=true`. Từ 18 tuổi có tùy chọn nhắc mô phỏng. Dùng **số thử** như `0900000000`.
4. Chọn một trong năm cụm trường để mở tìm kiếm Google Maps. Hai quà tặng tải trực tiếp và không yêu cầu điền form.

## Phạm vi mô phỏng

- Trên HTTPS hoặc localhost có lưu trữ, trình duyệt giữ mã, ngày hết hạn, vị chọn và giá trị băm của số thử để trả lại mã cũ. Không lưu số điện thoại nguyên văn. Khi không có lưu trữ, dữ liệu chỉ tồn tại trong bộ nhớ trang.
- Giới hạn 2.000 mã áp dụng cho **một trình duyệt**. Xóa dữ liệu trang hoặc dùng thiết bị khác sẽ có quỹ riêng. Để kiểm soát 2.000 lượt đổi thực, chống đổi trùng tại quầy, gửi Zalo/SMS hoặc thống kê tập trung cần tích hợp máy chủ và đối tác. Không dùng dữ liệu thật để thử.
- 200 CVS là quy mô kế hoạch. Sơ đồ năm cụm, trạng thái, giá, ưu đãi và kênh bán đều minh họa cho bài học. Chưa xác nhận hợp tác hay tồn kho thực tế.

## Cấu trúc

```text
.github/workflows/pages.yml   Tự động xuất bản bản build
index.html                    Trang chiến dịch
qr.html                       Chuyển hướng theo nguồn
public/
  campaign-config.json        Đích QR, mẫu voucher, gian hàng
  media/
    products/                 Ảnh trước, sau và texture hình trụ
    scenes/                   Phông studio ngang, dọc và cảnh nguyên liệu
    film/                     MP4, poster và phụ đề tiếng Việt
    shop/                     Bộ ảnh các gói bán
    gifts/                    PDF và PNG tải về
admin/qr.html                 Công cụ tạo QR có mật khẩu
src/
  cans.js                     Dựng hình, ánh sáng, camera Three.js
  film.js                     Phát phim, tua, bật tắt tiếng và toàn màn hình
  studio.js                   Cuộn, kéo, chuyển cảnh GSAP ScrollTrigger
  main.js                     Tương tác, sự kiện, mini-test, điểm bán
  voucher.js                  Kiểm soát tuổi, cấp mã, QR, đếm ngược
  campaign.js, qr.js          Dữ liệu chiến dịch và chuyển hướng
  qr-tool.js                  Trình tạo QR
  fonts.js, style.css         Be Vietnam Pro, bố cục responsive
scripts/                      Kiểm thử và dựng lại tài nguyên tùy chọn
originals/                    Chỉ có ở máy làm việc, được Git bỏ qua
```

Ảnh mặt trước và sau lấy từ mockup gốc. Hình trụ dùng phép chiếu ngược trên từng mặt. Hai cạnh không có ảnh chụp nên được nội suy từ mép nhãn. Các chữ và mã vạch trên lon thuộc ảnh gốc, độc lập với hai QR do website tạo.

Google Flow cung cấp cảnh nền và hai clip mới. Phim dọc có nhạc piano và tiếng lá từ hai clip Flow, dùng bộ điều khiển riêng của LEAFLOW, 720 × 1280, 24 hình/giây. Hai cảnh 8 giây chồng 1 giây, ghép lon Three.js và chữ tiếng Việt. Không cần tài khoản Flow để chạy trang.

## Kiểm thử và dựng lại

Sau khi build, chạy `npx playwright install chromium` và `npm run qa`. Có thể đặt biến môi trường `CHROMIUM_PATH` trỏ đến tệp thực thi Chromium có sẵn. Bài kiểm thử mở trang dưới `/Leaf/`, đọc QR từ hình ảnh, kiểm tra tương tác, tuổi, thời hạn, cấu hình, điểm bán, nội dung tệp tải và mốc xem phim.

Chỉ khi cần dựng lại tài nguyên trên máy có dữ liệu gốc và FFmpeg, dùng `node scripts/labels.mjs` cho texture. Với phim, chạy `npm run dev` rồi `npm run render:film` ở cửa sổ khác. Biến `LEAF_URL` mặc định là `http://127.0.0.1:5173/`. Hai thao tác này ghi đè bản xuất tương ứng. Tệp tạm nằm trong `.cache/`. Các thư mục `originals/`, `release/`, `dist/`, `.cache/` và `node_modules/` đều được bỏ qua khi dùng Git.

