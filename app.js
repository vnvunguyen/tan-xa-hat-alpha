/* Điều khiển, số liệu, biểu đồ và vòng lặp vẽ */
{
  const P = Physics, S = Scene3D, DEG = P.DEG, $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  const nf = (x, d = 0) => x.toLocaleString('vi-VN', { maximumFractionDigits: d });
  const press = (box, key, val) => all(`#${box} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === String(val)));
  let store = {}; try { store = JSON.parse(localStorage.getItem('tanxa') || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem('tanxa', JSON.stringify(store)); } catch (e) {} };

  let cond = P.setup('Au', 5.5, .4), nat = 'R', running = !matchMedia('(prefers-reduced-motion:reduce)').matches, step = 1, view = 'lab', dirty = true;
  const blank = () => ({ n: 0, h: new Float64Array(180) });       // biểu đồ tần số, mỗi ô 1°
  let data = { R: blank(), T: blank() };
  const count = (d, a, b) => { let s = 0; for (let i = a; i < b; i++) s += d.h[i]; return s; };
  const win = () => { const a = +$('ang').value; return [Math.max(0, a - 5), Math.min(180, a + 5)]; };
  const expect = (m, n, a, b) => n * (P.pAbove(m, cond, a * DEG) - P.pAbove(m, cond, b * DEG));

  /* ---------- Bắn hạt ---------- */
  let hits = 0, owed = 0, drawOwed = 0;
  function fire(n, draw, m = nat) {
    const d = data[m], [a, b] = win(), keep = Math.min(1, .2 / (n * P.pAbove(m, cond, 10 * DEG) || 1));
    for (let i = 0; i < n; i++) {
      const th = P.sample(m, cond), g = Math.min(179, th / DEG | 0);
      d.h[g]++;
      if (g >= a && g < b) hits++;
      if (draw && g >= 10 && (g >= 90 || Math.random() < keep)) S.shoot(th);
    }
    d.n += n; dirty = true;
    if (draw && (drawOwed += Math.min(n, 1)) >= 1) { drawOwed = 0; let th; do th = P.sample(m, cond); while (th > 10 * DEG); S.shoot(th); }
  }
  const wipe = () => { data = { R: blank(), T: blank() }; dirty = true; };

  /* ---------- Thị kính ---------- */
  const eg = $('eyeC').getContext('2d'); let sparks = [];
  function eyepiece(dt) {
    for (let i = Math.min(hits, 14); i > 0; i--) { const r = 108 * Math.sqrt(Math.random()), a = Math.random() * 6.283; sparks.push([120 + r * Math.cos(a), 120 + r * Math.sin(a), 1]); }
    hits = 0; eg.fillStyle = '#0d2a12'; eg.fillRect(0, 0, 240, 240);
    sparks = sparks.filter(s => (s[2] -= dt * 3) > 0);
    for (const s of sparks) { eg.fillStyle = `rgba(205,255,150,${s[2]})`; eg.beginPath(); eg.arc(s[0], s[1], 5, 0, 7); eg.fill(); }
    eg.strokeStyle = '#ffffff40'; eg.beginPath(); eg.moveTo(120, 0); eg.lineTo(120, 240); eg.moveTo(0, 120); eg.lineTo(240, 120); eg.stroke();
  }

  /* ---------- Số liệu và biểu đồ ---------- */
  const eFmt = x => x < .05 ? '0' : x < 10 ? nf(x, 1) : nf(x);
  const fits = (o, e) => Math.abs(o - e) <= Math.max(4 * Math.sqrt(e) + 1, .01 * e);   // trong mức ngẫu nhiên, hoặc lệch dưới 1%
  function refresh() {
    dirty = false;
    const d = data[nat], [a, b] = win();
    $('nAll').textContent = nf(d.n); $('n10').textContent = nf(count(d, 10, 180)); $('n90').textContent = nf(count(d, 90, 180));
    $('eyeA').textContent = $('ang').value + '°'; $('eyeN').textContent = nf(count(d, a, b)) + ' chớp sáng';
    if (step === 3) compare();
  }
  let hover = null, raw = [];
  function compare() {
    const d = data.R, n = d.n, rows = [['Lệch dưới 10°', 0, 10], ['Lệch quá 10°', 10, 180], ['Bật ngược, quá 90°', 90, 180]], ok = { T: true, R: true };
    $('cmp').tBodies[0].innerHTML = rows.map(([t, a, b]) => {
      const o = count(d, a, b);
      return `<tr><td>${t}</td><td><b>${nf(o)}</b></td>` + ['T', 'R'].map(m => {
        const e = expect(m, n, a, b), f = fits(o, e); if (!f) ok[m] = false;
        return `<td>${eFmt(e)}${n ? `<small class="${f ? 'good' : 'bad'}">${f ? '✓ khớp' : '✗ không khớp'}</small>` : ''}</td>`;
      }).join('') + '</tr>';
    }).join('');
    const enough = expect('R', n, 90, 180) >= 10;
    $('few').textContent = enough ? '' : 'Số hạt còn ít. Bắn thêm để thấy rõ phần góc lớn.';
    const p = Math.round(-P.log10AboveT(cond, 90 * DEG));
    if (!n) $('verdict').textContent = 'Chưa có số liệu. Bắn hạt để so sánh.';
    else if (!enough) $('verdict').textContent = 'Chưa đủ hạt để kết luận chắc chắn.';
    else if (!ok.T && ok.R) $('verdict').innerHTML = `Số liệu bác bỏ mô hình Thomson: theo mô hình này, xác suất một hạt bật ngược chỉ cỡ 10<sup>−${nf(p)}</sup>. Mô hình Rutherford khớp số liệu.`;
    else $('verdict').textContent = 'Lần đo này lệch nhiều hơn mức ngẫu nhiên thường gặp. Bắn thêm rồi xem lại.';
    raw = []; for (let a = 0; a < 180; a += 10) raw.push([`${a}–${a + 10}°`, nf(count(d, a, a + 10)), eFmt(expect('T', n, a, a + 10)), eFmt(expect('R', n, a, a + 10))]);
    $('raw').tBodies[0].innerHTML = raw.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('');
    chart();
  }
  const BIN = 5;
  function chart() {
    const svg = $('chart'), W = svg.clientWidth, H = 280; if (!W) return;
    const d = data.R, n = d.n, top = Math.max(3, Math.ceil(Math.log10(n || 1))), L = 40, R = 10, T = 12, B = 42, lo = -.5;
    const X = a => L + a / 180 * (W - L - R), Y = v => T + (top - Math.max(lo, v)) / (top - lo) * (H - T - B), SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    let s = ''; for (let i = 0; i <= top; i++) s += `<line x1="${L}" x2="${W - R}" y1="${Y(i)}" y2="${Y(i)}" stroke="#e3e8e3"/><text x="${L - 6}" y="${Y(i) + 4}" text-anchor="end">${i < 2 ? 10 ** i : '10' + [...String(i)].map(c => SUP[c]).join('')}</text>`;
    for (let a = 0; a <= 180; a += 30) s += `<text x="${X(a)}" y="${H - 24}" text-anchor="${a === 180 ? 'end' : 'middle'}">${a}°</text>`;
    s += `<text x="${X(90)}" y="${H - 6}" text-anchor="middle">Góc lệch (mỗi điểm gộp ${BIN}°)</text>`;
    const line = m => { let p = ''; for (let a = BIN / 2; a <= 180 - BIN / 2; a += .25) { const v = Math.log10(expect(m, n, a - BIN / 2, a + BIN / 2)); p += (p ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(v).toFixed(1); if (v < lo) break; } return p; };
    if (n) {
      s += `<path d="${line('T')}" fill="none" stroke="#b8326f" stroke-width="2" stroke-dasharray="6 3"/><path d="${line('R')}" fill="none" stroke="#0f7fa8" stroke-width="2"/>`;
      s += `<text class="n" x="${X(9)}" y="${Y(lo) - 8}">Thomson</text><text class="n" x="${X(70)}" y="${Y(Math.log10(expect('R', n, 68, 73))) - 16}">Rutherford</text>`;
      for (let a = 0; a < 180; a += BIN) { const c = count(d, a, a + BIN); if (c) s += `<circle cx="${X(a + BIN / 2)}" cy="${Y(Math.log10(c))}" r="4" fill="#14201b" stroke="#fff" stroke-width="1.5"/>`; }
    }
    if (hover != null) s += `<line x1="${X(hover + BIN / 2)}" x2="${X(hover + BIN / 2)}" y1="${T}" y2="${H - B}" stroke="#54625b"/>`;
    svg.innerHTML = s;
    const tip = $('tip'); tip.hidden = hover == null;
    if (hover != null) {
      tip.innerHTML = `${hover}–${hover + BIN}°<br>Đo được: ${nf(count(d, hover, hover + BIN))}<br>Thomson: ${eFmt(expect('T', n, hover, hover + BIN))}<br>Rutherford: ${eFmt(expect('R', n, hover, hover + BIN))}`;
      const x = X(hover); tip.style.left = Math.max(0, x > W / 2 ? x - tip.offsetWidth - 8 : x + 20) + 'px';
    }
  }
  $('chart').addEventListener('pointermove', e => { const r = $('chart').getBoundingClientRect(), a = (e.clientX - r.left - 40) / (r.width - 50) * 180; hover = Math.max(0, Math.min(175, Math.floor(a / BIN) * BIN)); chart(); });
  $('chart').addEventListener('pointerleave', () => { hover = null; chart(); });
  const ro = new ResizeObserver(() => step === 3 && chart()); ro.observe($('chartBox'));

  /* ---------- Điều kiện và mô hình ---------- */
  $('metal').innerHTML = Object.entries(P.METALS).map(([k, m]) => `<option value="${k}">${m.name} (Z = ${m.Z})</option>`).join('');
  function conditions() {
    cond = P.setup($('metal').value, +$('energy').value, +$('thick').value);
    $('tO').textContent = nf(cond.t, 1) + ' µm'; $('EO').textContent = nf(cond.E, 1) + ' MeV';
    $('oneIn').textContent = nf(+(1 / P.pAbove('R', cond, Math.PI / 2)).toPrecision(2));
    $('dNow').textContent = nf(cond.D, 1) + ' fm'; $('rNow').textContent = 'khoảng ' + nf(Math.round(cond.R / 1000) * 1000) + ' fm';
    S.setFan(cond); impact();
  }
  function impact() {
    const b = +$('b').value, tR = P.rutherfordAngle(b, cond.D) / DEG, tT = P.thomsonAngle(b, cond.D, cond.R) / DEG;
    $('bO').textContent = b + ' fm'; $('dR').textContent = nf(tR, tR < 10 ? 1 : 0) + '°'; $('dT').textContent = tT < .001 ? '< 0,001°' : nf(tT, 3) + '°';
    $('dTm').textContent = nf(cond.thMax / DEG, 3) + '°';
    const r = cond.D / 2 * (1 + Math.sqrt(1 + (2 * b / cond.D) ** 2));
    $('rMin').textContent = nf(r, 1) + ' fm' + (r < cond.Rn + 1.9 ? ' (đã chạm hạt nhân, công thức không còn đúng)' : '');
    S.setB(b, cond);
  }
  for (const id of ['metal', 'energy', 'thick']) $(id).addEventListener('input', () => { wipe(); conditions(); });
  $('b').addEventListener('input', impact);
  /* Kính hiển vi: phi là góc có dấu quanh lá kim loại (dương: phía gần người xem), góc lệch θ = |phi| */
  let phi = 60 * DEG, follow = true, yaw0 = null, tracked = false;
  const LIM = 165 * DEG;                          // quá góc này kính chạm hộp chì
  function showScope() {
    const a = Math.round(Math.abs(phi) / DEG);
    S.setScope(phi / DEG);
    if (+$('ang').value !== a || !$('angO').textContent) { $('ang').value = a; $('angO').textContent = a + '°'; sparks = []; dirty = true; }
  }
  $('ang').addEventListener('input', () => { if (tracked) setFollow(false); phi = (phi < 0 ? -1 : 1) * $('ang').value * DEG; $('angO').textContent = ''; showScope(); });
  function setFollow(on) { follow = on; yaw0 = null; followText(); }
  function followText() {
    const ready = tracked || ARKit.motion.yaw != null, on = follow && ready, t = ready || !follow ? 'Kính quay theo máy: ' + (on ? 'bật' : 'tắt') : noSensor ? 'Máy không có cảm biến xoay' : 'Cho kính quay theo máy';
    const b = $('followBtn'); if (b.textContent !== t) { b.textContent = t; b.setAttribute('aria-pressed', on); }
  }
  let noSensor = false;
  const eyeP = new THREE.Vector3();
  function followPhone(dt) {
    const showBtn = canFollow() && view === 'lab'; if ($('followBtn').hidden === showBtn) { $('followBtn').hidden = !showBtn; $('followNote').hidden = !showBtn; }
    followText();
    const yaw = performance.now() - ARKit.motion.at < 1000 ? ARKit.motion.yaw : null;
    if (!follow || view !== 'lab') { yaw0 = null; return; }
    if (tracked) {                                // AR đã định vị: kính ở phía người xem đang đứng
      yaw0 = null; S.stage.updateMatrixWorld(true);
      if (mode === 'xr') eyeP.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld); else eyeP.set(0, 0, 0);
      S.stage.worldToLocal(eyeP);
      if (Math.hypot(eyeP.x, eyeP.z) < .25 * Math.abs(eyeP.y)) return;      // nhìn thẳng từ trên xuống thì giữ nguyên
      const to = Math.max(-LIM, Math.min(LIM, Math.atan2(eyeP.z, eyeP.x)));
      phi += (to - phi) * Math.min(1, dt * 8);
    } else {                                      // chưa định vị: cộng dồn góc quay của điện thoại
      if (yaw == null) { yaw0 = null; return; }
      if (yaw0 != null) { const d = Math.atan2(Math.sin(yaw - yaw0), Math.cos(yaw - yaw0)); phi = Math.max(-LIM, Math.min(LIM, phi - d)); }
      yaw0 = yaw;
    }
    showScope();
  }
  const perSec = () => 10 ** +$('rate').value, rateText = () => $('rateO').textContent = nf(+perSec().toPrecision(2)) + ' hạt/s';
  $('rate').addEventListener('input', rateText);
  const playLabel = () => $('play').textContent = running ? 'Dừng bắn' : 'Bắn hạt α';
  $('play').onclick = () => { running = !running; playLabel(); };
  $('mil').onclick = () => { fire(1e6, false); refresh(); };
  $('mil2').onclick = () => { fire(1e6, false, 'R'); refresh(); };
  $('clear').onclick = () => { wipe(); refresh(); };
  const natMsg = () => $('natMsg').textContent = nat === 'R' ? 'Kết quả như khi chiếu vào nguyên tử thật.' : 'Xem màn sẽ ra sao nếu mô hình Thomson đúng. Số này đếm riêng, không trộn vào số liệu đo.';
  $('natSeg').onclick = e => { const m = e.target.dataset.m; if (!m) return; nat = m; press('natSeg', 'm', m); natMsg(); dirty = true; };
  $('copy').onclick = async () => {
    const txt = ['Góc\tĐo được\tThomson\tRutherford', ...raw.map(r => r.join('\t'))].join('\n');
    try { await navigator.clipboard.writeText(txt); $('copy').textContent = 'Đã chép'; } catch (e) { $('copy').textContent = 'Không chép được'; }
    setTimeout(() => $('copy').textContent = 'Chép số liệu', 1800);
  };

  /* ---------- Các bước học ---------- */
  const PRED = ['Mọi hạt đi gần như thẳng, chỉ lệch rất nhẹ', 'Nhiều hạt bật ngược trở lại', 'Một số ít hạt lệch góc lớn, hoạ hoằn bật ngược', 'Tất cả hạt bị lá kim loại giữ lại'];
  $('predict').innerHTML = PRED.map((t, i) => `<button data-i="${i}" aria-pressed="false">${t}</button>`).join('');
  const predicted = () => { press('predict', 'i', store.pred); $('predictMsg').textContent = PRED[store.pred] ? 'Đã ghi lại dự đoán. Giờ hãy làm thí nghiệm để kiểm tra.' : ''; };
  $('predict').onclick = e => { if (e.target.dataset.i) { store.pred = +e.target.dataset.i; save(); predicted(); } };
  const recall = () => $('recall').textContent = !PRED[store.pred] ? 'Mô hình Thomson chỉ cho phép các góc lệch rất nhỏ. Thí nghiệm lại thấy hạt bật ngược.'
    : `Em đã dự đoán: "${PRED[store.pred]}". ` + (store.pred === 0 ? 'Đúng là mô hình Thomson dẫn tới điều đó, nhưng thí nghiệm lại thấy hạt bật ngược.' : 'Thật ra mô hình Thomson chỉ cho phép các góc lệch rất nhỏ. Hạt bật ngược là điều nó không giải thích được.');

  function setView(v) { view = v; press('viewSeg', 'v', v); S.show(v); $('eye').hidden = $('pathBtn').hidden = v !== 'lab'; frameCam(); }
  function setPaths(on) { S.showPaths(on); $('pathBtn').setAttribute('aria-pressed', on); $('pathBtn').textContent = 'Đường đi α: ' + (on ? 'bật' : 'tắt'); }
  $('pathBtn').onclick = () => { store.hidePaths = !store.hidePaths; save(); setPaths(!store.hidePaths); };
  function go(n) {
    step = +n; press('steps', 's', n); all('.step').forEach(x => x.hidden = x.dataset.s !== String(n)); $('panel').scrollTop = 0;
    const v = step > 2 ? 'atom' : 'lab'; if (v !== view) setView(v);
    if (step === 4) setModel('R');
    recall(); refresh();
  }
  $('steps').onclick = e => e.target.dataset.s && go(e.target.dataset.s);
  all('.go').forEach(b => b.onclick = () => go(b.dataset.go));
  $('viewSeg').onclick = e => e.target.dataset.v && setView(e.target.dataset.v);
  function setModel(m) { S.setModel(m); all('.modSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
  all('.modSeg').forEach(s => s.onclick = e => { const m = e.target.dataset.m; if (m) { setModel(m); if (view !== 'atom') setView('atom'); } });

  const QUIZ = [
    ['Phần lớn hạt α xuyên thẳng qua lá vàng. Điều này cho thấy', ['nguyên tử vàng trung hoà về điện', 'phần lớn thể tích nguyên tử là khoảng trống', 'hạt α không mang điện', 'êlectron rất nhẹ'], 1, 'Hạt α hầu như không đổi hướng vì rất hiếm khi đến gần phần mang điện dương và khối lượng tập trung.'],
    ['Vì sao êlectron trong nguyên tử không thể làm hạt α bật ngược?', ['Êlectron mang điện âm', 'Êlectron ở quá xa nhau', 'Êlectron nhẹ hơn hạt α khoảng 7300 lần', 'Êlectron chuyển động quá nhanh'], 2, 'Va vào vật nhẹ hơn hàng nghìn lần, hạt α hầu như giữ nguyên hướng bay.'],
    ['Mô hình Thomson không giải thích được hạt lệch góc lớn vì', ['điện dương dàn rộng nên lực đẩy quá yếu', 'nguyên tử Thomson không có điện dương', 'nguyên tử Thomson quá nhỏ', 'hạt α hút điện dương'], 0, 'Dàn trên cả nguyên tử vàng, điện tích chỉ gây lệch cỡ một phần trăm độ mỗi lần hạt đi qua.'],
    ['Giữ b không đổi và tăng động năng hạt α thì góc lệch', ['tăng', 'giảm', 'không đổi', 'luôn bằng 180°'], 1, 'tan(θ/2) = D/(2b) và D tỉ lệ nghịch với động năng. Thử lại: đổi động năng ở bước Thí nghiệm rồi xem góc lệch ở bước So sánh.']
  ];
  $('quiz').innerHTML = QUIZ.map((x, i) => `<div class="q" data-q="${i}"><p>${x[0]}</p><div class="opts">${x[1].map((o, j) => `<button data-j="${j}">${o}</button>`).join('')}</div><p class="note" role="status"></p></div>`).join('');
  const marks = {};
  $('quiz').onclick = e => {
    const j = e.target.dataset.j; if (j == null) return;
    const box = e.target.closest('.q'), i = +box.dataset.q, ok = +j === QUIZ[i][2];
    if (!(i in marks)) marks[i] = ok;
    box.querySelectorAll('button').forEach(b => b.className = b === e.target ? (ok ? 'ok' : 'no') : '');
    box.lastElementChild.textContent = ok ? 'Đúng. ' + QUIZ[i][3] : 'Chưa đúng, thử phương án khác.';
    if (Object.keys(marks).length === QUIZ.length) $('score').textContent = `Đúng ngay lần đầu ${Object.values(marks).filter(Boolean).length}/${QUIZ.length} câu.`;
  };

  /* ---------- Vẽ ---------- */
  const box = $('view'), renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0); renderer.xr.enabled = true;
  const scene = new THREE.Scene(); scene.add(S.stage);
  const camera = new THREE.PerspectiveCamera(38, 1, .01, 60), arCam = new THREE.PerspectiveCamera(50, 1, .01, 60);
  const orbit = new THREE.OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.minDistance = 1; orbit.maxDistance = 16; orbit.maxPolarAngle = 1.6;
  function frameCam() {
    const far = Math.max(1, 1.45 / camera.aspect);
    orbit.target.set(view === 'lab' ? -.15 : 0, view === 'lab' ? .4 : .78, 0);
    camera.position.set(...(view === 'lab' ? [-.75, 2.5, 3.8] : [-1.5, 1.25, 3])).multiplyScalar(far).add(orbit.target); orbit.update();
  }
  function resize() {
    if (renderer.xr.isPresenting) return;
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; const old = camera.aspect;
    renderer.setSize(W, H, false); camera.aspect = arCam.aspect = W / H; camera.updateProjectionMatrix(); S.labelZoom(W < 600 ? 1.6 : 1.15);
    if (Math.abs(old - camera.aspect) > .2) frameCam();
  }
  const ro2 = new ResizeObserver(resize); ro2.observe(box);

  /* ---------- AR ---------- */
  let mode = '3d', xr = null, placed = false;
  const msg = t => { if ($('arMsg').textContent !== t) $('arMsg').textContent = t; $('arMsg').hidden = !t; };
  const embedded = self !== top, touch = matchMedia('(pointer:coarse)').matches;
  const canFollow = () => !embedded && (touch || mode !== '3d' || ARKit.motion.yaw != null);
  if (!embedded) ARKit.startMotion(false);
  $('followBtn').onclick = async () => {
    if (follow && !tracked && ARKit.motion.yaw == null) {          // iPhone: lần bấm đầu để xin phép cảm biến
      await ARKit.startMotion(true); setTimeout(() => noSensor = ARKit.motion.yaw == null, 800); return;
    }
    setFollow(!follow); if (follow) ARKit.startMotion(true);
  };
  $('resetCam').onclick = () => { if (mode === 'xr') { placed = false; S.stage.visible = false; } else frameCam(); };
  $('arBtn').hidden = embedded;               // khung nhúng không được cấp camera
  $('card').innerHTML = ARKit.cardSVG();
  ARKit.xrOK().then(ok => $('arXr').hidden = !ok);
  function arUI(on, cls) {
    document.body.classList.toggle('ar', on); document.body.classList.toggle(cls, on); document.body.classList.toggle('fold', on);
    $('arBtn').textContent = on ? 'Thoát AR' : 'Mở AR'; $('panelBtn').hidden = $('arScaleBox').hidden = !on; $('panelBtn').textContent = 'Hiện bảng';
    if (!on) { mode = '3d'; tracked = false; msg(''); S.stage.visible = true; S.stage.position.set(0, 0, 0); S.stage.quaternion.identity(); S.stage.scale.setScalar(1); }
  }
  $('panelBtn').onclick = () => { const f = document.body.classList.toggle('fold'); $('panelBtn').textContent = f ? 'Hiện bảng' : 'Ẩn bảng'; $('panelBtn').setAttribute('aria-expanded', !f); if (!f && step === 3) compare(); };
  $('arBtn').onclick = () => {
    if (mode === 'cam') { ARKit.stopCam(); arUI(false, 'cam'); frameCam(); }
    else if (mode === 'xr') xr && xr.end();
    else { $('arErr').textContent = ''; $('arDlg').showModal(); }
  };
  $('closeDlg').onclick = () => $('arDlg').close();
  $('printCard').onclick = () => print();
  $('goCam').onclick = async () => {
    $('arErr').textContent = ''; $('goCam').disabled = true;
    await ARKit.startMotion(true);
    try { await ARKit.startCam($('cam')); mode = 'cam'; $('arDlg').close(); arUI(true, 'cam'); } catch (e) { $('arErr').textContent = e.message; }
    $('goCam').disabled = false;
  };
  $('goXr').onclick = async () => {
    $('arDlg').close(); placed = false;
    try {
      xr = await ARKit.startXR(renderer, scene, p => { if (!placed) { S.stage.position.copy(p); placed = S.stage.visible = true; } },
        () => { xr = null; arUI(false, 'xr'); setTimeout(() => { resize(); frameCam(); }, 100); });
      mode = 'xr'; arUI(true, 'xr'); S.stage.visible = false;
    } catch (e) { xr = null; $('arErr').textContent = 'Không mở được AR trên thiết bị này. Hãy dùng camera và thẻ AR.'; $('arDlg').showModal(); }
  };
  all('#panel,#view header,#view footer').forEach(el => el.addEventListener('beforexrselect', e => e.preventDefault()));

  /* ---------- Vòng lặp ---------- */
  let last = 0, lastUI = 0;
  function frame(now, xf) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (running) { owed += perSec() * dt; const n = Math.floor(owed); owed -= n; if (n) fire(n, view === 'lab'); }
    const dup = view !== 'atom' || step === 3 && !document.body.classList.contains('fold');   // bảng So sánh đã có nút chọn mô hình
    if ($('modSegView').hidden !== dup) $('modSegView').hidden = dup;
    followPhone(dt); S.step(dt); if (view === 'lab') eyepiece(dt);
    if (dirty && now - lastUI > 200) { lastUI = now; refresh(); }
    let use = camera; const size = +$('arScale').value;
    if (mode === 'xr') {
      S.stage.scale.setScalar(.2 * size); tracked = placed;
      const floor = xf && xr && xr.frame(xf, placed); msg(placed ? '' : floor ? 'Chạm để đặt thí nghiệm' : 'Đưa điện thoại quét chậm quanh mặt bàn');
    } else {
      if (mode === 'cam') {
        const fresh = now - ARKit.cam.seen > 1200, p = ARKit.track(now), locked = now - ARKit.cam.seen <= 1200;
        if (p) { const k = fresh ? 1 : .35; S.stage.position.lerp(p.pos, k); S.stage.quaternion.slerp(p.quat, k); }
        tracked = locked;
        if (locked) { S.stage.scale.setScalar(.8 * size); arCam.fov = ARKit.fovY(box.clientWidth, box.clientHeight); arCam.updateProjectionMatrix(); use = arCam; }
        else { S.stage.position.set(0, 0, 0); S.stage.quaternion.identity(); S.stage.scale.setScalar(size); }
        msg(locked ? '' : ARKit.cam.warn || 'Đưa thẻ AR vào khung hình, hoặc kéo để xoay mô hình');
      }
      orbit.update();
    }
    renderer.render(scene, use);
  }

  playLabel(); natMsg(); rateText(); $('angO').textContent = ''; showScope(); setPaths(!store.hidePaths); predicted(); setModel('T'); conditions(); setView('lab'); go(1);
  renderer.setAnimationLoop(frame);
  window.Lab = { frame, get mode() { return mode; }, get data() { return data; } };   // dùng khi kiểm thử
}
