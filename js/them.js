/* Bảng xếp hạng đơn vị và hòm thư góp ý. */
const gioCapNhat = (s) => {
  if (!s) return `${t('Dữ liệu được cập nhật đến')} …`;
  const [y, m, d] = s.slice(0, 10).split('-'), [g, p] = s.slice(11).split(':');
  return ngu === 'en' ? `${t('Dữ liệu được cập nhật đến')} ${g}:${p}, ${d}/${m}/${y}`
    : `Dữ liệu được cập nhật đến ${g} giờ ${p} phút - Ngày ${d} tháng ${m} năm ${y}`;
};

async function veDonVi(lamMoi) {
  if (!dsKhoa.length) dsKhoa = (await goi('dsKhoa')).khoa;
  const kq = await goi('xepHang'), admin = !!phien.get('admin');
  const ds = dsKhoa.slice(0, 17).map((k) => ({ ...k, so: kq.so[k.id] || 0 })).sort((a, b) => b.so - a.so);
  const dau = JSON.stringify([kq, ngu, admin]);
  if (lamMoi && $('.hang')?.dataset.dau === dau) return;
  let cu = [];
  try { cu = JSON.parse(localStorage.getItem('xtn.hang')) || []; localStorage.setItem('xtn.hang', JSON.stringify(ds.map((k) => k.id))); } catch {}
  $('main').innerHTML = `
    <p class="capnhat">${gioCapNhat(kq.capNhat)}</p><h2>${t('BẢNG XẾP HẠNG')}</h2>
    ${admin ? `<p style="text-align:center"><button class="chinh" id="so">${t('Cập nhật số liệu')}</button></p>` : ''}
    <ol class="hang">${ds.map((k, i) => `<li data-id="${k.id}"><div style="animation-delay:-${i * 0.4}s"><b>${esc(tk(k.ten))}</b><span><strong>${k.so}</strong> ${t('chiến sĩ')}</span></div></li>`).join('')}</ol>`;
  $('.hang').dataset.dau = dau;
  // trượt từ vị trí cũ đến vị trí mới
  [...$('.hang').children].forEach((li, i) => {
    const truoc = cu.indexOf(li.dataset.id);
    if (truoc >= 0 && truoc !== i) li.animate([{ translate: `0 ${(truoc - i) * (li.offsetHeight + 14)}px`, zIndex: 2 }, { translate: '0 0', zIndex: 2 }], { duration: 1600, easing: 'cubic-bezier(.3,1.2,.4,1)' });
  });
  if (!admin) return;
  $('#so').onclick = () => {
    const d = hop(`<form><h2>${t('Cập nhật số liệu')}</h2>${o('capNhat', t('Thời điểm chốt số liệu'), 'type="datetime-local" required', kq.capNhat)}
      ${dsKhoa.slice(0, 17).map((k) => o(k.id, esc(tk(k.ten)), 'type="number" min="0" step="1" required', kq.so[k.id] || 0)).join('')}${cuoiForm(t('Lưu hoạt động'))}</form>`);
    khiGui($('form', d), async ({ capNhat, ...so }) => { await goi('luuXepHang', { capNhat, so }, 'admin'); d.close(); ve(); });
  };
}
// tự kiểm tra số liệu mới mỗi phút khi đang xem bảng
setInterval(() => { if (location.hash === '#/don-vi' && !$('dialog[open]')) veDonVi(true).catch(() => {}); }, 60000);

function moHomThu() {
  const d = hop(`<form><h2>✉ ${t('Hòm thư góp ý')}</h2>
    <label>${t('Bạn có điều gì muốn nhắn gửi đến Ban chỉ huy cấp Trường không?')}<textarea name="nhan" rows="4" maxlength="2000"></textarea></label>
    <label>${t('Bạn có mong muốn hệ thống của chúng tôi cải tiến thêm tính năng gì không?')}<textarea name="caiTien" rows="4" maxlength="2000"></textarea></label>
    ${o('ten', t('Tên hoặc đơn vị (không bắt buộc)'), 'maxlength="100"')}${cuoiForm(t('Gửi thư'))}</form>`);
  khiGui($('form', d), async (x) => {
    await goi('guiThu', x);
    d.close();
    hop(`<div class="tich"><i>✓</i><h2>${t('Cảm ơn bạn, thư đã được gửi.')}</h2></div>`);
  });
}

async function veHomThu() {
  const { ds } = await goi('homThu', {}, 'admin');
  const muc = (hoi, tra) => (tra ? `<p><small>${t(hoi)}</small><br><span class="nd">${esc(tra)}</span></p>` : '');
  $('main').innerHTML = `<div class="bang"><a class="ve" href="#/admin">${t('Quản trị')}</a><h2>${t('Hòm thư góp ý')}</h2>
    ${ds.map((x) => `<div class="dl"><b>${esc(x.ten || '—')}</b> <small>${ngay(x.luc)}</small>
      ${muc('Bạn có điều gì muốn nhắn gửi đến Ban chỉ huy cấp Trường không?', x.nhan)}${muc('Bạn có mong muốn hệ thống của chúng tôi cải tiến thêm tính năng gì không?', x.caiTien)}</div>`).join('') || `<p>${t('Chưa có thư nào.')}</p>`}</div>`;
}
addEventListener('DOMContentLoaded', () => { $('#thu-gop').onclick = moHomThu; });
