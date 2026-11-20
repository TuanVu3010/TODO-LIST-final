const danhSachViec = []; //Tạo một mảng rỗng để chứa toàn bộ danh sách công việc trong bộ nhớ. Mỗi phần tử là 1 object: { id, tenViec, hoanThanh }.
let idTiepTheo = 1;     // id của task kế tiếp (dùng let vì sẽ tăng dần)
let dangLoc = false;    // Biến đánh dấu chế độ xem: false là đang hiện tất cả, true là đang lọc chỉ hiện việc chưa xong.


// ============================================================
// LOCALSTORAGE: LƯU VÀ KHÔI PHỤC DỮ LIỆU (v0.3)
// ============================================================
// LocalStorage = "ngăn tủ" nhỏ của trình duyệt, lưu được chữ (string)
// và vẫn còn sau khi tắt tab hay f5.
// - localStorage.setItem("khóa", "chuỗi")  -> cất vào tủ
// - localStorage.getItem("khóa")           -> lấy ra (không có thì trả về null)
// Vì chỉ lưu được chuỗi nên phải đổi mảng <-> chuỗi bằng JSON:
// - JSON.stringify(mảng)  : mảng -> chuỗi
// - JSON.parse(chuỗi)     : chuỗi -> mảng
// try/catch: nếu trình duyệt chặn LocalStorage thì app vẫn chạy bình thường.
const KHOA_LUU_TRU = "todo-list-v0.3";

// Lưu toàn bộ danh sách vào LocalStorage (gọi sau mỗi lần dữ liệu thay đổi)
// Hàm lưu dữ liệu: LocalStorage chỉ lưu được chữ nên dùng JSON.stringify() biến mảng thành chuỗi chữ rồi cất vào tủ. Bọc trong try/catch để nếu trình duyệt chặn lưu trữ thì web vẫn chạy không bị lỗi.
function luuDuLieu() {
  try {
    localStorage.setItem(KHOA_LUU_TRU, JSON.stringify(danhSachViec));
  } catch (loi) {
    console.log("Không lưu được dữ liệu:", loi);
  }
}

// Đọc dữ liệu đã lưu và đưa lại vào mảng (gọi 1 lần khi mở web)
// Hàm khôi phục dữ liệu khi mở trang: mở tủ lấy chuỗi cũ ra. Nếu lần đầu mở web (chuoi === null) thì dừng hàm luôn.
function khoiPhucDuLieu() {
  try {
    const chuoi = localStorage.getItem(KHOA_LUU_TRU);
    if (chuoi === null) return;            // lần đầu mở web, chưa có gì để khôi phục

    // Biến chuỗi chữ ngược lại thành mảng bằng JSON.parse(). Kiểm tra nếu không phải dạng mảng (dữ liệu bị hỏng) thì bỏ qua.
    const daLuu = JSON.parse(chuoi);
    if (!Array.isArray(daLuu)) return;     // dữ liệu hỏng thì bỏ qua

    //Duyệt từng việc cũ: kiểm tra đúng kiểu dữ liệu (id là số, tên là chữ) rồi mới nạp lại vào mảng chính. Đồng thời cập nhật idTiepTheo luôn lớn hơn ID lớn nhất đã có để việc mới tạo không bao giờ bị trùng ID.
    for (const viec of daLuu) {
      // Chỉ nhận object đủ trường, tránh dữ liệu lỗi làm hỏng app
      if (typeof viec.id === "number" && typeof viec.tenViec === "string") {
        danhSachViec.push({
          id: viec.id,
          tenViec: viec.tenViec,
          hoanThanh: viec.hoanThanh === true,
        });
        // Giữ id kế tiếp luôn lớn hơn id lớn nhất đã có -> không bị trùng
        if (viec.id >= idTiepTheo) idTiepTheo = viec.id + 1;
      }
    }
  } catch (loi) {
    console.log("Không đọc được dữ liệu đã lưu:", loi);
  }
}

khoiPhucDuLieu();   // Gọi chạy hàm khôi phục ngay lập tức khi trang web vừa tải xong file JS.


// ============================================================
// PHẦN 1: LẤY CÁC PHẦN TỬ HTML (DOM)
// ============================================================
// DOM = cây các thẻ HTML mà trình duyệt tạo ra. JavaScript muốn
// đọc/sửa thẻ nào thì phải "lấy" thẻ đó ra trước.
// document.getElementById("abc") = tìm thẻ có id="abc" trong index.html.
const formNhap = document.getElementById("form-nhap");     // thẻ <form>
const oNhap = document.getElementById("o-nhap");           // ô gõ tên việc
const nutThem = document.getElementById("nut-them");       // nút "Thêm"
const thongBao = document.getElementById("thong-bao");     // chỗ hiện lỗi
const ulDanhSach = document.getElementById("danh-sach");   // thẻ <ul> chứa danh sách
const divDem = document.getElementById("dem");             // dòng đếm số việc
const locTatCa = document.getElementById("loc-tatca");     // nút lọc "Tất cả"
const locChuaXong = document.getElementById("loc-chuaxong"); // nút lọc "Chưa xong"


