const $ = (s, g = document) => g.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ngay = (s) => `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const phien = {
  get: (k) => sessionStorage.getItem('xtn.' + k),
  set: (k, v) => (v ? sessionStorage.setItem('xtn.' + k, v) : sessionStorage.removeItem('xtn.' + k)),
};
let dsKhoa = [];
let ngu = 'vi';
try { ngu = localStorage.getItem('xtn.ngu') || 'vi'; } catch {}
const t = (s) => (ngu === 'en' && EN[s]) || s;
const tk = (s) => (ngu === 'en' && s.startsWith('Khoa ') && EN[s.slice(5)] ? 'Faculty of ' + EN[s.slice(5)] : (ngu === 'en' && EN[s]) || s);

const DOC = ['dsKhoa', 'xepHang', 'homThu', 'caoDiem', 'xem', 'tongQuan'];
const NHO = ['dsKhoa', 'caoDiem']; // dữ liệu công khai, giữ tạm 5 phút
async function goi(viec, them = {}, vai) {
  const trangLuc = location.hash, khoaNho = 'xtn.nho.' + viec;
  if (NHO.includes(viec)) {
    const cu = JSON.parse(sessionStorage.getItem(khoaNho) || 'null');
    if (cu && Date.now() - cu.luc < 3e5) return cu.kq;
  }
  const body = JSON.stringify({ viec, token: vai && phien.get(vai), ...them });
  if (!API_URL) throw new Error('Trang web đang được cài đặt. Vui lòng quay lại sau.');
  const kq = await fetch(API_URL, { method: 'POST', body }).then((r) => r.json()).catch(() => ({ loi: 'Không kết nối được máy chủ. Hãy thử lại.' }));
  // người dùng đã sang trang khác: bỏ kết quả cũ, không vẽ đè lên trang mới
  if (DOC.includes(viec) && trangLuc !== location.hash) return new Promise(() => {});
  if (kq.ok) {
    if (NHO.includes(viec)) sessionStorage.setItem(khoaNho, JSON.stringify({ luc: Date.now(), kq }));
    else if (!DOC.includes(viec) && viec !== 'dangNhap') NHO.forEach((v) => sessionStorage.removeItem('xtn.nho.' + v));
    return kq;
  }
  if (kq.hetHan) { phien.set(vai); setTimeout(ve); }
  throw new Error(t(kq.loi));
}

function hop(html) {
  const d = document.createElement('dialog');
  d.innerHTML = `<button class="dong" aria-label="Đóng">✕</button>${html}`;
  document.body.append(d);
  d.onclose = () => d.remove();
  $('.dong', d).onclick = () => d.close();
  d.showModal();
  return d;
}
/** Gửi form: khoá nút khi đang chờ, hiện lỗi ngay trong form. */
function khiGui(f, viec) {
  f.onsubmit = async (e) => {
    e.preventDefault();
    const nut = $('button.chinh', f), loi = $('.loi', f);
    nut.disabled = true; loi.textContent = '';
    try { await viec(Object.fromEntries(new FormData(f))); } catch (x) { loi.textContent = x.message; }
    nut.disabled = false;
  };
}
const o = (ten, nhan, them = '', gt = '') => `<label>${nhan}<input name="${ten}" value="${esc(gt)}" ${them}></label>`;
const cuoiForm = (chu) => `<p class="loi" role="alert"></p><button class="chinh">${chu}</button>`;

function dangNhap(ai, ten, sau) {
  const d = hop(`<form><h2>${esc(ten)}</h2>${o('matKhau', t('Mật khẩu'), 'type="password" required autofocus')}${cuoiForm(t('Vào trang'))}</form>`);
  khiGui($('form', d), async (x) => {
    const r = await goi('dangNhap', { ai, ...x });
    phien.set(ai === 'admin' ? 'admin' : 'khoa', r.token);
    if (ai !== 'admin') phien.set('id', ai);
    d.close(); sau();
  });
}

const oHd = (h, i) => `<button class="o tt-${h.trangThai || 'cho'}" data-id="${h.id}">
  <b>${esc(h.ten)}</b><span>${t('Bắt đầu')}: ${ngay(h.batDau)}</span><span>${esc(h.diaBan)}</span>
  <em>${h.soGui ? `✓ ${t(h.trangThai === 'do' ? 'Nộp trễ hạn' : 'Nộp đúng hạn')} (${h.soGui})` : t('Chưa có dữ liệu')}</em></button>`;
const thongTin = (h) => `<h2>${esc(h.ten)}</h2><dl>
  <dt>${t('Bắt đầu')}</dt><dd>${ngay(h.batDau)}</dd><dt>${t('Kết thúc')}</dt><dd>${ngay(h.ketThuc)}</dd>
  <dt>${t('Địa bàn')}</dt><dd>${esc(h.diaBan)}</dd></dl><p class="nd">${esc(h.noiDung)}</p>`;
const lk = (u, chu) => (/^https?:\/\//i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${chu}</a>` : '');

