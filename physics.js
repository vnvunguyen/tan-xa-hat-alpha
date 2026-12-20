/* Vật lí tán xạ hạt alpha — không phụ thuộc giao diện, chạy được cả trong trình duyệt lẫn Node.
   Đơn vị: góc tính bằng radian, độ dài femtômét (fm), năng lượng MeV, trừ khi ghi khác. */
(function (root) {
  const KE2 = 1.43996;            // e²/(4πε0), MeV·fm
  const DEG = Math.PI / 180;

  // n: mật độ nguyên tử (1/m³)
  const METALS = {
    Au: { name: 'Vàng',   Z: 79, A: 197, n: 5.90e28, color: 0xe2b33c },
    Pt: { name: 'Bạch kim', Z: 78, A: 195, n: 6.62e28, color: 0xcfd3d4 },
    Ag: { name: 'Bạc',    Z: 47, A: 108, n: 5.86e28, color: 0xdfe4e6 },
    Cu: { name: 'Đồng',   Z: 29, A: 64,  n: 8.49e28, color: 0xc77746 },
    Al: { name: 'Nhôm',   Z: 13, A: 27,  n: 6.03e28, color: 0xb4bcc0 }
  };

  // <x²> của góc lệch Thomson theo đơn vị (D/R)², lấy trung bình trên tiết diện nguyên tử.
  // Góc lệch của quả cầu tích điện đều: θ(b) = (D/b)·[1 − (1 − b²/R²)^{3/2}]
  const THOMSON_MS = (() => {
    const N = 20000; let s = 0;
    for (let i = 0; i < N; i++) {
      const x = (i + .5) / N, q = 1 - Math.pow(1 - x * x, 1.5);
      s += 2 * q * q / x / N;
    }
    return s;
  })();

  /* Gom mọi đại lượng suy ra từ điều kiện thí nghiệm.
     metal: khoá trong METALS, E: MeV, t: bề dày lá kim loại (µm) */
  function setup(metal, E, t) {
    const m = METALS[metal];
    const D = 2 * m.Z * KE2 / E;                       // khoảng cách gần nhất khi va chạm trực diện
    const nt = m.n * t * 1e-6;                         // số nguyên tử trên 1 m²
    const K = Math.PI * nt * Math.pow(D / 2 * 1e-15, 2);  // P(>θ) = K·cot²(θ/2)
    const R = Math.cbrt(3 / (4 * Math.PI * m.n)) * 1e15;  // bán kính nguyên tử, fm
    const layers = nt * Math.PI * Math.pow(R * 1e-15, 2); // số nguyên tử trung bình mà hạt xuyên qua
    const th1 = D / R * Math.sqrt(THOMSON_MS);         // lệch căn quân phương qua 1 nguyên tử Thomson
    const thT = th1 * Math.sqrt(layers);               // sau cả lá kim loại
    let thMax = 0;
    for (let i = 1; i <= 1000; i++) thMax = Math.max(thMax, thomsonAngle(i / 1000 * R, D, R));
    const Rn = 1.2 * Math.cbrt(m.A);
    return { metal, m, E, t, D, K, R, layers, th1, thT, thMax, Rn, touches: D < Rn + 1.9 };
  }

  const rutherfordAngle = (b, D) => b <= 0 ? Math.PI : 2 * Math.atan(D / (2 * b));
  function thomsonAngle(b, D, R) {
    if (b <= 0 || b >= R) return 0;
    return D / b * (1 - Math.pow(1 - (b * b) / (R * R), 1.5));
  }

  // Xác suất một hạt lệch quá góc th
  function pAbove(model, s, th) {
    if (th <= 0) return 1;
    if (th >= Math.PI) return 0;
    if (model === 'T') return Math.exp(-(th * th) / (s.thT * s.thT));
    const c = 1 / Math.tan(th / 2);
    return Math.min(1, s.K * c * c);
  }
  const log10AboveT = (s, th) => -(th * th) / (s.thT * s.thT) / Math.LN10;

  // Gieo ngẫu nhiên góc lệch của một hạt
  function sample(model, s, rnd) {
    const u = 1 - (rnd || Math.random)();              // (0, 1]
    if (model === 'T') return Math.min(Math.PI, s.thT * Math.sqrt(-Math.log(u)));
    return 2 * Math.atan(Math.sqrt(s.K / u));
  }

  /* Quỹ đạo quanh một hạt nhân đứng yên: tích phân leapfrog với vận tốc ban đầu 1 theo +x.
     Trả về mảng [x, y] (fm), chỉ giữ phần nằm trong bán kính clip. */
  function orbit(b, D, clip, far) {
    let x = -(far || clip * 30), y = b, vx = 1, vy = 0;
    const a = D / 2, pts = [];
    let r = Math.hypot(x, y);
    for (let i = 0; i < 20000; i++) {
      const h = .02 * r;
      let g = a / (r * r * r);
      vx += g * x * h / 2; vy += g * y * h / 2;
      x += vx * h; y += vy * h;
      r = Math.hypot(x, y);
      g = a / (r * r * r);
      vx += g * x * h / 2; vy += g * y * h / 2;
      if (r < clip) pts.push([x, y]);
      else if (x * vx + y * vy > 0 && r > (far || clip)) break;
    }
    pts.angle = Math.atan2(vy, vx);
    return pts;
  }

  root.Physics = { KE2, DEG, METALS, THOMSON_MS, setup, rutherfordAngle, thomsonAngle, pAbove, log10AboveT, sample, orbit };
})(typeof window !== 'undefined' ? window : globalThis);