// ============================================================
// PHẦN 2: ĐỌC GIÁ TRỊ TỪ Ô INPUT
// ============================================================
// oNhap.value = chữ người dùng đang gõ trong ô input.
// .trim() = cắt bỏ khoảng trắng thừa ở đầu và cuối.
// Ví dụ: "  Học CSS  " -> "Học CSS"
function docGiaTriInput() {
  return oNhap.value.trim();
}


// ============================================================
// PHẦN 3: LOGIC THÊM TASK VÀO MẢNG
// ============================================================
// Hàm chỉ lo việc xử lý DỮ LIỆU (thêm vào mảng), không đụng tới giao diện.
// Trả về object việc mới nếu thành công, trả về null nếu tên rỗng.
function themViec(tenViec) {
  // Bước 1: kiểm tra tên rỗng -> không cho thêm
  if (tenViec === "") {
    return null;
  }

  // Bước 2: tạo object cho task mới
  const viecMoi = {
    id: idTiepTheo,     // mỗi task 1 id riêng, không trùng nhau
    tenViec: tenViec,   // tên do người dùng nhập
    hoanThanh: false,   // task mới luôn ở trạng thái chưa xong
  };

  // Bước 3: thêm vào cuối mảng
  // (const vẫn push được: const chỉ cấm gán lại biến, không cấm sửa nội dung mảng)
  danhSachViec.push(viecMoi);

  // Bước 4: tăng id để task sau không bị trùng
  idTiepTheo++;

  // Bước 5: lưu vào LocalStorage
  luuDuLieu();

  return viecMoi;
}


// ============================================================
// PHẦN 4: HIỂN THỊ DANH SÁCH LÊN WEB
// ============================================================
// Cách làm: mỗi lần dữ liệu thay đổi, xóa sạch <ul> rồi vẽ lại
// từ đầu theo nội dung mảng danhSachViec.
function veLaiDanhSach() {
  // Chọn danh sách để hiển thị: tất cả, hoặc chỉ việc chưa xong
  const hienThi = dangLoc ? locViecChuaHoanThanh() : danhSachViec;

  // Xóa toàn bộ nội dung cũ trong <ul>
  ulDanhSach.innerHTML = "";

  // Mảng rỗng -> hiện dòng thông báo "chưa có việc"
  //Nếu danh sách cần hiển thị bị rỗng (0 việc), tạo một thẻ <li> có class 'trong' ghi chữ 'Chưa có việc nào.' rồi gắn vào thẻ <ul>.
  if (hienThi.length === 0) {
    const liTrong = document.createElement("li"); // tạo thẻ <li> mới trong bộ nhớ
    liTrong.className = "trong";                  // gắn class CSS
    liTrong.textContent = "Chưa có việc nào.";    // đặt chữ bên trong
    ulDanhSach.appendChild(liTrong);              // gắn <li> vào <ul> -> hiện lên web
  }

  // Duyệt qua từng công việc: tạo thẻ <li> mới, gán class 'viec'. Nếu việc đó đã hoàn thành (hoanThanh === true) thì nối thêm class ' xong' để CSS gạch ngang chữ.
  for (const viec of hienThi) {
    const li = document.createElement("li");
    // Task đã xong thì thêm class "xong" để CSS gạch ngang chữ
    li.className = "viec" + (viec.hoanThanh ? " xong" : "");

    // Tạo ô vuông đánh dấu (checkbox), đồng bộ trạng thái tích/bỏ tích theo biến viec.hoanThanh.
    const oTich = document.createElement("input");
    oTich.type = "checkbox";
    oTich.checked = viec.hoanThanh;
    oTich.setAttribute("aria-label", "Hoàn thành: " + viec.tenViec);
    // Gắn sự kiện 'change': khi người dùng tích vào ô vuông, gọi hàm đảo trạng thái hoàn thành của việc đó rồi vẽ lại danh sách, sau đó nhét ô tích vào thẻ <li>.
    oTich.addEventListener("change", () => {
      hoanThanhViec(viec.id);
      veLaiDanhSach();
    });
    li.appendChild(oTich);

    // Tạo thẻ <span> chứa tên việc. Dùng .textContent (chỉ nhận chữ thuần) thay vì .innerHTML để chống kẻ xấu nhập mã HTML/JS độc hại (bảo mật XSS).
    const ten = document.createElement("span");
    ten.className = "ten";
    // textContent chỉ đặt CHỮ thuần, an toàn hơn innerHTML
    // (innerHTML hiểu cả thẻ HTML nên có thể bị chèn mã độc)
    ten.textContent = viec.tenViec;
    li.appendChild(ten);

    // Tạo nút bấm có chữ 'Xóa' và gán class 'xoa' để tô màu đỏ.
    const nutXoa = document.createElement("button");
    nutXoa.type = "button";
    nutXoa.className = "xoa";
    nutXoa.textContent = "Xóa";
    //Gắn sự kiện 'click': khi bấm nút Xóa, gọi hàm xóa việc theo ID rồi vẽ lại toàn bộ danh sách.
    nutXoa.addEventListener("click", () => {
      xoaViec(viec.id);
      veLaiDanhSach();
    });
    li.appendChild(nutXoa);

    // Gắn thẻ <li> đã hoàn chỉnh (đủ ô tích, tên việc, nút xóa) vào danh sách <ul> trên trang web.
    ulDanhSach.appendChild(li);
  }

  // Đếm số việc chưa xong và cập nhật dòng chữ thống kê ở cuối khung ứng dụng.
  const chuaXong = locViecChuaHoanThanh().length;
  divDem.textContent =
    "Còn " + chuaXong + " việc chưa hoàn thành / tổng " + danhSachViec.length + " việc";
  locTatCa.classList.toggle("dang-chon", !dangLoc);
  locChuaXong.classList.toggle("dang-chon", dangLoc);
}