function veChon() {
  $('main').innerHTML = `<h2>${t('Bạn thuộc Khoa / đơn vị nào?')}</h2><div class="luoi">${dsKhoa.map((k, i) =>
    `<button class="o khoa m${i % 6}" data-id="${k.id}"><b>${esc(tk(k.ten))}</b></button>`).join('')}</div>`;
  $('.luoi').onclick = (e) => {
    const id = e.target.closest('.o')?.dataset.id;
    if (!id) return;
    const vao = () => { location.hash = '#/khoa/' + id; };
    if (phien.get('khoa') && phien.get('id') === id) vao();
    else dangNhap(id, dsKhoa.find((k) => k.id === id).ten, vao);
  };
}

async function veKhoa(id) {
  if (!phien.get('khoa') || phien.get('id') !== id) return void (location.hash = '');
  const r = await goi('xem', {}, 'khoa');
  $('main').innerHTML = `<a class="ve" href="#">${t('Chọn Khoa khác')}</a><h2>${esc(tk(r.khoa.ten))}</h2>
    <p><button class="chinh" id="them">${t('Tạo hoạt động')}</button></p>
    <div class="luoi">${r.hoatDong.map(oHd).join('') || `<p>${t('Khoa chưa có hoạt động nào. Hãy tạo hoạt động đầu tiên.')}</p>`}</div>`;
  $('#them').onclick = () => suaHd({ khoa: id }, 'khoa');
  $('.luoi').onclick = (e) => {
    const h = r.hoatDong.find((x) => x.id === e.target.closest('.o')?.dataset.id);
    if (!h) return;
    const d = hop(`${thongTin(h)}<form>${o('nguoi', t('Người nhập dữ liệu *'), 'required maxlength="100"')}
      ${o('linkBai', t('Link bài đăng truyền thông (nếu có)'), 'type="url"')}
      ${o('linkAnh', t('Link ảnh tổng hợp của hoạt động *'), 'type="url" required')}${cuoiForm(t('Gửi'))}</form>`);
    khiGui($('form', d), async (x) => {
      await goi('gui', { hdId: h.id, ...x }, 'khoa');
      d.close();
      const t = hop(`<div class="tich"><i>✓</i><h2>${t('Dữ liệu đã được ghi nhận')}</h2></div>`);
      t.onclose = () => { t.remove(); ve(); };
    });
  };
}

