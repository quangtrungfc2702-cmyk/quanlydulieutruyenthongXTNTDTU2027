/* Máy chủ: dán vào Apps Script của một Google Sheet, chạy caiDat() một lần rồi triển khai Ứng dụng web. */
var KHOA = ['Công nghệ thông tin','Dược','Điện - Điện tử','Kế toán','Khoa học Thể thao','Khoa học Ứng dụng',
  'Khoa học Xã hội và Nhân văn','Kỹ thuật Công trình','Lao động và Công đoàn','Luật','Môi trường và Bảo hộ lao động',
  'Mỹ thuật Công nghiệp','Ngoại ngữ','Quản trị Kinh doanh','Tài chính - Ngân hàng','Toán - Thống kê']
  .map(function (t) { return 'Khoa ' + t; })
  .concat(['Đoàn Phân hiệu Trường Đại học Tôn Đức Thắng', 'Đội Công Tác Xã Hội Trường Đại học Tôn Đức Thắng', 'Đội Văn phòng Đoàn Hội Trường Đại học Tôn Đức Thắng', 'Đội Phong trào Đoàn Hội Trường Đại học Tôn Đức Thắng', 'Đội Thanh niên xung kích Trường Đại học Tôn Đức Thắng'])
  .map(function (t, i) { return { id: 'k' + (i + 1), ten: t }; });
var BANG = { HoatDong: ['id','khoa','ten','batDau','ketThuc','diaBan','noiDung'],
  DuLieu: ['id','hdId','khoa','nguoi','linkBai','linkAnh','luc'],
  CaoDiem: ['id','ten','ngay','diaBan','noiDung','anh','gio','noiBat','bieuTuong'],
  GopY: ['id','nhan','caiTien','ten','luc'] };

/* Trước khi chạy: Cài đặt dự án > Thuộc tính tập lệnh > thêm MATKHAU_ADMIN. */
function caiDat() {
  var p = PropertiesService.getScriptProperties(), mk = p.getProperty('MATKHAU_ADMIN');
  if (!mk) throw new Error('Chưa thêm thuộc tính MATKHAU_ADMIN.');
  datMk_('admin', mk);
  p.deleteProperty('MATKHAU_ADMIN'); // không lưu mật khẩu dạng đọc được
}
function doGet() { return ContentService.createTextOutput('Máy chủ đang chạy.'); }
function doPost(e) {
  var khoa = LockService.getScriptLock(), kq;
  try {
    var p = JSON.parse(e.postData.contents);
    // chỉ xếp hàng khi có ghi dữ liệu, việc đọc chạy song song
    if (['dsKhoa', 'caoDiem', 'xepHang', 'xem', 'tongQuan'].indexOf(p.viec) < 0) khoa.waitLock(20000);
    kq = xuLy_(p); kq.ok = true;
  } catch (err) { kq = { ok: false, loi: String(err.message || err), hetHan: !!err.hetHan }; }
  finally { khoa.releaseLock(); }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}