// ============================================================
// PHẦN 5: BẮT SỰ KIỆN CLICK VÀ SUBMIT/ENTER
// ============================================================
// Luồng chạy: bấm nút -> đọc input -> thêm vào mảng -> hiển thị lên web

// Hàm điều phối chung khi thêm việc: lấy chữ từ ô input -> đưa vào hàm themViec() xử lý.
function xuLyThem() {
  const ten = docGiaTriInput();   // (Phần 2) đọc input
  const ketQua = themViec(ten);   // (Phần 3) thêm vào mảng

  // Nếu thêm thất bại (null) thì hiện dòng báo lỗi. Nếu thành công thì xóa câu báo lỗi cũ, làm trắng ô nhập và vẽ lại danh sách. Cuối cùng luôn gọi oNhap.focus() để giữ con trỏ chuột nhấp nháy trong ô nhập cho người dùng gõ tiếp.
  if (ketQua === null) {
    // Tên rỗng: báo lỗi, không vẽ lại
    thongBao.textContent = "Tên việc không được để trống!";
  } else {
    thongBao.textContent = "";    // xóa thông báo lỗi cũ
    oNhap.value = "";             // xóa chữ trong ô input
    veLaiDanhSach();              // (Phần 4) hiển thị lên web
  }
  oNhap.focus();                  // đưa con trỏ về ô input để gõ tiếp
}

// 5a. Sự kiện CLICK vào nút "Thêm"
// Bắt sự kiện khi người dùng dùng chuột bấm vào nút 'Thêm' thì gọi hàm xuLyThem()
nutThem.addEventListener("click", xuLyThem);

// Bắt sự kiện khi người dùng nhấn phím Enter trong ô nhập. Dòng event.preventDefault() cực kỳ quan trọng: nó ngăn trình duyệt tải lại (reload) cả trang web theo mặc định của thẻ <form>.
formNhap.addEventListener("submit", (event) => {
  event.preventDefault();
  xuLyThem();
});


// Tìm đúng công việc theo ID bằng .find(), đảo ngược trạng thái true <-> false (dấu !), rồi lưu lại vào LocalStorage.
function hoanThanhViec(id) {
  const viec = danhSachViec.find((v) => v.id === id);
  if (!viec) return false;
  viec.hoanThanh = !viec.hoanThanh; // đảo trạng thái: chưa xong <-> đã xong
  luuDuLieu();
  return true;
}

//Tìm vị trí (index) của công việc trong mảng bằng .findIndex(). Nếu tìm thấy thì dùng .splice(viTri, 1) để cắt bỏ 1 phần tử ngay tại vị trí đó, rồi lưu LocalStorage.
function xoaViec(id) {
  const viTri = danhSachViec.findIndex((v) => v.id === id);
  if (viTri === -1) return false;
  danhSachViec.splice(viTri, 1);
  luuDuLieu();
  return true;
}

//Dùng .filter() để lọc và trả về một danh sách mới chỉ gồm những việc có hoanThanh là false (chưa làm xong).
function locViecChuaHoanThanh() {
  return danhSachViec.filter((v) => !v.hoanThanh);
}

// Gắn sự kiện click cho 2 nút lọc: đổi giá trị cờ dangLoc tương ứng rồi vẽ lại giao diện.
locTatCa.addEventListener("click", () => { dangLoc = false; veLaiDanhSach(); });
locChuaXong.addEventListener("click", () => { dangLoc = true; veLaiDanhSach(); });

// chạy hàm vẽ danh sách lần đầu tiên ngay khi mở trang web (hiển thị dữ liệu đã khôi phục hoặc báo chưa có việc).
veLaiDanhSach();