async function veAdmin(id) {
  if (!phien.get('admin')) {
    $('main').innerHTML = `<a class="ve" href="#">${t('Về trang chọn Khoa')}</a><h2>${t('Khu vực quản trị')}</h2><button class="chinh">${t('Đăng nhập admin')}</button>`;
    $('main .chinh').onclick = () => dangNhap('admin', 'Tài khoản admin', ve);
    return;
  }
  if (id === 'cao-diem') return veAdminCd();
  if (id === 'hom-thu') return veHomThu();
  if (!id) {
    const r = await goi('tongQuan', {}, 'admin');
    $('main').innerHTML = `<h2>${t('Quản lý dữ liệu truyền thông')}</h2><p><a class="nut" href="#/admin/cao-diem">${t('Đăng hoạt động cao điểm')}</a> <a class="nut" href="#/don-vi">${t('Cập nhật bảng xếp hạng')}</a> <a class="nut" href="#/admin/hom-thu">${t('Hòm thư góp ý')}</a></p>
      <p><button class="phu" id="doi">${t('Đổi mật khẩu admin')}</button> <button class="phu" id="ra">${t('Đăng xuất')}</button></p>
      <div class="luoi">${r.khoa.map((k, i) => `<a class="o m${i % 6}" href="#/admin/${k.id}"><b>${esc(tk(k.ten))}</b>
        <span>${t('Hoạt động')}: ${k.soHd}, ${t('Lượt gửi')}: ${k.soGui}</span><em>${t(k.coMk ? 'Đã có mật khẩu' : 'Chưa tạo mật khẩu')}</em></a>`).join('')}</div>`;
    $('#doi').onclick = () => datMk('admin', 'Mật khẩu admin mới');
    $('#ra').onclick = () => { phien.set('admin'); location.hash = ''; };
    return;
  }
  const r = await goi('xem', { khoa: id }, 'admin');
  const soXong = r.hoatDong.filter((h) => h.soGui).length;
  $('main').innerHTML = `<a class="ve" href="#/admin">${t('Tất cả Khoa')}</a><h2>${esc(tk(r.khoa.ten))}</h2>
    <p>${t('Hoạt động')}: ${r.hoatDong.length}, ${t('Đã có dữ liệu')}: ${soXong}, ${t('Lượt gửi')}: ${r.duLieu.length}, ${t('Bài đăng')}: ${r.duLieu.filter((d) => d.linkBai).length}</p>
    <p><button class="chinh" id="them">${t('Tạo hoạt động')}</button> <button class="phu" id="mk">${t('Tạo / đổi mật khẩu Khoa')}</button></p>
    <div class="luoi">${r.hoatDong.map(oHd).join('')}</div>`;
  $('#mk').onclick = () => datMk(id, 'Mật khẩu cho ' + r.khoa.ten);
  $('#them').onclick = () => suaHd({ khoa: id });
  $('.luoi').onclick = (e) => {
    const h = r.hoatDong.find((x) => x.id === e.target.closest('.o')?.dataset.id);
    if (!h) return;
    const d = hop(`${thongTin(h)}<h3>${t('Dữ liệu đã gửi')}</h3>${r.duLieu.filter((x) => x.hdId === h.id).map((x) =>
      `<div class="dl"><b>${esc(x.nguoi)}</b> <small>${ngay(x.luc)}</small><br>${lk(x.linkAnh, 'Xem ảnh tổng hợp')} ${lk(x.linkBai, 'Xem bài đăng')}</div>`).join('') || `<p>${t('Chưa có ai gửi.')}</p>`}
      <p><button class="phu" id="sua">${t('Sửa hoạt động')}</button> <button class="phu do" id="xoa">${t('Xoá')}</button></p>`);
    $('#sua', d).onclick = () => { d.close(); suaHd(h); };
    $('#xoa', d).onclick = async () => {
      const n = $('#xoa', d);
      if (!n.dataset.chac) return void ((n.dataset.chac = 1), (n.textContent = 'Bấm lần nữa để xoá cả dữ liệu'));
      await goi('xoaHd', { id: h.id }, 'admin').catch((x) => alert(x.message));
      d.close(); ve();
    };
  };
}

function datMk(ai, ten) {
  const d = hop(`<form><h2>${esc(ten)}</h2>${o('matKhau', t('Ít nhất 6 ký tự'), 'required minlength="6" autocomplete="off"')}${cuoiForm(t('Lưu mật khẩu'))}</form>`);
  khiGui($('form', d), async (x) => {
    await goi('datMk', { ai, ...x }, 'admin');
    if (ai === 'admin') phien.set('admin');
    d.close(); ve();
  });
}
function suaHd(h, vai = 'admin') {
  const d = hop(`<form><h2>${h.id ? 'Sửa hoạt động' : 'Tạo hoạt động'}</h2>
    ${o('ten', t('Tên hoạt động'), 'required', h.ten || '')}
    ${o('batDau', t('Thời gian bắt đầu'), 'type="datetime-local" required', h.batDau || '')}
    ${o('ketThuc', t('Thời gian kết thúc'), 'type="datetime-local" required', h.ketThuc || '')}
    ${o('diaBan', t('Địa bàn thực hiện'), 'required', h.diaBan || '')}
    <label>${t('Nội dung')}<textarea name="noiDung" rows="4">${esc(h.noiDung)}</textarea></label>${vai === 'khoa' ? `<p>${t('Hãy kiểm tra kỹ: sau khi tạo, chỉ admin mới sửa hoặc xoá được.')}</p>` : ''}${cuoiForm(t('Lưu hoạt động'))}</form>`);
  khiGui($('form', d), async (x) => {
    await goi('luuHd', { hd: { id: h.id, khoa: h.khoa, ...x } }, vai);
    d.close(); ve();
  });
}