function xuLy_(p) {
  var props = PropertiesService.getScriptProperties();
  if (p.viec === 'dsKhoa') return { khoa: KHOA };
  if (p.viec === 'caoDiem') return { ds: doc_('CaoDiem').sort(function (a, b) { return a.ngay.localeCompare(b.ngay); }),
    donVi: doc_('HoatDong').map(function (h) {
      return { id: h.id, ten: h.ten, ngay: h.batDau.slice(0, 10), gio: h.batDau.slice(11), diaBan: h.diaBan, noiDung: h.noiDung,
        anh: '', bieuTuong: '🌼', donVi: timKhoa_(h.khoa).ten };
    }) };
  if (p.viec === 'xepHang') return JSON.parse(props.getProperty('xepHang') || '{"so":{},"capNhat":""}');
  if (p.viec === 'guiThu') {
    var c = CacheService.getScriptCache(), n = Number(c.get('thu') || 0);
    if (n >= 40) loi_('Hòm thư đang bận. Vui lòng thử lại sau ít phút.');
    var nhan = String(p.nhan || '').trim().slice(0, 2000), caiTien = String(p.caiTien || '').trim().slice(0, 2000);
    if (!nhan && !caiTien) loi_('Hãy viết ít nhất một nội dung.');
    c.put('thu', String(n + 1), 600);
    them_('GopY', { id: Utilities.getUuid(), nhan: nhan, caiTien: caiTien, ten: String(p.ten || '').trim().slice(0, 100), luc: luc_() });
    return {};
  }
  if (p.viec === 'dangNhap') {
    var ai = p.ai === 'admin' ? 'admin' : timKhoa_(p.ai).id;
    var cache = CacheService.getScriptCache(), sai = Number(cache.get('sai_' + ai) || 0);
    if (sai >= 10) loi_('Nhập sai quá nhiều lần. Hãy thử lại sau 5 phút.');
    var luu = props.getProperty('mk_' + ai);
    if (!luu) loi_('Chưa có mật khẩu. Hãy liên hệ admin.');
    if (bam_(p.matKhau, luu.split(':')[0]) !== luu.split(':')[1]) {
      cache.put('sai_' + ai, String(sai + 1), 300); loi_('Mật khẩu không đúng.');
    }
    var than = ai + '|' + (Date.now() + 864e5) + '|' + luu.slice(-12);
    return { token: than + '|' + ky_(than) };
  }
  var vai = xacThuc_(p.token), admin = vai === 'admin';
  if (p.viec === 'xem') {
    var id = admin ? timKhoa_(p.khoa).id : vai, dl = doc_('DuLieu').filter(function (d) { return d.khoa === id; });
    var hd = doc_('HoatDong').filter(function (h) { return h.khoa === id; })
      .sort(function (a, b) { return a.batDau.localeCompare(b.batDau); });
    hd.forEach(function (h) {
      var gui = dl.filter(function (d) { return d.hdId === h.id; });
      h.soGui = gui.length;
      // tính theo lần gửi đầu tiên: trong 72 giờ sau khi kết thúc là đúng hạn
      var dau = gui.map(function (d) { return d.luc; }).sort()[0];
      h.trangThai = !dau ? '' : Date.parse(dau + ':00Z') - Date.parse(h.ketThuc + ':00Z') <= 72 * 36e5 ? 'xanh' : 'do';
    });
    return { khoa: timKhoa_(id), hoatDong: hd, duLieu: admin ? dl : [] };
  }
  if (p.viec === 'gui') {
    if (admin) loi_('Hãy đăng nhập bằng mật khẩu Khoa để gửi dữ liệu.');
    var h = timHd_(p.hdId);
    if (h.khoa !== vai) loi_('Hoạt động không thuộc Khoa này.');
    them_('DuLieu', { id: Utilities.getUuid(), hdId: h.id, khoa: vai, nguoi: chu_(p.nguoi, 100, 'Người nhập dữ liệu'),
      linkBai: link_(p.linkBai, false), linkAnh: link_(p.linkAnh, true),
      luc: luc_() });
    return {};
  }
  if (p.viec === 'luuHd') return luuHd_(p.hd || {}, vai);
  if (!admin) loi_('Chỉ admin được làm việc này.');
  if (/CaoDiem$|AnhCd$/.test(p.viec)) return caoDiem_(p);
  if (p.viec === 'homThu') return { ds: doc_('GopY').reverse() };
  if (p.viec === 'luuXepHang') {
    var so = {};
    KHOA.slice(0, 17).forEach(function (k) { so[k.id] = Math.max(0, Math.floor(Number(p.so && p.so[k.id]) || 0)); });
    props.setProperty('xepHang', JSON.stringify({ so: so, capNhat: String(p.capNhat || '').slice(0, 16) }));
    return {};
  }
  if (p.viec === 'tongQuan') {
    var all = doc_('HoatDong'), du = doc_('DuLieu');
    return { khoa: KHOA.map(function (k) {
      var cua = function (x) { return x.khoa === k.id; };
      return { id: k.id, ten: k.ten, coMk: !!props.getProperty('mk_' + k.id),
        soHd: all.filter(cua).length, soGui: du.filter(cua).length };
    }) };
  }
  if (p.viec === 'datMk') { datMk_(p.ai === 'admin' ? 'admin' : timKhoa_(p.ai).id, p.matKhau); return {}; }
  if (p.viec === 'xoaHd') {
    var cu = timHd_(p.id);
    doc_('DuLieu').reverse().forEach(function (d) { if (d.hdId === cu.id) sheet_('DuLieu').deleteRow(d._dong); });
    sheet_('HoatDong').deleteRow(cu._dong);
    return {};
  }
  loi_('Yêu cầu không hợp lệ.');
}

function luuHd_(x, vai) {
  if (x.id && vai !== 'admin') loi_('Chỉ admin được sửa hoạt động.');
  var admin = vai === 'admin', gio = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
  if (!gio.test(x.batDau) || !gio.test(x.ketThuc) || x.ketThuc < x.batDau) loi_('Thời gian kết thúc phải sau thời gian bắt đầu.');
  var moi = { id: x.id || Utilities.getUuid(), khoa: x.id ? timHd_(x.id).khoa : timKhoa_(admin ? x.khoa : vai).id,
    ten: chu_(x.ten, 200, 'Tên hoạt động'), batDau: x.batDau, ketThuc: x.ketThuc,
    diaBan: chu_(x.diaBan, 300, 'Địa bàn'), noiDung: String(x.noiDung || '').slice(0, 3000) };
  if (x.id) sheet_('HoatDong').getRange(timHd_(x.id)._dong, 1, 1, BANG.HoatDong.length).setValues([hang_('HoatDong', moi)]);
  else them_('HoatDong', moi);
  return {};
}

