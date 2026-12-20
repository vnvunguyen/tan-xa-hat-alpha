/* AR: (1) WebXR đặt lên mặt bàn, (2) camera + thẻ ArUco nhận bằng js-aruco. */
(function () {
  const BITS = [0, 1, 0, 0, 0, 1, 0, 1, 1, 0];                 // thẻ số 278
  const ID = parseInt(BITS.join(''), 2), WORD = ['10000', '10111', '01001', '01110'];
  function cardSVG() {
    let s = '<rect width="9" height="9" fill="#fff"/><rect x="1" y="1" width="7" height="7"/>';
    for (let r = 0; r < 5; r++) [...WORD[BITS[2 * r] * 2 + BITS[2 * r + 1]]].forEach((c, i) => { if (c === '1') s += `<rect x="${i + 2}" y="${r + 2}" width="1" height="1" fill="#fff"/>`; });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" shape-rendering="crispEdges" role="img" aria-label="Thẻ AR">${s}</svg>`;
  }
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Không tải được thư viện nhận thẻ. Kiểm tra kết nối mạng.')); document.head.append(s); });

  // Vị trí thẻ từ 4 góc ảnh (px, gốc ở góc trên trái). f: tiêu cự theo px.
  function pose(c, w, h, f) {
    const U = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]], A = [];
    c.forEach((p, i) => {
      const x = (p.x - w / 2) / f, y = -(p.y - h / 2) / f, [u, v] = U[i];
      A.push([u, v, 1, 0, 0, 0, -x * u, -x * v, x], [0, 0, 0, u, v, 1, -y * u, -y * v, y]);
    });
    for (let i = 0; i < 8; i++) {                              // khử Gauss–Jordan
      let k = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[k][i])) k = r;
      [A[i], A[k]] = [A[k], A[i]]; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (let r = 0; r < 8; r++) if (r !== i) { const m = A[r][i] / A[i][i]; for (let j = i; j < 9; j++) A[r][j] -= m * A[i][j]; }
    }
    const H = A.map((r, i) => r[8] / r[i]);
    const r1 = new THREE.Vector3(H[0], H[3], -H[6]), r2 = new THREE.Vector3(H[1], H[4], -H[7]), t = new THREE.Vector3(H[2], H[5], -1);
    t.multiplyScalar(2 / (r1.length() + r2.length()));
    r1.normalize(); const up = r1.clone().cross(r2).normalize(), z = r1.clone().cross(up).normalize();
    return { pos: t, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r1, up, z)) };
  }

  const SIZE = 800;                                            // cạnh dài ảnh đưa vào nhận thẻ
  const FOCAL = .85;                                           // tiêu cự ≈ 0,85 × cạnh dài khung hình
  const cam = { on: false, seen: -1e9, video: null, stream: null, frame: 0, warn: '' };
  let det = null; const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });

  async function startCam(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Trình duyệt chỉ cho dùng camera khi trang mở từ máy này hoặc qua https.');
    cam.video = video;
    try { cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
    catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Camera đang bị chặn. Hãy cho phép camera ở thanh địa chỉ rồi thử lại.' : e.name === 'NotFoundError' ? 'Không tìm thấy camera trên thiết bị này.' : 'Không mở được camera. Có thể ứng dụng khác đang dùng nó.'); }
    video.srcObject = cam.stream; await video.play(); cam.on = true; cam.seen = -1e9; cam.warn = '';
    if (!det) try {
      if (!window.AR) {
        window.module = {}; window.require = () => window.CV;          // bản npm viết cho Node, cần hai tên này
        await load('https://cdn.jsdelivr.net/npm/js-aruco@0.1.0/src/cv.js'); await load('https://cdn.jsdelivr.net/npm/js-aruco@0.1.0/src/aruco.js');
        delete window.module; delete window.require;
      }
      det = new AR.Detector();
    } catch (e) { cam.warn = e.message; }
  }
  function stopCam() { cam.on = false; if (cam.stream) cam.stream.getTracks().forEach(t => t.stop()); if (cam.video) cam.video.srcObject = null; }

  // Gọi mỗi khung hình; trả về tư thế mới nếu thấy thẻ
  function track(now) {
    const v = cam.video; if (!cam.on || !det || v.readyState < 2 || cam.frame++ % 2) return null;
    const k = SIZE / Math.max(v.videoWidth, v.videoHeight), w = cv.width = Math.round(v.videoWidth * k), h = cv.height = Math.round(v.videoHeight * k);
    cx.drawImage(v, 0, 0, w, h);
    const m = det.detect(cx.getImageData(0, 0, w, h)).find(m => m.id === ID); if (!m) return null;
    const p = pose(m.corners, w, h, FOCAL * SIZE); if (p) cam.seen = now;
    return p;
  }
  // Góc nhìn dọc của camera ảo để khớp video hiển thị kiểu "cover"
  function fovY(W, H) {
    const v = cam.video, s = Math.max(W / v.videoWidth, H / v.videoHeight);
    return 2 * Math.atan(H / 2 / (FOCAL * Math.max(v.videoWidth, v.videoHeight) * s)) * 180 / Math.PI;
  }

  /* Hướng quay ngang của điện thoại (radian, ngược chiều kim đồng hồ là dương), từ con quay hồi chuyển.
     Dùng cả hướng ống kính lẫn cạnh trên của máy để vẫn đúng khi máy dựng đứng hay nằm ngang. */
  const motion = { yaw: null, at: -1e9 };
  const eul = new THREE.Euler(), qd = new THREE.Quaternion(), qs = new THREE.Quaternion(), back = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), Zaxis = new THREE.Vector3(0, 0, 1);
  function onTilt(e) {
    if (e.alpha == null || e.beta == null) return;
    const k = Math.PI / 180, scr = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    qd.setFromEuler(eul.set(e.beta * k, e.alpha * k, -e.gamma * k, 'YXZ')).multiply(back).multiply(qs.setFromAxisAngle(Zaxis, -scr * k));
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(qd), u = new THREE.Vector3(0, 1, 0).applyQuaternion(qd);
    const x = f.x - u.x * f.y, z = f.z - u.z * f.y;
    motion.yaw = Math.atan2(-x, -z); motion.at = performance.now();
  }
  // iPhone đòi xin phép từ một lần bấm; máy khác nghe được ngay
  async function startMotion(fromTap) {
    const D = window.DeviceOrientationEvent; if (!D) return false;
    const listen = () => { removeEventListener('deviceorientation', onTilt); addEventListener('deviceorientation', onTilt); };
    listen();                                     // máy không đòi phép sẽ gửi dữ liệu ngay
    if (D.requestPermission) { if (!fromTap) return false; try { if (await D.requestPermission() !== 'granted') return false; } catch (e) { return false; } }
    listen();
    return true;
  }

  const xrOK = () => navigator.xr ? navigator.xr.isSessionSupported('immersive-ar').catch(() => false) : Promise.resolve(false);
  async function startXR(renderer, scene, onPlace, onEnd) {
    const ses = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: document.body } });
    ses.addEventListener('end', () => onEnd());
    renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(ses);
    const src = await ses.requestHitTestSource({ space: await ses.requestReferenceSpace('viewer') });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.1, .12, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc3f08a }));
    ring.matrixAutoUpdate = false; ring.visible = false; scene.add(ring);
    ses.addEventListener('select', () => { if (ring.visible) onPlace(new THREE.Vector3().setFromMatrixPosition(ring.matrix)); });
    ses.addEventListener('end', () => scene.remove(ring));
    return {
      end: () => ses.end(),
      frame(f, placed) {
        const hit = f.getHitTestResults(src)[0], p = hit && hit.getPose(renderer.xr.getReferenceSpace());
        ring.visible = !!p && !placed; if (p) ring.matrix.fromArray(p.transform.matrix);
        return !!p;
      }
    };
  }
  window.ARKit = { cardSVG, pose, startCam, stopCam, track, fovY, cam, xrOK, startXR, FOCAL, motion, startMotion };
})();