async function ve() {
  const [, trang, id] = location.hash.split('/');
  document.querySelectorAll('dialog:not(:has(.tich))').forEach((d) => d.remove());
  veThanh(trang);
  $('main').innerHTML = `<p style="text-align:center">${t('Đang tải…')}</p>`;
  try {
    if (trang === 'cao-diem') return await veCaoDiem();
    if (trang === 'don-vi') return await veDonVi();
    if (!dsKhoa.length) dsKhoa = (await goi('dsKhoa')).khoa;
    if (trang === 'admin') await veAdmin(id);
    else if (trang === 'khoa') await veKhoa(id);
    else veChon();
  } catch (e) { $('main').innerHTML = `<p class="loi">${esc(e.message)}</p><a class="ve" href="#">${t('Về trang đầu')}</a>`; }
}
const anhUrl = (id, w) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
/** Thu nhỏ ảnh trước khi gửi để tải nhanh. */
async function nenAnh(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82).split(',')[1];
}
const thoiGian = (c) => (c.gio ? c.gio + ' ' : '') + c.ngay.split('-').reverse().join('/');
const dsAnh = (c) => c.anh.split(' ').filter(Boolean);
const homNay = () => new Date().toLocaleDateString('sv', { timeZone: 'Asia/Ho_Chi_Minh' });

const BIEU_TUONG = ['📣', '🚀', '❤️', '🎁', '⭐', '👥', '🌼', '🧧'];
function moChiTiet(c) {
  hop(`<h2>${esc(c.ten)}</h2><p>${c.donVi ? `<b>${esc(tk(c.donVi))}</b><br>` : ''}${esc(c.diaBan)}<br>${thoiGian(c)}</p><p class="nd">${esc(c.noiDung)}</p>
    ${dsAnh(c).map((a) => `<img class="to" src="${anhUrl(a, 1600)}" alt="" loading="lazy">`).join('')}`);
}