/* Chạy một lần để cấp quyền lưu ảnh vào Google Drive. */
function capQuyenDrive() { thuMuc_(); }
function thuMuc_() {
  var ten = 'Anh hoat dong cao diem', it = DriveApp.getFoldersByName(ten);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ten);
}
function ghiCd_(c) { sheet_('CaoDiem').getRange(c._dong, 1, 1, BANG.CaoDiem.length).setValues([hang_('CaoDiem', c)]); }
function caoDiem_(p) {
  var x = p.cd || {}, id = x.id || p.id;
  var cu = id ? doc_('CaoDiem').filter(function (c) { return c.id === id; })[0] || loi_('Không tìm thấy hoạt động.') : null;
  if (p.viec === 'luuCaoDiem') {
    if (!/^\d{4}-\d\d-\d\d$/.test(x.ngay)) loi_('Hãy chọn ngày.');
    var moi = { id: id || Utilities.getUuid(), ten: chu_(x.ten, 200, 'Tên hoạt động'), ngay: x.ngay,
      diaBan: chu_(x.diaBan, 300, 'Địa bàn'), noiDung: String(x.noiDung || '').slice(0, 3000), anh: cu ? cu.anh : '', gio: /^\d\d:\d\d$/.test(x.gio) ? x.gio : '',
      noiBat: x.noiBat === '1' ? '1' : '0', bieuTuong: String(x.bieuTuong || '').slice(0, 4) };
    if (cu) { moi._dong = cu._dong; ghiCd_(moi); } else them_('CaoDiem', moi);
    return { id: moi.id };
  } else if (p.viec === 'themAnhCd') {
    if (cu.anh.split(' ').length >= 12) loi_('Mỗi hoạt động tối đa 12 ảnh.');
    if (!/^[A-Za-z0-9+\/=]+$/.test(p.du) || p.du.length > 3e6) loi_('Ảnh không hợp lệ hoặc quá lớn.');
    var f = thuMuc_().createFile(Utilities.newBlob(Utilities.base64Decode(p.du), 'image/jpeg', id + '.jpg'));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    cu.anh = (cu.anh + ' ' + f.getId()).trim(); ghiCd_(cu);
  } else if (p.viec === 'xoaAnhCd') {
    if (cu.anh.split(' ').indexOf(p.anh) < 0) loi_('Không tìm thấy ảnh.');
    DriveApp.getFileById(p.anh).setTrashed(true);
    cu.anh = cu.anh.split(' ').filter(function (a) { return a !== p.anh; }).join(' '); ghiCd_(cu);
  } else if (p.viec === 'xoaCaoDiem') {
    cu.anh.split(' ').filter(String).forEach(function (a) { DriveApp.getFileById(a).setTrashed(true); });
    sheet_('CaoDiem').deleteRow(cu._dong);
  } else loi_('Yêu cầu không hợp lệ.');
  return {};
}

function luc_() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm"); }
function loi_(m, hetHan) { var e = new Error(m); e.hetHan = hetHan; throw e; }
function timKhoa_(id) { return KHOA.filter(function (k) { return k.id === id; })[0] || loi_('Không tìm thấy Khoa.'); }
function timHd_(id) { return doc_('HoatDong').filter(function (h) { return h.id === id; })[0] || loi_('Không tìm thấy hoạt động.'); }
function chu_(v, n, ten) { v = String(v || '').trim().slice(0, n); if (!v) loi_('Hãy nhập: ' + ten + '.'); return v; }
function link_(v, batBuoc) {
  v = String(v || '').trim();
  if (!v && !batBuoc) return '';
  if (!/^https?:\/\/[^\s"<>]+$/i.test(v) || v.length > 1000) loi_('Link phải bắt đầu bằng http:// hoặc https://');
  return v;
}
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function bam_(mk, muoi) { return hex_(Utilities.computeHmacSha256Signature(muoi + String(mk), biMat_())); }
function ky_(s) { return hex_(Utilities.computeHmacSha256Signature(s, biMat_())); }
function biMat_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('biMat');
  if (!k) p.setProperty('biMat', k = Utilities.getUuid() + Utilities.getUuid());
  return k;
}
function datMk_(ai, mk) {
  if (String(mk || '').length < 6) loi_('Mật khẩu cần ít nhất 6 ký tự.');
  var muoi = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('mk_' + ai, muoi + ':' + bam_(mk, muoi));
}
function xacThuc_(token) {
  var x = String(token || '').split('|'), luu = x.length === 4 && PropertiesService.getScriptProperties().getProperty('mk_' + x[0]);
  if (!luu || ky_(x.slice(0, 3).join('|')) !== x[3] || Number(x[1]) < Date.now() || luu.slice(-12) !== x[2])
    loi_('Phiên đăng nhập đã hết hạn.', true);
  return x[0];
}
function sheet_(ten) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(ten);
  if (!s) { s = ss.insertSheet(ten); s.appendRow(BANG[ten]); }
  return s;
}
function doc_(ten) {
  return sheet_(ten).getDataRange().getValues().slice(1).map(function (h, i) {
    var o = { _dong: i + 2 };
    BANG[ten].forEach(function (c, j) { o[c] = h[j] === undefined ? '' : String(h[j]); });
    return o;
  });
}
/* Dấu ' ở đầu để Sheet luôn lưu dạng chữ, không hiểu thành công thức hay ngày tháng. */
function hang_(ten, o) { return BANG[ten].map(function (c) { return o[c] ? "'" + o[c] : ''; }); }
function them_(ten, o) { sheet_(ten).appendRow(hang_(ten, o)); }
