/* Cảnh 3D: bộ thí nghiệm và hai mô hình nguyên tử.
   Đơn vị cảnh: bán kính màn huỳnh quang = 1. Trục x là hướng chùm hạt, y hướng lên. */
(function () {
  THREE.ColorManagement.legacyMode = false;
  const T3 = THREE, P = Physics, DEG = P.DEG;
  const Y = .46;                       // độ cao chùm hạt
  const ZN = 0xb9f27c, HOT = 0xff7a33, CT = 0xe0609a, CR = 0x39b6e6, GOLD = 0xe2b33c;

  const stage = new T3.Group(), lab = new T3.Group(), atoms = new T3.Group();
  stage.add(lab, atoms);
  stage.add(new T3.HemisphereLight(0xffffff, 0x5a7266, 1.15));
  const sun = new T3.DirectionalLight(0xffffff, 1.2); sun.position.set(-2, 4, 3); stage.add(sun, sun.target);   // target nằm trong stage để hướng sáng đúng cả khi AR

  const mat = (c, o) => new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .15 }, o));
  const mesh = (g, m, x, y, z, parent) => { const o = new T3.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); (parent || lab).add(o); return o; };

  // Nhãn chữ luôn quay về phía người xem
  let zoom = 1.15;
  function label(text, h, color) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = '600 44px "Be Vietnam Pro",system-ui,sans-serif', H = 68, r = 14;
    g.font = F; const W = c.width = Math.ceil(g.measureText(text).width) + 36; c.height = H;
    g.font = F; g.fillStyle = 'rgba(10,22,18,.78)'; g.beginPath();
    g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.fill();
    g.fillStyle = color || '#fff'; g.textBaseline = 'middle'; g.fillText(text, 18, 36);
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.minFilter = T3.LinearFilter;
    const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.userData.size = [h * W / H, h]; s.scale.set(h * W / H * zoom, h * zoom, 1); s.renderOrder = 10; return s;
  }
  const put = (s, x, y, z, parent) => { s.position.set(x, y, z); (parent || lab).add(s); return s; };

  /* ---------- Bộ thí nghiệm ---------- */
  {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#2b4339'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
    g.strokeStyle = g.fillStyle = '#dbe7dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 30px system-ui';
    const r1 = 512 / 1.2;             // bán kính 1 đơn vị, tính bằng điểm ảnh
    for (let a = 0; a < 360; a += 5) {
      const u = Math.cos(a * DEG), v = Math.sin(a * DEG), r = r1 * (a % 30 ? .93 : .88);
      g.lineWidth = a % 30 ? 2 : 4; g.beginPath(); g.moveTo(u * r, v * r); g.lineTo(u * r1 * .97, v * r1 * .97); g.stroke();
      if (a % 30 === 0) g.fillText((a > 180 ? 360 - a : a) + '°', u * r1 * .79, v * r1 * .79);
    }
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4;
    mesh(new T3.CylinderGeometry(1.2, 1.24, .06, 72), mat(0x2b4339), 0, .03, 0);
    const top = mesh(new T3.CircleGeometry(1.2, 72), new T3.MeshStandardMaterial({ map: t, roughness: .8 }), 0, .0615, 0); top.rotation.x = -Math.PI / 2;
  }
  // Hộp chì, nguồn và lỗ chuẩn trực
  const lead = mat(0x6d767c, { roughness: .7, metalness: .4 });
  mesh(new T3.BoxGeometry(.56, .62, .5), lead, -1.62, .31, 0);
  const hole = mesh(new T3.CylinderGeometry(.045, .045, .02, 24), new T3.MeshBasicMaterial({ color: 0xffa04d }), -1.335, Y, 0); hole.rotation.z = Math.PI / 2;
  const rim = mesh(new T3.TorusGeometry(.06, .018, 10, 28), mat(0x3d4347, { metalness: .7 }), -1.335, Y, 0); rim.rotation.y = Math.PI / 2;
  // Giá và lá kim loại
  const steel = mat(0x98a3a6, { metalness: .7, roughness: .35 });
  mesh(new T3.CylinderGeometry(.02, .02, .24, 12), steel, 0, .17, 0);
  for (const [h, d, y, z] of [[.02, .27, .125, 0], [.02, .27, -.125, 0], [.27, .02, 0, .125], [.27, .02, 0, -.125]]) mesh(new T3.BoxGeometry(.024, h, d), steel, 0, Y + y, z);
  const foil = mesh(new T3.BoxGeometry(.008, .23, .23), mat(GOLD, { metalness: .6, roughness: .3, emissive: GOLD, emissiveIntensity: .25 }), 0, Y, 0);
  // Màn huỳnh quang, chừa khe cho chùm hạt đi vào (hướng −x)
  const GAP = .14;
  mesh(new T3.CylinderGeometry(1, 1, .6, 96, 1, true, Math.PI * 1.5 + GAP, Math.PI * 2 - 2 * GAP),
    new T3.MeshStandardMaterial({ color: 0x8fcf6a, emissive: 0x4f8f35, emissiveIntensity: .35, transparent: true, opacity: .2, side: T3.DoubleSide, depthWrite: false }), 0, Y, 0);
  for (const y of [Y - .3, Y + .3]) { const r = mesh(new T3.TorusGeometry(1, .009, 6, 96, Math.PI * 2 - 2 * GAP), steel, 0, y, 0); r.rotation.set(-Math.PI / 2, 0, -Math.PI + GAP); }
  // Kính hiển vi trên tay quay
  const scope = new T3.Group(); lab.add(scope);
  {
    const brass = mat(0xb08d4a, { metalness: .75, roughness: .3 }), black = mat(0x22282a);
    const add = (r1, r2, l, m, x) => { mesh(new T3.CylinderGeometry(r1, r2, l, 28), m, x, Y, 0, scope).rotation.z = -Math.PI / 2; };
    add(.05, .035, .1, black, 1.08); add(.065, .065, .26, brass, 1.25); add(.045, .045, .12, black, 1.43); add(.065, .05, .04, brass, 1.5);
    mesh(new T3.CylinderGeometry(.02, .02, Y, 12), steel, 1.27, Y / 2, 0, scope);
    mesh(new T3.BoxGeometry(.3, .03, .14), steel, 1.27, .02, 0, scope);
  }
  put(label('Nguồn α trong hộp chì', .085), -1.62, .74, 0);
  put(label('Màn huỳnh quang ZnS', .085), .35, .9, -.85);
  put(label('Kính hiển vi', .085), 1.4, .66, 0, scope);
  let foilLabel = null;

  /* ---------- Vết hạt và chớp sáng ---------- */
  const up = new T3.Vector3(0, 1, 0), vA = new T3.Vector3(), vD = new T3.Vector3(), q = new T3.Quaternion(), m4 = new T3.Matrix4(), sc = new T3.Vector3();
  const ZERO = new T3.Matrix4().makeScale(0, 0, 0);
  function pool(geo, n) {
    const m = new T3.InstancedMesh(geo, new T3.MeshBasicMaterial({ color: 0xffffff }), n), c = new T3.Color(1, 1, 1);
    for (let i = 0; i < n; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, c); }
    m.frustumCulled = false; lab.add(m); return m;
  }
  const MAX = 180, segs = pool(new T3.CylinderGeometry(1, 1, 1, 5), MAX * 2), balls = pool(new T3.SphereGeometry(1, 8, 6), MAX), flash = pool(new T3.SphereGeometry(1, 10, 8), MAX);
  const lin = c => new T3.Color(c), colZ = lin(ZN), colH = lin(HOT), colF = lin(0xeaffc8);
  function seg(i, a, b, r) {
    vD.subVectors(b, a); const L = vD.length();
    if (L < 1e-4 || r <= 0) { segs.setMatrixAt(i, ZERO); return; }
    q.setFromUnitVectors(up, vD.divideScalar(L)); sc.set(r, L, r);
    segs.setMatrixAt(i, m4.compose(vA.addVectors(a, b).multiplyScalar(.5), q, sc));
  }
  const ball = (m, i, p, r) => m.setMatrixAt(i, r > 0 ? m4.makeScale(r, r, r).setPosition(p) : ZERO);
  const SRC = new T3.Vector3(-1.33, Y, 0), ORG = new T3.Vector3(0, Y, 0), L1 = 1.33, SPEED = 2.6;
  const tracks = Array.from({ length: MAX }, () => null), p1 = new T3.Vector3(), p2 = new T3.Vector3();
  let live = 0;

  function shoot(theta) {                 // thêm một vết hạt lệch góc theta
    const i = tracks.indexOf(null); if (i < 0) return false;
    const s = Math.sin(theta), e = (Math.random() * 2 - 1) * Math.min(s, .26), side = Math.random() < .5 ? -1 : 1;
    const d = new T3.Vector3(Math.cos(theta), e, side * Math.sqrt(Math.max(0, s * s - e * e)));
    const k = 1 / Math.max(.2, Math.hypot(d.x, d.z));    // tới mặt trụ bán kính 1
    const big = theta > 10 * DEG, c = big ? colH : colZ;
    tracks[i] = { d, k, t: 0, big, end: d.clone().multiplyScalar(k).add(ORG) }; live++;
    segs.setColorAt(2 * i, c); segs.setColorAt(2 * i + 1, c); balls.setColorAt(i, c); flash.setColorAt(i, colF);
    segs.instanceColor.needsUpdate = balls.instanceColor.needsUpdate = flash.instanceColor.needsUpdate = true;
    return true;
  }
  const along = (tr, s, out) => s < L1 ? out.lerpVectors(SRC, ORG, Math.max(0, s) / L1) : out.copy(tr.d).multiplyScalar(Math.min(s - L1, tr.k)).add(ORG);
  function stepTracks(dt) {
    if (!live) return;
    for (let i = 0; i < MAX; i++) {
      const tr = tracks[i]; if (!tr) continue;
      tr.t += dt;
      const h = tr.t * SPEED, after = (h - L1 - tr.k) / SPEED, hold = tr.big ? 1.8 : .5;
      if (after > hold) { tracks[i] = null; live--; segs.setMatrixAt(2 * i, ZERO); segs.setMatrixAt(2 * i + 1, ZERO); ball(balls, i, p1, 0); ball(flash, i, p1, 0); continue; }
      const w = tr.big ? .007 : .005, fade = after > 0 ? 1 - after / hold : 1, tail = tr.big ? 0 : h - .35;
      along(tr, tail, p1); along(tr, h, p2);
      if (tail < L1) seg(2 * i, p1, h < L1 ? p2 : ORG, w * fade); else segs.setMatrixAt(2 * i, ZERO);
      if (h > L1) seg(2 * i + 1, tail > L1 ? p1 : ORG, p2, w * fade); else segs.setMatrixAt(2 * i + 1, ZERO);
      ball(balls, i, p2, after > 0 ? 0 : tr.big ? .018 : .01);
      ball(flash, i, tr.end, after > 0 ? (tr.big ? .028 : .02) * fade : 0);
    }
    segs.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = flash.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Hai mô hình nguyên tử ---------- */
  const FM = 1 / 230, CLIP = 165, RT = .56, YA = .82;     // khung Rutherford: 1 đơn vị = 230 fm
  const gT = new T3.Group(), gR = new T3.Group(); atoms.add(gT, gR); atoms.visible = false;
  {
    const base = mat(0x1a332a, { roughness: 1, metalness: 0 });
    for (const g of [gT, gR]) mesh(new T3.CylinderGeometry(.82, .84, .04, 64), base, 0, .02, 0, g);
    // Thomson: khối dương dàn đều, êlectron rải bên trong
    mesh(new T3.SphereGeometry(RT, 48, 32), mat(CT, { transparent: true, opacity: .38, depthWrite: false, roughness: .3 }), 0, YA, 0, gT).renderOrder = 2;
    const e = new T3.SphereGeometry(.022, 12, 10), em = mat(0xf3f1a8, { emissive: 0xbdb84a, emissiveIntensity: .5 });
    for (let i = 0; i < 40; i++) {     // phân bố đều trong khối cầu, cố định
      const y = 1 - 2 * (i + .5) / 40, r = RT * .93 * Math.cbrt(((i * 17) % 40 + .5) / 40), a = i * 2.39996, w = Math.sqrt(1 - y * y);
      mesh(e, em, r * w * Math.cos(a), YA + r * y, r * w * Math.sin(a), gT);
    }
    put(label('Thomson: điện dương dàn đều', .095, '#ffb3d1'), 0, 1.66, 0, gT);
  }
  const nuc = mesh(new T3.SphereGeometry(1, 24, 18), mat(0xff5533, { emissive: 0xff3311, emissiveIntensity: .6 }), 0, YA, 0, gR);
  {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,170,90,.8)'); r.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    put(new T3.Sprite(new T3.SpriteMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false })), 0, YA, 0, gR).scale.set(.26, .26, 1);
    put(label('Rutherford: hạt nhân rất nhỏ', .095, '#a5e2fb'), 0, 1.66, 0, gR);
  }
  let subT = null, subR = null, fanT = null, fanR = null, hiT = null, hiR = null, runners = [];
  const dotGeo = new T3.SphereGeometry(.016, 10, 8);
  const drop = g => { if (!g) return; g.parent.remove(g); g.traverse(o => { if (o.isMesh && o.geometry !== dotGeo) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); };

  function thomsonPath(b, s) {           // b tính bằng fm, vẽ theo tỉ lệ cả nguyên tử
    const z = b / s.R * RT, a = P.thomsonAngle(Math.abs(b), s.D, s.R) * Math.sign(b);
    return [[-.8, z], [0, z], [.8 * Math.cos(a), z + .8 * Math.sin(a)]];
  }
  const orbitPath = (b, s) => P.orbit(b, s.D, CLIP).map(p => [p[0] * FM, p[1] * FM]);
  // pts nằm trong mặt phẳng chứa trục chùm hạt; psi là góc quay mặt phẳng đó quanh trục
  function tube(parent, pts, psi, color, r, op, ph, hi) {
    const cy = Math.sin(psi), cz = Math.cos(psi), v = pts.map(p => new T3.Vector3(p[0], YA + p[1] * cy, p[1] * cz)), path = new T3.CurvePath();
    for (let i = 1; i < v.length; i++) path.add(new T3.LineCurve3(v[i - 1], v[i]));
    const run = path.getSpacedPoints(90);
    const g = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(run), 80, r, 6), new T3.MeshBasicMaterial({ color, transparent: op < 1, opacity: op }));
    const d = new T3.Mesh(dotGeo, new T3.MeshBasicMaterial({ color: 0xffffff })); if (hi) d.scale.setScalar(1.7);
    g.add(d); parent.add(g); runners.push({ d, run, ph, hi });
  }
  const RINGS = [[0, 1], [.22, 5], [.48, 7], [.74, 9], [1, 11]], PSI = .6;      // [bán kính tương đối, số hạt]; PSI: mặt phẳng của hạt đang chọn
  const group = p => { const g = new T3.Group(); p.add(g); return g; };
  function setFan(s) {
    drop(fanT); drop(fanR); fanT = group(gT); fanR = group(gR); runners = runners.filter(r => r.hi);
    // Chùm hạt có tiết diện tròn: các vòng đồng tâm quanh trục, mỗi vòng cùng một tham số va chạm
    let n = 0;
    RINGS.forEach(([f, count], k) => {
      const pT = thomsonPath(f * .92 * s.R, s), pR = orbitPath(f * 115 || .01, s);
      for (let i = 0; i < count; i++) { const psi = (i + k * .5) / count * 2 * Math.PI, ph = (n++ * .618) % 1; tube(fanT, pT, psi, CT, .004, .75, ph); tube(fanR, pR, psi, CR, .004, .65, ph); }
    });
    nuc.scale.setScalar(Math.max(.02, s.Rn * FM));
    drop(subT); drop(subR); drop(foilLabel);
    subT = put(label('Cả nguyên tử, rộng ' + (Math.round(2 * s.R / 1000) * 1000).toLocaleString('vi-VN') + ' fm', .075), 0, .1, .84, gT);
    subR = put(label('Phóng to quanh hạt nhân, rộng ' + 2 * CLIP + ' fm', .075), 0, .1, .84, gR);
    foilLabel = put(label('Lá ' + s.m.name.toLowerCase(), .085), 0, .76, 0);
    foil.material.color.set(s.m.color); foil.material.emissive.set(s.m.color);
  }
  function setB(b, s) {
    drop(hiT); drop(hiR); hiT = group(gT); hiR = group(gR); runners = runners.filter(r => !r.hi);
    tube(hiT, thomsonPath(b, s), PSI, 0xffd23f, .011, 1, 0, true); tube(hiR, orbitPath(b || .01, s), PSI, 0xffd23f, .011, 1, 0, true);
  }
  function setModel(m) { gT.visible = m === 'T'; gR.visible = m === 'R'; }   // mỗi lần chỉ hiện một mô hình
  let clock = 0;
  function stepAtoms(dt) {
    clock += dt;
    for (const r of runners) r.d.position.copy(r.run[Math.floor(((clock * .38 + r.ph) % 1) * r.run.length)]);
  }

  window.Scene3D = {
    stage, lab, atoms, shoot, setFan, setB, setModel,
    labelZoom(k) { zoom = k; stage.traverse(o => { const z = o.userData.size; if (z) o.scale.set(z[0] * k, z[1] * k, 1); }); },
    showPaths(on) { segs.visible = balls.visible = on; },      // tắt thì chỉ còn chớp sáng trên màn
    setScope(deg) { scope.rotation.y = -deg * DEG; },
    show(v) { lab.visible = v === 'lab'; atoms.visible = v === 'atom'; },
    step(dt) { if (lab.visible) stepTracks(dt); else stepAtoms(dt); }
  };
})();