/** Trang xem: lịch tháng và bảng thông tin nổi bật. */
async function veCaoDiem() {
  const kq = await goi('caoDiem');
  const noiBat = kq.ds.filter((c) => c.noiBat !== '0');
  const ds = [...kq.ds, ...(kq.donVi || [])].sort((a, b) => a.ngay.localeCompare(b.ngay));
  const nay = homNay(), chu = ngu === 'en' ? 'en-GB' : 'vi-VN';
  const gan = ds.find((c) => c.ngay >= nay) || ds[ds.length - 1];
  const dau = (gan ? gan.ngay : nay).slice(0, 7);
  const thang = [...new Set([...ds.map((c) => c.ngay.slice(0, 7)), dau])].sort();
  $('main').innerHTML = `<div class="dau"><img src="images/chu-hieu.png" alt="Xuân Tình Nguyện TDTU 2027">
      <p>${t('Mang xuân đến mọi nhà, tình nguyện khắp muôn nơi')} ♡</p></div>
    <div class="trang-lich">
      <section class="khung"><div class="tieu"><div><h2>📅 ${t('LỊCH CÁC NGÀY CAO ĐIỂM')}</h2>
        <small>${t('Đừng bỏ lỡ những cột mốc quan trọng của chiến dịch nhé!')}</small></div>
        <select id="thang" aria-label="${t('Tháng')}">${thang.map((m) => `<option value="${m}" ${m === dau ? 'selected' : ''}>${t('Tháng')} ${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}</select></div>
        <div id="lich" class="lich"></div></section>
      <aside class="khung"><h2>⭐ ${t('THÔNG TIN NỔI BẬT')}</h2>${noiBat.map((c) => `<button class="tin" data-id="${c.id}">
        <i>${esc(c.bieuTuong || '⭐')}</i><span><b>${esc(c.ten)}</b>🕒 ${thoiGian(c)}<br>📍 ${esc(c.diaBan)}</span><em>›</em></button>`).join('') || `<p>${t('Chưa có hoạt động.')}</p>`}</aside>
    </div>
    <p class="cuoi">${t('Cùng Xuân Tình Nguyện, viết tiếp hành trình thanh xuân xanh!')}</p>`;
  const veThang = (m) => {
    const [y, th] = m.split('-').map(Number);
    const lui = (new Date(Date.UTC(y, th - 1, 1)).getUTCDay() + 6) % 7; // tuần bắt đầu từ thứ Hai
    const so = Math.ceil((lui + new Date(Date.UTC(y, th, 0)).getUTCDate()) / 7) * 7;
    const thu = [...Array(7)].map((_, i) => new Date(Date.UTC(2027, 0, 4 + i)).toLocaleDateString(chu, { weekday: 'short', timeZone: 'UTC' }));
    $('#lich').innerHTML = thu.map((x) => `<strong>${x}</strong>`).join('') + [...Array(so)].map((_, i) => {
      const d = new Date(Date.UTC(y, th - 1, i + 1 - lui)), iso = d.toISOString().slice(0, 10);
      const co = ds.filter((c) => c.ngay === iso);
      return `<div class="ngay${iso.slice(0, 7) === m ? '' : ' mo'}${co.length ? ' co' : ''}${i % 7 === 6 ? ' cn' : ''}${iso === nay ? ' nay' : ''}">
        <span>${d.getUTCDate()}</span>${co.slice(0, 3).map((c) => `<button data-id="${c.id}"><i>${esc(c.bieuTuong || '⭐')}</i><b>${esc(c.ten)}</b></button>`).join('')}${co.length > 3 ? `<button data-ngay="${iso}">+${co.length - 3}</button>` : ''}</div>`;
    }).join('');
  };
  veThang(dau);
  $('#thang').onchange = (e) => veThang(e.target.value);
  $('.trang-lich').onclick = (e) => {
    const ngayXem = e.target.closest('[data-ngay]')?.dataset.ngay;
    if (ngayXem) {
      const d = hop(`<h2>${ngayXem.split('-').reverse().join('/')}</h2>${ds.filter((c) => c.ngay === ngayXem).map((c) => `<button class="tin" data-id="${c.id}"><span><b>${esc(c.ten)}</b>${esc(tk(c.donVi || ''))}</span></button>`).join('')}`);
      d.onclick = (ev) => { const c = ds.find((x) => x.id === ev.target.closest('[data-id]')?.dataset.id); if (c) moChiTiet(c); };
      return;
    }
    const c = ds.find((x) => x.id === e.target.closest('[data-id]')?.dataset.id);
    if (c) moChiTiet(c);
  };
}

/** Trang riêng của admin: đăng nội dung và ảnh, không cần sửa mã. */
async function veAdminCd() {
  const { ds } = await goi('caoDiem');
  $('main').innerHTML = `<div class="bang"><a class="ve" href="#/admin">${t('Quản trị')}</a><h2>${t('Đăng hoạt động cao điểm')}</h2>
    <button class="chinh" id="them">${t('Thêm hoạt động')}</button>
    ${ds.map((c) => `<div class="dl" data-id="${c.id}"><b>${esc(c.ten)}</b><br>${esc(c.diaBan)}, ${thoiGian(c)}
      <div class="bo">${dsAnh(c).map((a) => `<button class="anh" data-anh="${a}" title="${t('Xoá ảnh')}"><img src="${anhUrl(a, 200)}" alt=""><span>✕</span></button>`).join('')}</div>
      <button class="phu sua">${t('Sửa / thêm ảnh')}</button> <button class="phu do">${t('Xoá')}</button></div>`).join('')}</div>`;
  const sua = (c) => {
    const d = hop(`<form><h2>${t('Hoạt động cao điểm')}</h2>${o('ten', t('Tên hoạt động'), 'required', c.ten || '')}
      ${o('diaBan', t('Địa bàn thực hiện'), 'required', c.diaBan || '')}${o('ngay', t('Ngày diễn ra'), 'type="date" required', c.ngay || '')}
      ${o('gio', t('Giờ (không bắt buộc)'), 'type="time"', c.gio || '')}
      <label>${t('Nội dung')}<textarea name="noiDung" rows="4">${esc(c.noiDung)}</textarea></label>
      <label>${t('Biểu tượng')}<select name="bieuTuong">${BIEU_TUONG.map((b) => `<option ${b === c.bieuTuong ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
      <label class="chon"><input type="checkbox" name="noiBat" value="1" ${c.noiBat === '0' ? '' : 'checked'}> ${t('Đưa vào Thông tin nổi bật')}</label>
      <label>${t('Tải ảnh lên')}<input type="file" id="tep" accept="image/*" multiple></label>${cuoiForm(t('Lưu hoạt động'))}</form>`);
    let id = c.id, xong = 0; // nhớ lại để bấm Lưu lần nữa không tạo trùng
    khiGui($('form', d), async (x) => {
      ({ id } = await goi('luuCaoDiem', { cd: { ...x, id } }, 'admin'));
      const tep = $('#tep', d).files;
      for (; xong < tep.length; xong++) await goi('themAnhCd', { id, du: await nenAnh(tep[xong]) }, 'admin');
      d.close(); ve();
    });
    d.addEventListener('close', () => { if (id && !c.id) ve(); });
  };
  $('#them').onclick = () => sua({});
  $('.bang').onclick = async (e) => {
    const nut = e.target.closest('button'), id = nut?.closest('[data-id]')?.dataset.id;
    if (!id) return;
    if (nut.classList.contains('sua')) return sua(ds.find((c) => c.id === id));
    if (!nut.dataset.chac) { nut.dataset.chac = 1; nut.classList.add('chac'); if (nut.classList.contains('do')) nut.textContent = t('Bấm lần nữa để xoá'); return; }
    try { await goi(nut.dataset.anh ? 'xoaAnhCd' : 'xoaCaoDiem', { id, anh: nut.dataset.anh }, 'admin'); } catch (x) { alert(x.message); }
    ve();
  };
}

