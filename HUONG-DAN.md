# Tán xạ hạt alpha: thí nghiệm ảo AR

## Mở chương trình
- **Máy tính:** mở `index.html` bằng Chrome hoặc Edge. Nếu camera không chạy, gõ `node serve.js` trong thư mục này rồi mở http://localhost:8080.
- **Điện thoại:** trình duyệt chỉ cho dùng camera trên trang `https`. Tải các tệp `index.html`, `style.css`, `physics.js`, `scene.js`, `ar.js`, `app.js` lên một nơi lưu trang tĩnh có https (GitHub Pages, Netlify...), rồi mở đường dẫn đó trên điện thoại.
- Cần có mạng khi mở: thư viện 3D (three.js), thư viện nhận thẻ (js-aruco) và phông chữ tải từ internet.

## Xem AR
1. Bấm **Mở AR**, rồi **In thẻ AR** (cạnh ô đen khoảng 8 cm, giữ viền trắng). Cũng có thể hiện thẻ trên màn hình khác.
2. **Camera và thẻ AR:** hướng camera vào thẻ, mô hình đứng trên thẻ. Xoay thẻ để xem các phía. Không có thẻ thì kéo để xoay.
3. **Đặt lên mặt bàn:** nút này chỉ hiện trên máy hỗ trợ (Android có ARCore, dùng Chrome). Quét mặt bàn rồi chạm để đặt.

## Kính hiển vi quay theo điện thoại
- Chưa có thẻ hoặc chưa đặt lên bàn: quay điện thoại sang trái, phải thì kính quay quanh lá kim loại cùng chiều.
- AR đã thấy thẻ hoặc đã đặt lên bàn: đi vòng quanh mô hình, kính luôn ở phía người xem.
- iPhone: bấm nút **Kính quay theo máy** một lần để cho phép dùng cảm biến. Bấm lại để tắt, khi đó chỉnh góc bằng thanh trượt.

## Hiển thị đường đi
- Phòng thí nghiệm: nút **Đường đi α** bật hoặc tắt các vết hạt. Mỗi lần mở chương trình, đường đi được ẩn: chỉ có chớp sáng trên màn, đúng như người làm thí nghiệm nhìn thấy.
- Bên trong nguyên tử: chùm hạt có tiết diện tròn, các đường đi trải ra 3 chiều. Kéo để xoay và nhìn dọc theo trục.

## Gợi ý tiến trình (khoảng 30 phút)
1. **Dự đoán:** học sinh chọn điều mô hình Thomson dẫn tới.
2. **Thí nghiệm:** bắn hạt, xoay kính hiển vi qua 30°, 60°, 120°, 150°, ghi số chớp sáng. Bắn nhanh 2–3 triệu hạt. Chuyển sang "Giả sử kiểu Thomson" để thấy không hạt nào lệch lớn.
3. **So sánh:** xem lần lượt mô hình Thomson rồi Rutherford, đổi tham số va chạm b, đối chiếu đường dự đoán của hai mô hình với số liệu.
4. **Kết luận:** rút ra cấu tạo nguyên tử, làm 4 câu tự kiểm tra.

Câu hỏi mở rộng: thay vàng bằng nhôm hoặc tăng bề dày lá thì số hạt bật ngược đổi thế nào? Tỉ lệ này phụ thuộc Z² và tỉ lệ thuận với bề dày.

## Cơ sở vật lí
- Rutherford: P(>θ) = πnt(D/2)²cot²(θ/2), D = 2Ze²/(4πε₀E). Quỹ đạo quanh hạt nhân được tích phân từ lực Coulomb.
- Thomson: quả cầu tích điện đều, góc lệch nhỏ cộng dồn ngẫu nhiên qua nhiều nguyên tử.
- "Thực nghiệm" là số liệu mô phỏng theo công thức Rutherford, không phải số liệu gốc của Geiger và Marsden.
- Kiểm tra phần tính toán: `node kiem-tra.js`.
