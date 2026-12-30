(() => {
  let trongPhien = null; // dùng khi trình duyệt không cho lưu
  function thongDiepHomNay() {
    const ngay = new Date().toLocaleDateString('sv', { timeZone: 'Asia/Ho_Chi_Minh' });
    let cu = trongPhien;
    try { cu = JSON.parse(localStorage.getItem('xtn.lathu')) || cu; } catch {}
    if (cu?.ngay === ngay && THONG_DIEP[cu.ma]) return THONG_DIEP[cu.ma];
    let ma = Math.floor(Math.random() * THONG_DIEP.length);
    if (ma === cu?.ma) ma = (ma + 1) % THONG_DIEP.length;
    trongPhien = { ngay, ma };
    try { localStorage.setItem('xtn.lathu', JSON.stringify(trongPhien)); } catch {}
    return THONG_DIEP[ma];
  }
  function moPopup() {
    if (document.querySelector('dialog[open]')) return;
    const d = document.createElement('dialog');
    d.className = 'lathu';
    d.innerHTML = `<button class="tat" aria-label="Đóng">✕</button>
      <h2>LÁ THƯ ĐẦU XUÂN</h2>
      <p class="gioithieu">Một chút yêu thương, một lời nhắn gửi, một nguồn năng lượng tích cực dành riêng cho bạn.</p>
      <div class="phong" aria-hidden="true"><div class="thiep"></div><div class="than"></div><div class="nap"></div><div class="dau-thu">❀</div></div>
      <p class="moi">Trong hành trình Xuân Tình Nguyện, đôi khi chúng ta cần một chút động lực, một lời chúc hoặc một điều nhỏ bé để tiếp tục lan tỏa yêu thương.</p>
      <button class="mo-thu">MỞ LÁ THƯ CỦA BẠN</button>
      <article hidden><h3>LÁ THƯ GỬI BẠN</h3><p class="loinhan"></p><p>“Chúc bạn một mùa Xuân Tình Nguyện thật đáng nhớ!”</p>
        <p class="ky">Xuân Tình Nguyện TDTU 2027</p><button class="dong-thu">Đóng lá thư</button></article>
      ${[...Array(14)].map((_, i) => `<i class="bay${i % 3 ? '' : ' sao'}" style="left:${(i * 37) % 100}%;animation-delay:-${i * 0.9}s">${i % 3 ? (i % 2 ? '🌸' : '🌼') : '✦'}</i>`).join('')}`;
    document.body.append(d);
    d.onclose = () => d.remove();
    d.querySelector('.tat').onclick = d.querySelector('.dong-thu').onclick = () => d.close();
    d.querySelector('.mo-thu').onclick = (e) => {
      e.target.disabled = true;
      d.querySelector('.loinhan').textContent = thongDiepHomNay();
      d.classList.add('dangmo');
      setTimeout(() => { d.classList.add('damo'); d.querySelector('article').hidden = false; }, 1600);
    };
    d.showModal();
  }
  addEventListener('load', () => {
    const nut = Object.assign(document.createElement('button'), { className: 'nut-thu', textContent: '💌', title: 'Lá thư đầu xuân', onclick: moPopup });
    document.body.append(nut);
    if (!location.hash.startsWith('#/admin')) setTimeout(moPopup, 1300);
  });
})();
