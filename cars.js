// Park «Энергия воды» — cars for both versions of the site (real.html: three 0.169, index.html: three 0.128).
// Faceted low-poly vehicles (generic shapes, no real makes or logos): pickup, muscle coupe, wedge sports car, sedan,
// taxi, police car, city bus and box truck. Bodies are chamfered extrusions with flat shading; wheels are separate
// instances so they can spin. Traffic: cars keep their distance, stop at the red light of the entrance zebra and give
// way at the street crossing. Usage: const PC = ParkCars(THREE, { M }); PC.fleet(list, parent).sync(); PC.traffic({...}).
window.ParkCars = function (THREE, opt) {
  const M = opt.M;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // ---------- geometry helpers (everything non-indexed, position + normal; merged by plain concatenation) ----------
  const NI = geo => { const g = geo.index ? geo.toNonIndexed() : geo; if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); return g; };
  const merge = list => { let n = 0; list.forEach(g => n += g.attributes.position.count);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
    list.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere(); return g; };
  const B = 0.045; // chamfer
  const shape = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const xt = (pts, w, b = B) => NI(new THREE.ExtrudeGeometry(shape(pts), { depth: w - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1 }).translate(0, 0, -(w - 2 * b) / 2));
  const box = (sx, sy, sz, x, y, z) => NI(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z));
  const cylX = (r, h, x, y, z, n = 14) => NI(new THREE.CylinderGeometry(r, r, h, n).rotateZ(Math.PI / 2).translate(x, y, z));
  const cylZ = (r, h, z, n = 12) => NI(new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2).translate(0, 0, z));
  // a thin slab lying on the profile line a→b (outward normal = (dy, −dx)), lifted over the chamfer
  const slab = ([ax, ay], [bx, by], width, z = 0, th = 0.02, lift = B + 0.008, inset = 0.05) => { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    const a = V(ax + dx / l * inset + nx * lift, ay + dy / l * inset + ny * lift, z), b = V(bx - dx / l * inset + nx * lift, by - dy / l * inset + ny * lift, z), d = b.clone().sub(a);
    const g = new THREE.BoxGeometry(th, d.length(), width); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return NI(g); };

  // ---------- vehicle types (x forward, y up, z to the right; half length L, width W, wheel radius wr, axles ax) ----------
  const sedanT = { L: 2.3, W: 1.8, wr: 0.32, ax: [1.38, -1.38], clr: 0.22, fb: [2.32, 0.3], rb: [-2.3, 0.3], wheel: 'classic', roof: 1.43,
    top: [[-2.32, 0.6], [-2.33, 0.86], [-1.55, 0.9], [0.9, 0.86], [2.1, 0.78], [2.32, 0.62]],
    cab: [[0.95, 0.84], [0.2, 1.42], [-0.95, 1.43], [-1.6, 0.89]], cabW: 1.64, ws: [[0.88, 0.9], [0.24, 1.38]], rg: [[-0.98, 1.39], [-1.52, 0.93]],
    win: [[0.78, 0.92], [0.22, 1.36], [-0.92, 1.37], [-1.38, 0.94]], seam: [0.6, 0.48, [0.92, -0.18, -0.9]] };
  const TYPES = {
    pickup: { L: 2.6, W: 1.96, wr: 0.38, ax: [1.62, -1.62], clr: 0.38, fb: [2.62, 0.46], rb: [-2.6, 0.46], wheel: 'classic',
      top: [[-2.62, 0.78], [-0.78, 0.78], [-0.78, 1.05], [2.45, 1.08], [2.62, 1.0], [2.64, 0.5]],
      cab: [[0.62, 1.04], [0.3, 1.82], [-0.62, 1.84], [-0.8, 1.04]], cabW: 1.88, ws: [[0.58, 1.1], [0.33, 1.76]], rg: [[-0.66, 1.78], [-0.78, 1.12]],
      win: [[0.48, 1.13], [0.28, 1.73], [-0.55, 1.75], [-0.68, 1.13]], seam: [0.78, 0.5, [0.62, -0.78]] },
    muscle: { L: 2.35, W: 1.86, wr: 0.34, ax: [1.36, -1.36], clr: 0.22, fb: [2.37, 0.3], rb: [-2.33, 0.3], wheel: 'classic',
      top: [[-2.36, 0.62], [-2.38, 0.86], [-2.2, 0.9], [-1.5, 0.86], [0.6, 0.84], [2.2, 0.8], [2.4, 0.72], [2.42, 0.55]],
      cab: [[0.66, 0.82], [0.02, 1.3], [-0.8, 1.31], [-1.6, 0.85]], cabW: 1.66, ws: [[0.6, 0.88], [0.06, 1.26]], rg: [[-0.84, 1.27], [-1.5, 0.9]],
      win: [[0.5, 0.9], [0.05, 1.24], [-0.78, 1.25], [-1.3, 0.92]], seam: [0.58, 0.46, [0.62, -0.62]] },
    wedge: { L: 2.2, W: 1.98, wr: 0.35, ax: [1.3, -1.3], clr: 0.15, fb: [2.22, 0.2], rb: [-2.2, 0.22], wheel: 'sport',
      top: [[-2.22, 0.55], [-2.24, 0.82], [-1.55, 0.86], [0.55, 0.8], [2.15, 0.42], [2.26, 0.32]],
      cab: [[0.62, 0.79], [-0.3, 1.13], [-0.95, 1.13], [-1.6, 0.86]], cabW: 1.54, ws: [[0.55, 0.83], [-0.26, 1.1]], rg: [[-0.98, 1.1], [-1.5, 0.88]],
      win: [[0.42, 0.85], [-0.26, 1.08], [-0.9, 1.08], [-1.15, 0.87]], seam: [0.5, 0.46, [0.55, -0.45]] },
    sedan: sedanT,
    taxi: Object.assign({}, sedanT, { paint: '#f2c230' }),
    police: Object.assign({}, sedanT, { paint: '#f4f4f2' }),
    bus: { L: 5.5, W: 2.5, wr: 0.5, ax: [3.3, -2.6], clr: 0.42, fb: [5.52, 0.5], rb: [-5.5, 0.5], wheel: 'heavy', bus: 1,
      top: [[-5.52, 2.95], [-5.35, 3.05], [5.3, 3.05], [5.52, 2.9], [5.55, 0.55]], seam: [1.55, 2.0, []] },
    truck: { L: 3.4, W: 2.2, wr: 0.45, ax: [2.35, -1.8], clr: 0.45, fb: [3.42, 0.55], rb: [-3.4, 0.55], wheel: 'heavy',
      top: [[-3.42, 1.15], [1.5, 1.15], [1.5, 1.3], [3.25, 1.35], [3.42, 1.2], [3.44, 0.6]],
      cab: [[3.3, 1.3], [3.12, 2.55], [1.72, 2.62], [1.6, 1.3]], cabW: 2.1, ws: [[3.25, 1.45], [3.12, 2.45]],
      win: [[2.95, 1.5], [2.86, 2.4], [2.1, 2.45], [2.02, 1.5]], seam: [1.9, 0.9, [1.75]] } };
  const PAINTS = ['#f07a2a', '#8fd12f', '#2a63d8', '#f4f4f2', '#d6303b', '#f2c230', '#2aa7a0', '#e04f8a', '#1d1f22', '#3b4cc0', '#ff5a36', '#4cc3e8', '#7a1f2b', '#b9bec4', '#2f8f4e', '#9b59d0'];
  const BUS_PAINTS = ['#e8c22a', '#2a63d8', '#d6303b', '#2f8f4e', '#f4f4f2'];

  // ---------- materials ----------
  const F = o => Object.assign({ flatShading: true }, o);
  const glow = (c, e, i) => M(c, F({ roughness: 0.3, emissive: e, emissiveIntensity: i }));
  const mats = { paint: new THREE.MeshPhysicalMaterial(F({ color: '#ffffff', metalness: 0.1, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 0.55 })),
    glass: M('#1d242b', F({ roughness: 0.15, metalness: 0.3 })), tyre: M('#1c1c1e', F({ roughness: 0.9 })), rim: M('#ff7a1a', F({ roughness: 0.35, metalness: 0.3 })),
    chrome: M('#dfe2e5', F({ metalness: 0.9, roughness: 0.22 })), white: M('#f3f3ef', F({ roughness: 0.5 })), trim: M('#232528', F({ roughness: 0.6 })),
    blue: M('#1f4fb8', F({ roughness: 0.45 })), plate: M('#f1f1ec', F({ roughness: 0.5 })),
    head: glow('#f4f1e6', '#fff4d8', 0.2), tail: glow('#c0141c', '#5a0000', 0.4), amber: glow('#ff8c1a', '#7a3a00', 0.3),
    sirenR: glow('#e0242c', '#ff1010', 0.3), sirenB: glow('#2a5be0', '#1040ff', 0.3),
    shadow: new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      alphaMap: new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d'); x.filter = 'blur(7px)';
        x.fillStyle = '#fff'; x.beginPath(); if (x.roundRect) x.roundRect(16, 12, 96, 40, 14); else x.rect(16, 12, 96, 40); x.fill(); return cv; })()) }) };
  const NOSHADOW = ['plate', 'head', 'tail', 'amber', 'shadow', 'sirenR', 'sirenB'];
  let night = false;
  const setNight = on => { night = on; mats.head.emissiveIntensity = on ? 2.2 : 0.2; mats.tail.emissiveIntensity = on ? 1.6 : 0.4; mats.amber.emissiveIntensity = on ? 0.8 : 0.3; };

  // ---------- one wheel at the origin, outer face towards +z ----------
  const wheelKit = (wr, tw, style) => { const k = { tyre: [cylZ(wr, tw, 0)], rim: [], chrome: [], white: [], trim: [] }, o = tw / 2;
    if (style === 'sport') { k.rim.push(NI(new THREE.TorusGeometry(wr * 0.62, 0.03, 4, 16).translate(0, 0, o)), cylZ(wr * 0.14, 0.05, o, 8));
      for (let j = 0; j < 5; j++) k.rim.push(NI(new THREE.BoxGeometry(0.06, wr * 0.55, 0.03).translate(0, wr * 0.32, 0).rotateZ(j / 5 * Math.PI * 2).translate(0, 0, o))); }
    else if (style === 'heavy') { k.trim.push(cylZ(wr * 0.62, 0.02, o + 0.002)); k.chrome.push(cylZ(wr * 0.3, 0.08, o, 10));
      for (let j = 0; j < 8; j++) k.chrome.push(NI(new THREE.BoxGeometry(0.04, 0.04, 0.03).translate(wr * 0.42, 0, o).rotateZ(j / 8 * Math.PI * 2))); }
    else { k.chrome.push(cylZ(wr * 0.6, 0.02, o + 0.002), cylZ(wr * 0.26, 0.07, o, 10)); k.white.push(NI(new THREE.TorusGeometry(wr * 0.8, 0.014, 3, 24).translate(0, 0, o + 0.004)));
      for (let j = 0; j < 4; j++) k.trim.push(NI(new THREE.BoxGeometry(0.03, 0.03, 0.02).translate(wr * 0.4, 0, o + 0.012).rotateZ(j / 4 * Math.PI * 2))); } // lug nuts show the spin
    return k; };

  // ---------- body kit for one type ----------
  const cache = {};
  const kit = type => { if (cache[type]) return cache[type];
    const t = TYPES[type], { L, W, wr, clr } = t, R = wr + 0.12, k = {};
    const add = (m, ...g) => (k[m] = k[m] || []).push(...g);
    const P = [t.fb]; t.ax.forEach(cx => { const a0 = Math.asin(Math.max(-1, (clr - wr) / R)); for (let i = 0; i <= 7; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 7; P.push([cx + R * Math.cos(a), wr + R * Math.sin(a)]); } });
    P.push(t.rb, ...t.top); add('paint', xt(P, W));
    if (t.cab) { add('paint', xt(t.cab, t.cabW)); add('glass', xt(t.win, t.cabW + 0.02, 0), slab(t.ws[0], t.ws[1], t.cabW - 0.22));
      if (t.rg) add('glass', slab(t.rg[0], t.rg[1], t.cabW - 0.36));
      [-0.18, 0.18].forEach(z => add('trim', slab(t.ws[0], [t.ws[0][0] - (t.ws[0][0] - t.ws[1][0]) * 0.18, t.ws[0][1] + (t.ws[1][1] - t.ws[0][1]) * 0.18], 0.025, z - 0.2, 0.015, B + 0.03, 0.02))); }
    const tw = type === 'wedge' ? 0.28 : t.wheel === 'heavy' ? 0.32 : 0.24, wheels = [];
    t.ax.forEach(x => { [-1, 1].forEach(s => wheels.push([x, wr, s * (W / 2 - tw / 2 - 0.01), s])); add('trim', box(2 * R * 0.9, R * 0.85, W - 0.3, x, wr + R * 0.42, 0)); });
    const between = (y, h, mat, d = W + 0.012) => { const xs = [t.fb[0] - 0.1, ...t.ax.flatMap(x => [x + R + 0.02, x - R - 0.02]), t.rb[0] + 0.1];
      for (let i = 0; i < xs.length; i += 2) if (xs[i] - xs[i + 1] > 0.2) add(mat, box(xs[i] - xs[i + 1], h, d, (xs[i] + xs[i + 1]) / 2, y, 0)); };
    const mirror = (x, y, cw) => [-1, 1].forEach(s => add('chrome', box(0.05, 0.1, 0.15, x, y + 0.1, s * (cw / 2 + 0.12)), box(0.03, 0.03, 0.12, x, y + 0.06, s * (cw / 2 + 0.05))));
    [-1, 1].forEach(s => { t.seam[2].forEach(x => add('trim', box(0.014, t.seam[1], 0.006, x, t.seam[0], s * (W / 2 + 0.004))));
      if (!t.bus) add('chrome', cylX(0.035, 0.2, -L - 0.03, clr + 0.07, s * 0.42, 8)); });
    if (type === 'pickup') {
      [-1, 1].forEach(s => add('paint', box(1.82, 0.32, 0.08, -1.69, 0.92 + B, s * (W / 2 - 0.04))));
      add('paint', box(0.08, 0.32, W - 0.04, -2.6, 0.92 + B, 0)); add('trim', box(1.76, 0.02, W - 0.2, -1.69, 0.8 + B, 0));
      between(0.74, 0.26, 'white'); between(0.88, 0.025, 'chrome', W + 0.02); between(0.6, 0.025, 'chrome', W + 0.02);
      add('chrome', box(0.05, 0.42, W - 0.12, L + 0.05, 0.8, 0), box(0.14, 0.17, W + 0.06, L + 0.09, 0.5, 0), box(0.14, 0.17, W + 0.06, -L - 0.07, 0.52, 0));
      add('trim', box(0.05, 0.3, W - 0.72, L + 0.07, 0.8, 0)); for (let j = -3; j <= 3; j++) add('chrome', box(0.03, 0.28, 0.015, L + 0.1, 0.8, j * 0.14));
      [-1, 1].forEach(s => { add('head', cylX(0.1, 0.05, L + 0.09, 0.81, s * 0.7)); add('amber', box(0.03, 0.06, 0.18, L + 0.17, 0.5, s * 0.6));
        add('tail', box(0.05, 0.22, 0.12, -L - 0.02, 0.86, s * (W / 2 - 0.08))); add('chrome', box(1.82, 0.025, 0.11, -1.69, 1.14, s * (W / 2 - 0.04))); });
      add('plate', box(0.02, 0.11, 0.5, L + 0.17, 0.5, 0), box(0.02, 0.11, 0.5, -L - 0.15, 0.52, 0)); mirror(0.45, 1.12, t.cabW); }
    if (type === 'muscle') {
      [-0.17, 0.17].forEach(z => add('white', slab([2.2, 0.8], [0.6, 0.84], 0.2, z), slab([0.02, 1.3], [-0.8, 1.31], 0.2, z), slab([-1.5, 0.86], [-2.2, 0.9], 0.2, z)));
      add('trim', box(0.04, 0.24, W - 0.28, L + 0.09, 0.63, 0), box(0.55, 0.07, 0.12, 1.3, 0.86 + B, 0));
      add('chrome', box(0.1, 0.07, W + 0.02, L + 0.1, 0.37, 0), box(0.1, 0.07, W + 0.02, -L - 0.06, 0.52, 0));
      [-1, 1].forEach(s => { add('head', cylX(0.085, 0.05, L + 0.11, 0.64, s * 0.7)); add('amber', box(0.03, 0.05, 0.12, L + 0.16, 0.37, s * 0.45));
        [0.22, 0.58].forEach(z => add('tail', box(0.03, 0.08, 0.3, -L - 0.07, 0.74, s * z)));
        for (let j = 0; j < 3; j++) add('trim', box(0.03, 0.1, 0.01, -1.05 - j * 0.06, 0.62, s * (W / 2 + 0.003))); });
      add('plate', box(0.02, 0.11, 0.5, L + 0.12, 0.27, 0), box(0.02, 0.11, 0.5, -L - 0.08, 0.66, 0)); mirror(0.5, 0.86, t.cabW); }
    if (type === 'wedge') {
      add('trim', xt([[-0.5, 0.4], [-1.2, 0.78], [-1.25, 0.4]], W + 0.016, 0), box(0.04, 0.1, W - 0.4, L + 0.07, 0.27, 0), box(0.04, 0.12, W - 0.5, -L - 0.06, 0.45, 0));
      between(clr + 0.1, 0.07, 'trim', W + 0.014);
      [-1, 1].forEach(s => { add('head', slab([2.12, 0.44], [1.8, 0.52], 0.32, s * 0.62, 0.03)); add('tail', box(0.03, 0.06, 0.5, -L - 0.07, 0.72, s * 0.55));
        add('paint', box(0.1, 0.24, 0.06, -1.98, 1.0, s * 0.62)); add('trim', slab([1.45, 0.586], [1.1, 0.669], 0.26, s * 0.38, 0.012)); });
      add('paint', box(0.38, 0.045, W - 0.08, -2.0, 1.14, 0)); add('plate', box(0.02, 0.1, 0.48, -L - 0.07, 0.3, 0)); mirror(0.38, 0.84, t.cabW); }
    if (t === sedanT || type === 'taxi' || type === 'police') {
      add('paint', box(0.09, 0.44, t.cabW + 0.03, -0.18, 1.15, 0));
      add('trim', box(0.04, 0.12, W - 0.8, L + 0.07, 0.58, 0)); add('chrome', box(0.03, 0.02, W - 0.8, L + 0.09, 0.65, 0), box(0.06, 0.05, W - 0.2, L + 0.06, 0.36, 0));
      [-1, 1].forEach(s => { add('head', box(0.04, 0.09, 0.32, L + 0.06, 0.6, s * 0.62)); add('tail', box(0.04, 0.1, 0.36, -L - 0.07, 0.74, s * 0.58));
        add('amber', box(0.03, 0.04, 0.1, L + 0.08, 0.45, s * 0.7)); });
      add('plate', box(0.02, 0.11, 0.5, L + 0.08, 0.42, 0), box(0.02, 0.11, 0.5, -L - 0.07, 0.55, 0)); mirror(0.82, 0.88, t.cabW);
      if (type === 'sedan') add('chrome', box(1.9, 0.02, W + 0.01, -0.3, 0.72, 0)); }
    if (type === 'taxi') { add('head', box(0.36, 0.13, 0.55, -0.35, t.roof + B + 0.07, 0));                                       // roof sign (lit at night)
      for (let i = 0; i < 10; i += 2) add('trim', box(0.105, 0.09, W + 0.012, -1.2 + i * 0.21, 0.66, 0), box(0.105, 0.09, W + 0.012, -1.2 + (i + 1) * 0.21, 0.57, 0)); }
    if (type === 'police') { between(0.6, 0.2, 'blue'); add('trim', box(0.25, 0.06, 1.1, -0.35, t.roof + B + 0.03, 0));
      add('sirenR', box(0.22, 0.09, 0.45, -0.35, t.roof + B + 0.1, -0.28)); add('sirenB', box(0.22, 0.09, 0.45, -0.35, t.roof + B + 0.1, 0.28)); }
    if (type === 'bus') { add('glass', box(9.6, 1.05, W + 0.02, -0.25, 2.25, 0), box(0.03, 1.6, W - 0.16, L + 0.07, 1.95, 0), box(0.03, 0.8, W - 0.4, -L - 0.07, 2.4, 0));
      add('glass', box(0.9, 1.9, 0.02, 4.55, 1.5, W / 2 + 0.04), box(1.2, 1.9, 0.02, 0.3, 1.5, W / 2 + 0.04));                     // doors on the kerb side
      [4.1, 5.0, -0.3, 0.9].forEach(x => add('trim', box(0.05, 1.95, 0.02, x, 1.5, W / 2 + 0.045)));
      for (let x = -4.8; x < 4; x += 1.3) add('trim', box(0.06, 1.05, W + 0.03, x, 2.25, 0));                                       // window pillars
      between(1.3, 0.18, 'white'); add('head', box(0.03, 0.25, W - 0.7, L + 0.08, 2.82, 0));                                       // route sign
      add('trim', box(0.12, 0.25, W + 0.04, L + 0.05, 0.6, 0), box(0.12, 0.25, W + 0.04, -L - 0.05, 0.6, 0), box(2.4, 0.25, 1.6, -0.5, 3.05 + B + 0.12, 0));
      [-1, 1].forEach(s => { add('head', box(0.04, 0.16, 0.36, L + 0.08, 0.85, s * 0.9)); add('tail', box(0.04, 0.4, 0.14, -L - 0.08, 0.95, s * 1.05));
        add('trim', box(0.05, 0.35, 0.05, L - 0.05, 2.45, s * (W / 2 + 0.22)), box(0.3, 0.04, 0.04, L - 0.18, 2.62, s * (W / 2 + 0.1))); });
      add('plate', box(0.02, 0.11, 0.5, L + 0.12, 0.6, 0), box(0.02, 0.11, 0.5, -L - 0.12, 0.6, 0)); }
    if (type === 'truck') { add('white', box(4.75, 2.35, W + 0.04, -0.93, 1.15 + B + 1.175, 0)); add('trim', box(0.02, 2.2, 0.03, -3.32, 2.37, 0));
      add('trim', box(0.05, 0.3, W - 0.5, L + 0.07, 0.95, 0)); add('chrome', box(0.14, 0.18, W + 0.06, L + 0.09, 0.6, 0));
      [-1, 1].forEach(s => { add('head', box(0.04, 0.12, 0.3, L + 0.06, 0.95, s * 0.8)); add('tail', box(0.04, 0.2, 0.14, -L - 0.05, 0.85, s * 0.95)); });
      add('plate', box(0.02, 0.11, 0.5, L + 0.17, 0.6, 0), box(0.02, 0.11, 0.5, -L - 0.05, 0.6, 0)); mirror(3.0, 1.65, t.cabW); }
    const parts = {}; Object.entries(k).forEach(([m, a]) => parts[m] = merge(a));
    parts.shadow = new THREE.PlaneGeometry(2 * L + 0.7, W + 0.6).rotateX(-Math.PI / 2).translate(0, 0.012, 0).toNonIndexed(); // keeps its uv
    const wk = wheelKit(wr, tw, t.wheel), wheel = {}; Object.entries(wk).forEach(([m, a]) => { if (a.length) wheel[m] = merge(a); });
    return (cache[type] = { parts, wheel, wheels, L, W, wr }); };

  // ---------- a fleet: InstancedMeshes per type × material; cars are { t, c, m (Matrix4), spin } ----------
  const fleet = (list, parent, dynamic) => { const groups = {}, col = new THREE.Color(), tmp = new THREE.Matrix4(), rz = new THREE.Matrix4();
    list.forEach(c => (groups[c.t] = groups[c.t] || []).push(c));
    const sets = Object.entries(groups).map(([t, cars]) => { const K = kit(t), meshes = [], wm = [];
      const mk = (geo, mat, n, shadow) => { const im = new THREE.InstancedMesh(geo, mats[mat], n); im.castShadow = shadow; im.receiveShadow = !NOSHADOW.includes(mat);
        if (dynamic) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } parent.add(im); return im; };
      Object.entries(K.parts).forEach(([m, geo]) => { const im = mk(geo, m, cars.length, !NOSHADOW.includes(m));
        if (m === 'paint') cars.forEach((c, i) => im.setColorAt(i, col.set(c.c))); meshes.push(im); });
      Object.entries(K.wheel).forEach(([m, geo]) => wm.push(mk(geo, m, cars.length * K.wheels.length, m === 'tyre')));
      const place = K.wheels.map(([x, y, z, s]) => [new THREE.Matrix4().makeTranslation(x, y, z), s < 0 ? new THREE.Matrix4().makeRotationY(Math.PI) : new THREE.Matrix4()]);
      return { cars, meshes, wm, place }; });
    const sync = () => sets.forEach(({ cars, meshes, wm, place }) => {
      cars.forEach((c, i) => { meshes.forEach(im => im.setMatrixAt(i, c.m));
        place.forEach(([T, flip], j) => { tmp.copy(c.m).multiply(T).multiply(rz.makeRotationZ(-(c.spin || 0))).multiply(flip); wm.forEach(im => im.setMatrixAt(i * place.length + j, tmp)); }); });
      meshes.concat(wm).forEach(im => im.instanceMatrix.needsUpdate = true); });
    return { sync }; };

  // pick a type / colour for a car
  const paintFor = (t, r) => TYPES[t].paint || (t === 'bus' ? BUS_PAINTS : PAINTS)[Math.floor(r() * (t === 'bus' ? BUS_PAINTS : PAINTS).length)];
  const PARK_MIX = ['sedan', 'sedan', 'pickup', 'muscle', 'wedge', 'taxi', 'sedan', 'pickup'];
  const ROAD_MIX = ['sedan', 'sedan', 'sedan', 'pickup', 'pickup', 'muscle', 'wedge', 'taxi', 'taxi', 'police', 'bus', 'truck', 'truck'];

  // ---------- street traffic ----------
  // streets: [[p1, p2, width]], bridge[si] = { d0, d1, ramp, deckH } (optional), zebra = { si, d } (optional), parent: Object3D.
  // Cars follow the car ahead (smooth braking), stop at red lights: the pedestrian light at the entrance zebra and the
  // two-phase lights where the streets cross.
  const traffic = ({ streets, bridge = [], zebra = null, parent, seed = 5 }) => {
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const lanes = [], cars = [], geom = streets.map(([p1, p2, w]) => { const L = Math.hypot(p2.x - p1.x, p2.z - p1.z); return { p1, L, ux: (p2.x - p1.x) / L, uz: (p2.z - p1.z) / L, w }; });
    geom.forEach(({ p1, L, ux, uz, w }, si) => {
      (w >= 12 ? [[1, 1.7], [1, 4.8], [-1, 1.7], [-1, 4.8]] : [[1, 2.2], [-1, 2.2]]).forEach(([dir, off]) => {
        const lane = { si, p1, ux, uz, L, dir, off, cars: [] }; lanes.push(lane);
        const n = Math.round(L / 62);
        for (let i = 0; i < n; i++) { let t = ROAD_MIX[Math.floor(r() * ROAD_MIX.length)]; if (t === 'bus' && off > 3) t = 'sedan';      // buses keep to the kerb lane
          const K = kit(t), v0 = (t === 'bus' || t === 'truck' ? 9 : off > 3 ? 13 : 10.5) + r() * 2;
          const c = { lane, t, c: paintFor(t, r), m: new THREE.Matrix4(), spin: r() * 6, s: (i + r() * 0.5) / n * L, v: v0, v0, len: 2 * K.L + 0.4, wr: K.wr, px: 0, pz: 0 };
          lane.cars.push(c); cars.push(c); } }); });
    // ----- traffic lights -----
    const housing = M('#1e2124', { roughness: 0.6 }), lampM = c => M(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.05 });
    const signals = []; // { si, d, back, state() → 'g' | 'y' | 'r', m: {r, y, g} }
    const addSignal = (si, d, back, state) => { const m = { r: lampM('#ff2a2a'), y: lampM('#ffb020'), g: lampM('#2aff6a') }, { p1, ux, uz, w } = geom[si];
      [1, -1].forEach(dir => { const dd = d - dir * back, o = dir * (w / 2 + 0.7), g = new THREE.Group();
        g.position.set(p1.x + ux * dd - uz * o, 0, p1.z + uz * dd + ux * o); g.rotation.y = Math.atan2(-uz, ux); parent.add(g);
        const P = (geo, mat, x, y) => { const mm = new THREE.Mesh(geo, mat); mm.position.set(x, y, 0); mm.castShadow = true; g.add(mm); };
        P(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 8), housing, 0, 1.6); P(new THREE.BoxGeometry(0.26, 0.95, 0.32), housing, 0, 3.25);
        [['r', 3.55], ['y', 3.25], ['g', 2.95]].forEach(([k, y]) => [-0.13, 0.13].forEach(x => P(new THREE.SphereGeometry(0.1, 12, 8), m[k], x, y))); });
      signals.push({ si, d, back, state, m }); };
    let clock = 0;
    if (zebra) { const C = 32; addSignal(zebra.si, zebra.d, 5, () => { const p = clock % C; return p < 21 ? 'g' : p < 24 ? 'y' : 'r'; }); }
    // crossing of the two streets (if their centre lines meet inside both segments): street 1 — 18 s, street 0 — 10 s, 2 s all-red
    if (geom.length > 1) { const a = geom[0], b = geom[1], den = a.ux * b.uz - a.uz * b.ux;
      if (Math.abs(den) > 1e-6) { const dx = b.p1.x - a.p1.x, dz = b.p1.z - a.p1.z, ta = (dx * b.uz - dz * b.ux) / den, tb = (dx * a.uz - dz * a.ux) / den;
        if (ta > 0 && ta < a.L && tb > 0 && tb < b.L) { const C = 38;
          addSignal(1, tb, a.w / 2 + 3, () => { const p = clock % C; return p < 18 ? 'g' : p < 21 ? 'y' : 'r'; });
          addSignal(0, ta, b.w / 2 + 3, () => { const p = clock % C; return p < 23 || p >= 36 ? 'r' : p < 33 ? 'g' : 'y'; }); } } }
    const lift = (si, d) => { const b = bridge[si]; if (!b || d < b.d0 || d > b.d1) return [0, 0];
      if (d < b.d0 + b.ramp) return [b.deckH * (d - b.d0) / b.ramp, Math.atan2(b.deckH, b.ramp)];
      if (d > b.d1 - b.ramp) return [b.deckH * (b.d1 - d) / b.ramp, -Math.atan2(b.deckH, b.ramp)]; return [b.deckH, 0]; };
    const e = new THREE.Euler(), q = new THREE.Quaternion(), pos = V(0, 0, 0), one = V(1, 1, 1);
    const place = c => { const l = c.lane, d = l.dir > 0 ? c.s : l.L - c.s, fx = l.dir * l.ux, fz = l.dir * l.uz, [h, sl] = lift(l.si, d);
      c.px = l.p1.x + l.ux * d - fz * l.off; c.pz = l.p1.z + l.uz * d + fx * l.off;
      pos.set(c.px, 0.05 + h * (1 + 0.06 / 1.7), c.pz); c.m.compose(pos, q.setFromEuler(e.set(0, Math.atan2(-fz, fx), l.dir * sl, 'YZX')), one); };
    const progress = (l, d) => l.dir > 0 ? d : l.L - d;
    const ahead = (from, to, L) => (to - from + L) % L;                    // distance along the lane, wrapping
    const fl = fleet(cars, parent, true);
    cars.forEach(place); fl.sync();
    const upd = dt => { if (!dt) return; clock += dt;
      signals.forEach(sg => { sg.now = sg.state(); ['r', 'y', 'g'].forEach(k => sg.m[k].emissiveIntensity = sg.now === k ? 3 : 0.05); });
      const blink = Math.floor(clock * 3) % 2; mats.sirenR.emissiveIntensity = blink ? 3 : 0.2; mats.sirenB.emissiveIntensity = blink ? 0.2 : 3;
      lanes.forEach(l => { const list = l.cars; list.sort((a, b) => a.s - b.s);
        const stops = signals.filter(sg => sg.si === l.si && sg.now !== 'g').map(sg => ({ at: progress(l, sg.d) - sg.back, y: sg.now === 'y' }));
        list.forEach((c, i) => { const front = c.s + c.len / 2; let gap = 1e9;
          if (list.length > 1) { const n = list[(i + 1) % list.length]; gap = ahead(c.s, n.s, l.L) - (n.len + c.len) / 2; }
          stops.forEach(st => { const dz = ahead(front, st.at, l.L); if (dz < 60 && !(st.y && dz < 12)) gap = Math.min(gap, dz); });
          const vt = Math.min(c.v0, Math.sqrt(Math.max(0, 2 * 3.2 * (gap - 2.2))));
          c.v = Math.max(0, c.v + Math.max(-7 * dt, Math.min(2.2 * dt, vt - c.v)));
          c.s = (c.s + c.v * dt) % l.L; c.spin += c.v * dt / c.wr; place(c); }); });
      fl.sync(); };
    upd.info = () => ({ clock: +clock.toFixed(1), lights: signals.map(sg => sg.now), stopped: cars.filter(c => c.v < 0.3).length, cars: cars.length });
    return upd; };


  return { TYPES, kit, mats, fleet, traffic, setNight, paintFor, PARK_MIX, ROAD_MIX };
};
