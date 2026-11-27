# GEO SMART 2D & 3D

**HỆ THỐNG HỌC TẬP, MÔ PHỎNG VÀ KIỂM TRA ĐỊA LÍ THÔNG MINH THPT 10 · 11 · 12**

> **Khám phá Trái Đất – Hiểu thế giới.**

- **Kho lưu trữ mục tiêu:** `dia-ly-smart`
- **Tên miền triển khai mục tiêu:** `https://dia-ly-smart.vercel.app/`
- **Tên ứng dụng PWA:** `GEO SMART`
- **Bản quyền:** `Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện`

---

## 1. Giới thiệu tổng quan (Đầy đủ 25 phân hệ tích hợp)

**GEO SMART 2D & 3D** là ứng dụng Web App & PWA Offline độc lập, bám sát **Chương trình GDPT 2018** (ưu tiên bộ SGK Địa lí 10, 11, 12 *Kết nối tri thức với cuộc sống*) và định hướng kiểm tra, đánh giá năm học **2026–2027** (Công văn 7991/BGDĐT-GDTrH, Thông tư 22/2021/TT-BGDĐT, cấu trúc tham chiếu Tốt nghiệp THPT 2026).

Ứng dụng vận hành hoàn toàn trên trình duyệt, **không yêu cầu API trả phí**, **không yêu cầu cấu hình Firebase hay khóa API** để sử dụng các tính năng học tập, mô phỏng, tạo đề và xuất tài liệu.

### Danh mục 25 phân hệ
1. Học tập theo SGK Địa lí 10, 11, 12 (đủ chương, bài, chuyên đề học tập, so sánh quốc gia lớp 11, vùng kinh tế Việt Nam lớp 12 tách bạch số liệu SGK và ghi chú hành chính 2026).
2. Mô phỏng tương tác 2D (SVG/Canvas, bộ quản lí nhãn chống chồng chữ `GlobalLabelManager`).
3. Mô phỏng tương tác 3D (Three.js/WebGL tạo hình 3D thật, không dùng ảnh tĩnh giả lập).
4. Quan sát đồng thời 2D và 3D (`2D | 3D | 2D + 3D`, đồng bộ chọn đối tượng và tham số).
5. Atlat số và GIS (18 lớp bản đồ Việt Nam đầy đủ chủ quyền Quần đảo Hoàng Sa – Đà Nẵng và Quần đảo Trường Sa – Khánh Hòa, đo khoảng cách Haversine, diện tích đa giác, so sánh bản đồ).
6. Thực hành địa hình (Bản đồ đường đồng mức 2D đồng bộ khối địa hình DEM 3D phóng đại 1×–5×, vẽ lát cắt địa hình A→B).
7. Vẽ và phân tích biểu đồ (ECharts 2D đủ 8 dạng biểu đồ Địa lí, nhập Excel/CSV, gợi ý thông minh, nhận xét tự động, xuất PNG/SVG/XLSX).
8. Công cụ tính toán địa lí (đầy đủ 25 công thức dân cư, kinh tế, khí hậu, bản đồ, múi giờ; hỗ trợ dấu phẩy tiếng Việt).
9. Trình soạn thảo công thức trực quan MathLive (không bắt buộc nhập mã LaTeX).
10. 12 Trò chơi học tập tương tác (3 mức độ, giải thích khoa học, lưu điểm cao cục bộ).
11. Ôn tập và luyện thi Tốt nghiệp THPT 2026 (đề 50 phút 28 câu / 40 lệnh hỏi, chấm điểm phi tuyến Phần II Đúng/Sai, ôn câu làm sai).
12. Ngân hàng câu hỏi (quản lí CRUD, siêu dữ liệu đầy đủ, phát hiện trùng lặp, sao lưu/khôi phục JSON).
13. Tạo đề kiểm tra theo 4 phương thức (Soạn trực tiếp + MathLive, chọn ngân hàng, tự động theo ma trận, nhập Word/Excel/Văn bản).
14. Tạo ma trận đề (CV 7991 & THPT 2026, bảng cuộn ngang và xem toàn màn hình).
15. Tạo bản đặc tả đồng bộ trực tiếp với ma trận.
16. Tạo đề theo định hướng thi tốt nghiệp THPT năm 2026.
17. Trộn đề và quản lí mã đề (2–40 mã đề bằng Fisher-Yates có hạt giống tái lập, tự khóa phương án phụ thuộc thứ tự).
18. Đáp án tổng hợp và hướng dẫn chấm chi tiết cho từng mã đề.
19. Phiếu trả lời trắc nghiệm chuẩn in A4 OMR (mẫu THPT 2026 và 20–100 câu) + xuất khóa chấm CSV/JSON.
20. Xuất Word (`.docx`), PDF (`.pdf`), Excel (`.xlsx`) và gói ZIP 10 thư mục chuẩn nộp Tổ chuyên môn.
21. Quản lí lớp học, nhập/xuất danh sách Excel, giao bài và mô phỏng góc Học sinh – Phụ huynh.
22. Góc giáo viên (Kế hoạch bài dạy, Phiếu học tập Word/PDF, kịch bản trình chiếu).
23. Trình chiếu bài giảng 16:9 (phím `H` ẩn thanh công cụ, `F` toàn màn hình, `Space` chạy/dừng).
24. Hướng dẫn sử dụng 1 phút & Bảng theo dõi hoàn thiện 25 phân hệ.
25. PWA cài đặt trên máy tính/điện thoại và sử dụng ngoại tuyến (Offline).

