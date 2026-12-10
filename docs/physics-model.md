# Mô hình Vật lý & Toán học của OhmBench (MNA)

Tài liệu này tóm tắt ngắn gọn cách `src/core/circuitSolver.ts` tính toán điện áp và dòng điện cho một mạch điện DC bất kỳ.

## 1. Gom nút điện bằng Union-Find (`src/core/unionFind.ts`)
Trong mạch lý tưởng, dây dẫn (`wire`) có điện trở bằng $0\ \Omega$, nên hai đầu dây luôn có cùng điện thế.
* Mỗi chân linh kiện là một đỉnh (terminal).
* Với mỗi dây dẫn, ta gọi `union(t0, t1)` để gộp chúng thành **1 Nút điện (Node)** duy nhất.
* Cực âm của nguồn đầu tiên được chọn làm điểm tham chiếu **GND** ($V_0 = 0\text{ V}$).

## 2. Modified Nodal Analysis — MNA (`src/core/circuitSolver.ts`)
MNA thiết lập một hệ phương trình tuyến tính $A \cdot x = b$ dựa trên **Định luật Kirchhoff về dòng điện (KCL)**: tại mỗi nút khác GND, tổng dòng điện rời khỏi nút bằng 0.

* **Điện trở $R$ nối giữa nút $i$ và nút $j$** (độ dẫn $G = 1/R$):
  * Cộng $+G$ vào $A[i][i]$ và $A[j][j]$
  * Trừ $-G$ vào $A[i][j]$ và $A[j][i]$
* **Nguồn áp DC $V_{bat}$ nối giữa cực dương $p$ và cực âm $n$:**
  * Thêm một ẩn mới là dòng nhánh $I_{bat}$ và phương trình ràng buộc:
    $$V_p - V_n = V_{bat}$$
* **Đèn LED (mô hình tuyến tính từng đoạn + lặp kiểm tra chiều):**
  * Khi phân cực thuận ($V_{anode} - V_{cathode} > V_f$), LED được mô phỏng như một nguồn áp rơi $V_f \approx 2.0\text{ V}$ nối tiếp với điện trở động nhỏ $R_{on} = 1\ \Omega$:
    $$V_{anode} - V_{cathode} - R_{on} \cdot I_{led} = V_f$$
  * Sau khi giải hệ bằng **Khử Gauss (`src/core/linearSolver.ts`)**, bộ giải kiểm tra lại: nếu $I_{led} \le 0$ thì LED chuyển sang trạng thái ngắt (phân cực ngược / chưa đủ áp mở) và giải lại cho đến khi hội tụ.

## 3. Phân loại trạng thái LED
* $I < 2\text{ mA}$ → `OFF` (không đủ dòng để phát sáng)
* $2\text{ mA} \le I < 30\text{ mA}$ → `LIT` (sáng bình thường)
* $I \ge 30\text{ mA}$ → `BURNED` (quá dòng — cháy LED, cần mắc thêm điện trở hạn dòng!)