function veThanh(trang) {
  document.documentElement.lang = ngu;
  $('#tc').textContent = t('Dữ liệu truyền thông');
  $('#cd').textContent = t('Các hoạt động cao điểm của chiến dịch');
  $('#td').textContent = t('QUẢN LÝ DỮ LIỆU TRUYỀN THÔNG');
  $('#phu').textContent = t('Chiến dịch Xuân Tình Nguyện TDTU 2027');
  $('#ngu').textContent = ngu === 'vi' ? 'EN' : 'VI';
  $('#tc').classList.toggle('dang', !trang || trang === 'khoa');
  $('#cd').classList.toggle('dang', trang === 'cao-diem');
  $('#qt').classList.toggle('dang', trang === 'admin');
  $('header').hidden = ['cao-diem', 'admin', 'don-vi'].includes(trang);
  $('#dv').textContent = t('Thông tin đơn vị');
  $('#dv').classList.toggle('dang', trang === 'don-vi');
  document.body.dataset.trang = trang || '';
}
addEventListener('hashchange', ve);
addEventListener('DOMContentLoaded', () => {
  $('#ngu').onclick = () => { ngu = ngu === 'vi' ? 'en' : 'vi'; try { localStorage.setItem('xtn.ngu', ngu); } catch {} ve(); };
  for (let i = 0; i < 24; i++) {
    const c = document.createElement('i');
    c.className = 'canh' + (i % 4 ? '' : ' la');
    c.style.cssText = `left:${Math.random() * 100}%;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s`;
    $('#hoa').append(c);
  }
  setTimeout(ve);
});