---

## 2. Hướng dẫn cài đặt và chạy cục bộ (Local)

Yêu cầu môi trường: **Node.js ≥ 18** và **npm ≥ 9**.

```bash
# 1. Cài đặt các gói phụ thuộc
npm install

# 2. Chạy máy chủ phát triển (mặc định cổng 3000)
npm run dev

# 3. Kiểm tra kiểu TypeScript & mã nguồn
npm run lint

# 4. Đóng gói bản sản phẩm (tự động sinh Service Worker & Manifest PWA)
npm run build

# 5. Xem thử bản đóng gói sản phẩm
npm run preview
```

---

## 3. Triển khai lên GitHub & Vercel

1. Đẩy mã nguồn lên kho GitHub `dia-ly-smart`:
   ```bash
   git init
   git add .
   git commit -m "feat: khởi tạo GEO SMART 2D & 3D đủ 25 phân hệ"
   git branch -M main
   git remote add origin https://github.com/<tai-khoan>/dia-ly-smart.git
   git push -u origin main
   ```
2. Truy cập [Vercel](https://vercel.com/), chọn **Import Project** → chọn kho `dia-ly-smart`.
3. Giữ nguyên thiết lập Vite mặc định:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Gắn tên miền đích `https://dia-ly-smart.vercel.app/` (hoặc tên miền riêng của nhà trường).

---

## 4. Quản lí dữ liệu cục bộ, cập nhật học liệu & tiêu chuẩn 2026

- **Lưu trữ mặc định (Offline-first):** Dữ liệu Ngân hàng câu hỏi, 13 Hồ sơ đề mẫu 2026–2027, Sổ tiêu chuẩn đánh giá, Danh sách lớp học, Giáo án và Điểm trò chơi được lưu trực tiếp trong **IndexedDB** (qua Dexie.js).
- **Sao lưu & chuyển máy:** Vào mục **Tạo đề & Ma trận → Ngân hàng → Sao lưu JSON** để tải toàn bộ dữ liệu về máy và dùng **Khôi phục JSON** trên thiết bị khác.
- **Cập nhật văn bản pháp quy & tiêu chuẩn 2026:** Vào **Tạo đề & Ma trận → Tiêu chuẩn 2026**. Các văn bản chưa đối chiếu bản gốc (ví dụ mục rà soát Thông tư 89/2026/TT-BGDĐT) luôn được đánh dấu *Chờ xác minh văn bản gốc*; giáo viên có thể tải lên tệp PDF/DOCX bản gốc từ cổng thông tin Bộ GD&ĐT / Sở GD&ĐT để cập nhật trạng thái xác minh.
- **Mở rộng đồng bộ lớp học trực tuyến đa thiết bị (tùy chọn):** Ứng dụng hiện hoạt động đầy đủ ở chế độ cục bộ mà không cần cấu hình máy chủ. Khi nhà trường có nhu cầu đồng bộ điểm trực tuyến theo thời gian thực giữa nhiều thiết bị giáo viên – học sinh – phụ huynh, có thể tích hợp thêm lớp API đồng bộ dữ liệu (Supabase/Firebase/Backend trường) mà không làm thay đổi giao diện hiện có.

---

*Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện*
