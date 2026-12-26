/* ==========================================================================
   LÊN BẢNG! — Lớp hiệu ứng 3D (Three.js r149)
   Tạo cảnh WebGL cho Vòng quay vận mệnh, Bom nổ chậm, Song đấu 1v1 và
   vòng quay mini ở hero. Nếu trình duyệt không có WebGL, LB3D.supported = false
   và app.js sẽ giữ nguyên hình SVG/CSS 2D dự phòng.
   ========================================================================== */
(function () {
  'use strict';

  var LB3D = { supported: false, version: '1.0' };
  window.LB3D = LB3D;

  var T = window.THREE;
  if (!T) return;

  var glOk = false;
  try {
    var probe = document.createElement('canvas');
    glOk = !!(window.WebGLRenderingContext && (probe.getContext('webgl') || probe.getContext('experimental-webgl')));
  } catch (err) { glOk = false; }
  if (!glOk) return;

  LB3D.supported = true;

  /* ---------- tiện ích dùng chung ---------- */
  var TAU = Math.PI * 2;
  var DEG = Math.PI / 180;
  var INK = 0x1e183f;
  var CREAM = 0xfffdf8;
  var YELLOW = 0xffd23f;
  var CORAL = 0xff7a7a;
  var TEAL = 0x6fe0d3;
  var ORANGE = 0xff9f1c;
  var PURPLE = 0xb3a0ff;
  var BLUE = 0x7fd1ff;
  var PINK = 0xffa8cc;
  var GREEN = 0xa6e89b;

  var WHEEL_HEX = ['#FFD23F', '#FF8585', '#6FE0D3', '#FFB25C', '#B3A0FF', '#A6E89B', '#FFA8CC'];
  var AVATAR_HEX = ['#FFD23F', '#FF9EC4', '#7FD1FF', '#9BE290', '#FFB25C', '#B3A0FF', '#6FE0D3', '#FF8A8A'];
  var PALETTE = [YELLOW, CORAL, TEAL, ORANGE, PURPLE, GREEN, PINK, BLUE];

  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(reduceQuery && reduceQuery.matches);
  function onReduceChange(event) { reduced = event.matches; }
  if (reduceQuery) {
    if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onReduceChange);
    else if (reduceQuery.addListener) reduceQuery.addListener(onReduceChange);
  }
  LB3D.prefersReducedMotion = function () { return reduced; };

  function rand(min, max) { return min + Math.random() * (max - min); }
  function avatarHex(name) {
    var hash = 0;
    var str = String(name || '');
    for (var i = 0; i < str.length; i++) hash = (hash * 31 + str.codePointAt(i)) >>> 0;
    return AVATAR_HEX[hash % AVATAR_HEX.length];
  }
  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    var first = Array.from(parts[0])[0] || '?';
    if (parts.length === 1) return (Array.from(parts[0]).slice(0, 2).join('') || '?').toUpperCase();
    var last = Array.from(parts[parts.length - 1])[0] || '';
    return (first + last).toUpperCase();
  }
  function fontReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('800 40px "Be Vietnam Pro"'),
      document.fonts.load('400 40px "Bungee"')
    ]).catch(function () {});
  }

  /* ---------- vòng lặp render chung ---------- */
  var scenes = [];
  var lastT = 0;
  function loop(now) {
    window.requestAnimationFrame(loop);
    var dt = Math.min((now - (lastT || now)) / 1000, 0.05);
    lastT = now;
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (!s.active || !s.canvas.isConnected) continue;
      try {
        s.update(dt, now / 1000);
        s.renderer.render(s.scene, s.camera);
      } catch (err) {
        // một cảnh lỗi không được làm chết cả trang; chỉ báo lỗi một lần
        if (s._lastErr !== String(err)) { s._lastErr = String(err); console.error('LB3D scene error:', err); }
      }
    }
  }
  window.requestAnimationFrame(loop);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      scenes.forEach(function (s) { if (s.onFonts) { try { s.onFonts(); } catch (e) {} } });
    });
  }

  function addScene(scene, renderer, host, canvas, fitFn) {
    var s = {
      scene: scene, renderer: renderer, canvas: canvas, host: host,
      active: false, update: function () {},
      setActive: function (value) {
        s.active = !!value;
        if (s.active) fitFn();
      }
    };
    scenes.push(s);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { if (s.active) fitFn(); });
      ro.observe(host);
    }
    window.addEventListener('resize', function () { if (s.active) fitFn(); });
    canvas.addEventListener('webglcontextlost', function (event) {
      event.preventDefault();
      s.active = false;
      host.classList.remove('has-3d');
    });
    return s;
  }

  function baseRenderer(canvas) {
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.NoToneMapping;
    return renderer;
  }

  function makeCanvasTexture(canvas, renderer) {
    var tex = new T.CanvasTexture(canvas);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    return tex;
  }

  /* ==========================================================================
     1. VÒNG QUAY 3D (dùng cho cả hero mini-wheel và game chính)
     ========================================================================== */
  function drawWheelFace(pool) {
    var S = 1400, C = S / 2;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var g = cv.getContext('2d');

    function disc(x, y, r, fill, stroke, lw) {
      g.beginPath(); g.arc(x, y, r, 0, TAU);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
    }

    disc(C, C, 696, '#1e183f');
    disc(C, C, 680, '#fffdf8');

    var n = pool.length;
    if (!n) {
      disc(C, C, 648, '#fff2bf', '#1e183f', 10);
      return cv;
    }

    var R = 650;
    var seg = 360 / n;
    var base = n <= 8 ? 58 : n <= 12 ? 50 : n <= 16 ? 45 : n <= 24 ? 40 : n <= 32 ? 35 : n <= 45 ? 30 : 26;

    for (var i = 0; i < n; i++) {
      var ci = i % WHEEL_HEX.length;
      if (n > 1 && i === n - 1 && i % WHEEL_HEX.length === 0) ci = 2;
      var start = (-90 + i * seg) * DEG;
      var end = start + seg * DEG;
      if (n === 1) {
        disc(C, C, R, WHEEL_HEX[ci], '#1e183f', 6);
      } else {
        g.beginPath();
        g.moveTo(C, C);
        g.arc(C, C, R, start, end);
        g.closePath();
        g.fillStyle = WHEEL_HEX[ci];
        g.fill();
        g.strokeStyle = '#1e183f';
        g.lineWidth = 6;
        g.lineJoin = 'round';
        g.stroke();
      }
      var name = pool[i];
      var fs = base;
      if (name.length > 10) fs = Math.max(17, base * Math.max(0.56, 10 / name.length));
      g.save();
      g.translate(C, C);
      g.rotate((-90 + (i + 0.5) * seg) * DEG);
      g.font = '800 ' + fs.toFixed(1) + 'px "Be Vietnam Pro", "Segoe UI", sans-serif';
      g.fillStyle = '#1e183f';
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillText(name, R - 38, 0);
      g.restore();
    }

    var dots = Math.max(16, Math.min(36, Math.round(n / 2) * 2));
    for (var d = 0; d < dots; d++) {
      var a = (-90 + d * 360 / dots) * DEG;
      disc(C + 680 * Math.cos(a), C + 680 * Math.sin(a), 6.4, '#1e183f');
      disc(C + 680 * Math.cos(a), C + 680 * Math.sin(a), 3.3, '#fffdf8');
    }

    disc(C, C, 168, '#fffdf8', '#1e183f', 12);
    return cv;
  }

  function drawHubFace() {
    var S = 512, C = 256;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var g = cv.getContext('2d');
    g.fillStyle = '#1e183f'; g.fillRect(0, 0, S, S);
    g.beginPath(); g.arc(C, C, 246, 0, TAU); g.fillStyle = '#FFD23F'; g.fill();
    g.lineWidth = 24; g.strokeStyle = '#1e183f'; g.stroke();
    g.beginPath(); g.arc(C, C, 205, 0, TAU); g.lineWidth = 7; g.strokeStyle = 'rgba(30,24,63,.22)'; g.stroke();
    g.fillStyle = '#1e183f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 130px "Bungee", "Be Vietnam Pro", sans-serif';
    g.fillText('QUAY', C, 222);
    g.font = '800 62px "Be Vietnam Pro", "Segoe UI", sans-serif';
    g.fillText('đi mà!', C, 342);
    return cv;
  }

  function createWheel3D(host, compact) {
    if (!host) return null;
    var canvas = document.createElement('canvas');
    canvas.className = compact ? 'scene-canvas scene-canvas--hero' : 'scene-canvas scene-canvas--wheel';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    var renderer;
    try { renderer = baseRenderer(canvas); }
    catch (err) { canvas.remove(); return null; }

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    if (compact) {
      camera.position.set(0, 0.05, 11.3);
      camera.lookAt(0, 0.18, 0);
    } else {
      camera.position.set(0, -0.45, 12.5);
      camera.lookAt(0, 0.06, 0);
    }

    scene.add(new T.HemisphereLight(0xfff6df, 0x6a5c9e, 0.62));
    var keyLight = new T.DirectionalLight(0xffffff, 0.74);
    keyLight.position.set(-4, 6, 10);
    scene.add(keyLight);
    var coolLight = new T.DirectionalLight(0xa9dcff, 0.26);
    coolLight.position.set(5, -2, 7);
    scene.add(coolLight);
    var warmLight = new T.PointLight(0xffcf8a, 0.26, 30);
    warmLight.position.set(0, 3, 6);
    scene.add(warmLight);

    var inkMat = new T.MeshStandardMaterial({ color: INK, roughness: 0.5, metalness: 0.18 });
    var yellowMat = new T.MeshStandardMaterial({ color: YELLOW, roughness: 0.42, metalness: 0.16 });
    var coralMat = new T.MeshStandardMaterial({ color: CORAL, roughness: 0.45, metalness: 0.1 });
    var tealMat = new T.MeshStandardMaterial({ color: TEAL, roughness: 0.45, metalness: 0.1 });

    var root = new T.Group();
    scene.add(root);

    var R = 2.72;
    var wheelCenterY = compact ? -0.12 : 0.26;
    var spinGroup = new T.Group();
    spinGroup.position.y = wheelCenterY;
    root.add(spinGroup);

    // thân bánh xe có độ dày
    var body = new T.Mesh(new T.CylinderGeometry(R, R, 0.52, 96, 1, false), inkMat);
    body.rotation.x = Math.PI / 2;
    body.position.z = -0.28;
    spinGroup.add(body);

    // vành kim loại
    var rim = new T.Mesh(new T.TorusGeometry(R + 0.03, 0.14, 22, 140), new T.MeshStandardMaterial({ color: INK, roughness: 0.34, metalness: 0.42 }));
    rim.position.z = 0.02;
    spinGroup.add(rim);

    // mặt bánh xe (texture vẽ theo danh sách lớp)
    var faceMat = new T.MeshStandardMaterial({ map: null, roughness: 0.58, metalness: 0.03 });
    var face = new T.Mesh(new T.CircleGeometry(R - 0.015, 128), faceMat);
    face.position.z = 0.012;
    spinGroup.add(face);

    // bóng đèn quanh vành
    var bulbMats = [];
    var bulbGeo = new T.SphereGeometry(0.082, 14, 10);
    var BULBS = 20;
    for (var b = 0; b < BULBS; b++) {
      var ba = (b / BULBS) * TAU;
      var isGold = b % 2 === 0;
      var bm = new T.MeshStandardMaterial({
        color: isGold ? YELLOW : CREAM,
        emissive: isGold ? YELLOW : 0xfff1c9,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.1
      });
      bulbMats.push(bm);
      var bulb = new T.Mesh(bulbGeo, bm);
      bulb.position.set(Math.cos(ba) * (R + 0.03), Math.sin(ba) * (R + 0.03), 0.17);
      spinGroup.add(bulb);
    }

    // trục giữa + mặt chữ QUAY
    var hubTex = makeCanvasTexture(drawHubFace(), renderer);
    var hubBase = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.36, 48), inkMat);
    hubBase.rotation.x = Math.PI / 2;
    hubBase.position.z = 0.22;
    spinGroup.add(hubBase);
    var hubFace = new T.Mesh(new T.CircleGeometry(0.74, 64), new T.MeshStandardMaterial({ map: hubTex, roughness: 0.45, metalness: 0.05 }));
    hubFace.position.z = 0.405;
    spinGroup.add(hubFace);
    var hubRing = new T.Mesh(new T.TorusGeometry(0.75, 0.06, 16, 64), inkMat);
    hubRing.position.z = 0.415;
    spinGroup.add(hubRing);

    // mũi kim chỉ ở đỉnh
    var pointer = new T.Group();
    var pointerBaseY = wheelCenterY + R + 0.2 + 0.36;
    pointer.position.set(0, pointerBaseY, 0.62);
    root.add(pointer);
    var coneGeo = new T.ConeGeometry(0.3, 0.72, 4);
    var pointerBack = new T.Mesh(coneGeo, inkMat);
    pointerBack.rotation.z = Math.PI;
    pointerBack.rotation.y = Math.PI / 4;
    pointerBack.scale.set(1.28, 1.2, 1.0);
    pointerBack.position.z = -0.05;
    pointer.add(pointerBack);
    var pointerFront = new T.Mesh(coneGeo, new T.MeshStandardMaterial({ color: CORAL, roughness: 0.38, metalness: 0.08 }));
    pointerFront.rotation.z = Math.PI;
    pointerFront.rotation.y = Math.PI / 4;
    pointerFront.position.z = 0.04;
    pointer.add(pointerFront);
    var pointerCap = new T.Mesh(new T.SphereGeometry(0.13, 20, 14), yellowMat);
    pointerCap.position.set(0, 0.43, 0.02);
    pointer.add(pointerCap);

    // đế và trụ đỡ (chỉ bản game chính)
    if (!compact) {
      var post = new T.Mesh(new T.BoxGeometry(0.86, 1.0, 0.72), inkMat);
      post.position.set(0, -2.94, -0.3);
      root.add(post);

      var baseInk = new T.Mesh(new T.BoxGeometry(3.5, 0.6, 1.52), inkMat);
      baseInk.position.set(0, -3.52, -0.08);
      root.add(baseInk);

      var baseTop = new T.Mesh(new T.BoxGeometry(3.26, 0.42, 1.3), yellowMat);
      baseTop.position.set(0, -3.45, 0.02);
      root.add(baseTop);

      var baseStripe = new T.Mesh(new T.BoxGeometry(3.28, 0.12, 0.06), coralMat);
      baseStripe.position.set(0, -3.45, 0.69);
      root.add(baseStripe);

      var emblemBg = new T.Mesh(new T.CircleGeometry(0.19, 32), inkMat);
      emblemBg.position.set(0, -3.45, 0.69);
      root.add(emblemBg);
      var emblemDot = new T.Mesh(new T.SphereGeometry(0.055, 16, 12), yellowMat);
      emblemDot.position.set(0, -3.41, 0.74);
      root.add(emblemDot);
      var emblemBar = new T.Mesh(new T.BoxGeometry(0.075, 0.13, 0.04), yellowMat);
      emblemBar.position.set(0, -3.52, 0.74);
      root.add(emblemBar);

      var shadow = new T.Mesh(
        new T.CircleGeometry(2.5, 48),
        new T.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.15, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.set(1.0, 0.38, 1);
      shadow.position.set(0, -3.83, 0.0);
      root.add(shadow);
    }

    // đồ trang trí bay lơ lửng
    var decor = [];
    var decorDefs = compact
      ? [
          [-3.12, 2.42, -0.5, 'octa', TEAL, 0.24], [3.1, 2.05, -0.5, 'tetra', CORAL, 0.26],
          [3.18, -1.72, -0.4, 'torus', PURPLE, 0.18], [-3.12, -1.85, -0.4, 'box', YELLOW, 0.28],
          [2.55, 3.12, -0.8, 'octa', BLUE, 0.2], [-2.5, 3.05, -0.8, 'torus', PINK, 0.15],
          [-1.05, -3.12, 0.2, 'tetra', GREEN, 0.22], [1.2, -3.08, 0.2, 'box', ORANGE, 0.22]
        ]
      : [
          [-3.55, 2.85, -0.6, 'octa', TEAL, 0.26], [3.5, 2.4, -0.6, 'tetra', CORAL, 0.28],
          [3.62, -1.56, -0.4, 'torus', PURPLE, 0.2], [-3.56, -1.78, -0.5, 'box', YELLOW, 0.3],
          [2.9, 3.52, -1.0, 'octa', BLUE, 0.22], [-2.85, 3.45, -1.0, 'torus', PINK, 0.17],
          [-3.35, 0.7, -0.2, 'tetra', GREEN, 0.22], [3.38, 0.95, -0.3, 'octa', ORANGE, 0.2]
        ];
    function decorGeo(kind) {
      if (kind === 'octa') return new T.OctahedronGeometry(1, 0);
      if (kind === 'tetra') return new T.TetrahedronGeometry(1, 0);
      if (kind === 'torus') return new T.TorusGeometry(1, 0.38, 12, 28);
      return new T.BoxGeometry(1.25, 1.25, 1.25);
    }
    decorDefs.forEach(function (def, idx) {
      var mesh = new T.Mesh(
        decorGeo(def[3]),
        new T.MeshStandardMaterial({ color: def[4], roughness: 0.4, metalness: 0.12, emissive: def[4], emissiveIntensity: 0.08 })
      );
      mesh.scale.setScalar(def[5]);
      mesh.position.set(def[0], def[1], def[2]);
      mesh.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
      root.add(mesh);
      decor.push({ mesh: mesh, baseY: def[1], phase: idx * 1.37, speed: 0.9 + (idx % 3) * 0.22, spin: 0.35 + (idx % 4) * 0.12 });
    });

    // confetti 3D
    var confetti = [];
    var confGeo = new T.PlaneGeometry(0.16, 0.09);
    var confMats = PALETTE.map(function (c) { return new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }); });
    for (var ci2 = 0; ci2 < 84; ci2++) {
      var cm = new T.Mesh(confGeo, confMats[ci2 % confMats.length]);
      cm.visible = false;
      root.add(cm);
      confetti.push({ mesh: cm, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, life: 0 });
    }

    var faceTex = null;
    var currentPool = [];
    var lastW = 0, lastH = 0;

    var api = {
      canvas: canvas,
      spinGroup: spinGroup,
      rotation: 0,
      spinning: false,
      idleSpin: !!compact,
      setPool: function (pool) {
        currentPool = (pool || []).slice();
        var tex = makeCanvasTexture(drawWheelFace(currentPool), renderer);
        if (faceTex) faceTex.dispose();
        faceTex = tex;
        faceMat.map = tex;
        faceMat.needsUpdate = true;
      },
      refresh: function () { api.setPool(currentPool); },
      setRotation: function (deg) { api.rotation = Number(deg) || 0; },
      setSpinning: function (value) { api.spinning = !!value; },
      celebrate: function () {
        for (var i = 0; i < confetti.length; i++) {
          var c = confetti[i];
          c.life = rand(1.35, 2.3);
          c.mesh.position.set(rand(-1.8, 1.8), rand(1.2, 3.2), rand(0.5, 1.3));
          c.vx = rand(-2.6, 2.6);
          c.vy = rand(0.8, 2.8);
          c.vz = rand(-1.2, 1.2);
          c.rx = rand(-7, 7); c.ry = rand(-7, 7); c.rz = rand(-7, 7);
          c.mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
          c.mesh.scale.setScalar(1);
          c.mesh.visible = true;
        }
      }
    };

    function fit() {
      var w = Math.max(1, Math.round(host.clientWidth));
      var h = Math.max(1, Math.round(host.clientHeight));
      if (w !== lastW || h !== lastH) {
        lastW = w; lastH = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    }

    var renderScene = addScene(scene, renderer, host, canvas, fit);
    renderScene.camera = camera;
    renderScene.onFonts = function () { api.refresh(); };

    renderScene.update = function (dt, t) {
      if (api.idleSpin && !api.spinning && !reduced) {
        api.rotation = (api.rotation + dt * 12) % 360;
      }
      // nghiêng cả cụm một chút để thấy độ dày 3D của bánh xe
      var yawBase = compact ? 0.15 : 0.17;
      root.rotation.y = yawBase + (reduced ? 0 : Math.sin(t * 0.55) * 0.05) * (api.spinning ? 0.35 : 1);
      root.rotation.x = reduced ? 0 : Math.sin(t * 0.42 + 0.6) * 0.018;
      spinGroup.rotation.z = -api.rotation * DEG;
      var wob = (!reduced && api.spinning) ? 1 : 0;
      spinGroup.position.x = wob ? Math.sin(t * 19) * 0.01 : 0;
      spinGroup.position.y = wheelCenterY + (wob ? Math.sin(t * 23) * 0.012 : 0);

      if (!reduced) {
        pointer.rotation.z = api.spinning ? Math.sin(t * 25) * 0.11 : Math.sin(t * 2.2) * 0.03;
        pointer.position.y = pointerBaseY + (api.spinning ? Math.abs(Math.sin(t * 25)) * 0.07 : Math.sin(t * 1.8) * 0.015);
      } else {
        pointer.rotation.z = 0;
        pointer.position.y = pointerBaseY;
      }

      for (var i = 0; i < bulbMats.length; i++) {
        if (reduced) { bulbMats[i].emissiveIntensity = 0.45; continue; }
        var wave = Math.sin(t * (api.spinning ? 8.5 : 1.8) - i * 0.95) * 0.5 + 0.5;
        bulbMats[i].emissiveIntensity = api.spinning ? 0.35 + wave * 1.65 : 0.28 + wave * 0.4;
      }

      if (!reduced) {
        for (var d = 0; d < decor.length; d++) {
          var item = decor[d];
          item.mesh.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * 0.16;
          item.mesh.rotation.x += dt * item.spin;
          item.mesh.rotation.y += dt * item.spin * 0.72;
        }
      }

      for (var k = 0; k < confetti.length; k++) {
        var c = confetti[k];
        if (c.life <= 0) continue;
        c.life -= dt;
        if (c.life <= 0) { c.mesh.visible = false; continue; }
        c.vy -= 4.2 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.position.z += c.vz * dt;
        c.mesh.rotation.x += c.rx * dt;
        c.mesh.rotation.y += c.ry * dt;
        c.mesh.rotation.z += c.rz * dt;
        c.mesh.scale.setScalar(Math.min(1, c.life / 0.35));
      }
    };

    api.setActive = renderScene.setActive;
    api._scene = renderScene;
    host.classList.add('has-3d');
    return api;
  }

  LB3D.mountWheel = function (host) { return createWheel3D(host, false); };
  LB3D.mountHeroWheel = function (host) { return createWheel3D(host, true); };

  /* ==========================================================================
     2. BOM NỔ CHẬM 3D
     ========================================================================== */
  function drawBombFace() {
    var W = 1024, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');

    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#342a68');
    bg.addColorStop(0.45, '#27204f');
    bg.addColorStop(1, '#171233');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // bóng mặt trước nằm ở chính giữa bán cầu trước (u = 0.25)
    var cx = W * 0.25;

    // má hồng
    g.fillStyle = 'rgba(255, 122, 122, .42)';
    g.beginPath(); g.ellipse(cx - 88, 312, 25, 14, -0.1, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(cx + 88, 312, 25, 14, 0.1, 0, TAU); g.fill();

    // mắt
    var eyes = [[cx - 51, 238], [cx + 51, 238]];
    eyes.forEach(function (e, idx) {
      g.beginPath(); g.ellipse(e[0], e[1], 30, 37, 0, 0, TAU);
      g.fillStyle = '#fffdf8'; g.fill();
      g.lineWidth = 5; g.strokeStyle = '#1e183f'; g.stroke();
      // con ngươi
      g.beginPath(); g.arc(e[0] + (idx === 0 ? 6 : -6), e[1] + 7, 13.5, 0, TAU);
      g.fillStyle = '#1e183f'; g.fill();
      g.beginPath(); g.arc(e[0] + (idx === 0 ? 1 : -11), e[1] + 1, 5, 0, TAU);
      g.fillStyle = '#fffdf8'; g.fill();
    });

    // miệng cười lo lắng
    g.beginPath();
    g.arc(cx, 300, 35, 0.16 * Math.PI, 0.84 * Math.PI);
    g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = '#fffdf8'; g.stroke();

    // giọt mồ hôi
    g.save();
    g.translate(cx + 178, 282);
    g.rotate(0.35);
    g.beginPath();
    g.moveTo(0, -30);
    g.bezierCurveTo(20, -2, 22, 20, 0, 26);
    g.bezierCurveTo(-22, 20, -20, -2, 0, -30);
    g.closePath();
    g.fillStyle = '#7fd1ff'; g.fill();
    g.lineWidth = 6; g.strokeStyle = '#1e183f'; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.arc(-7, 8, 4.5, 0, TAU); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    g.restore();

    return cv;
  }

  function createBomb3D(host) {
    if (!host) return null;
    var canvas = document.createElement('canvas');
    canvas.className = 'bomb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var svg = host.querySelector('.bomb-svg');
    host.insertBefore(canvas, svg || null);

    var renderer;
    try { renderer = baseRenderer(canvas); }
    catch (err) { canvas.remove(); return null; }

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(34, 1.06, 0.1, 100);
    var camBase = { x: 0, y: 0.35, z: 10.9 };
    camera.position.set(camBase.x, camBase.y, camBase.z);
    camera.lookAt(0, 0.42, 0);

    scene.add(new T.HemisphereLight(0xfff4e2, 0x5b4c95, 0.66));
    var key = new T.DirectionalLight(0xffffff, 0.82);
    key.position.set(-4, 6, 9);
    scene.add(key);
    var fill = new T.DirectionalLight(0x9fd7ff, 0.3);
    fill.position.set(5, 1, 5);
    scene.add(fill);
    var rimLight = new T.PointLight(0xffc56b, 0.34, 20);
    rimLight.position.set(0, 3.2, 4.5);
    scene.add(rimLight);

    var root = new T.Group();
    scene.add(root);
    var baseY = -0.12;

    var bombGroup = new T.Group();
    bombGroup.position.y = baseY;
    root.add(bombGroup);

    // phần thân bom (ẩn đi khi nổ để lộ mảnh vỡ + khói)
    var bombBody = new T.Group();
    bombGroup.add(bombBody);

    // thân bom
    var faceTex = makeCanvasTexture(drawBombFace(), renderer);
    var bodyMat = new T.MeshPhysicalMaterial({
      map: faceTex, roughness: 0.3, metalness: 0.12,
      clearcoat: 0.9, clearcoatRoughness: 0.22
    });
    var body = new T.Mesh(new T.SphereGeometry(2.05, 72, 52), bodyMat);
    bombBody.add(body);

    var inkMat = new T.MeshStandardMaterial({ color: INK, roughness: 0.45, metalness: 0.25 });
    var blueMat = new T.MeshStandardMaterial({ color: BLUE, roughness: 0.35, metalness: 0.22 });

    // nắp bom (hơi nghiêng)
    var capGroup = new T.Group();
    capGroup.position.set(0, 2.0, 0);
    capGroup.rotation.z = -0.07;
    bombBody.add(capGroup);

    var neck = new T.Mesh(new T.TorusGeometry(0.66, 0.15, 20, 48), inkMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.y = 0.02;
    capGroup.add(neck);
    var capBody = new T.Mesh(new T.CylinderGeometry(0.56, 0.66, 0.58, 40), blueMat);
    capBody.position.y = 0.34;
    capGroup.add(capBody);
    var capBand = new T.Mesh(new T.TorusGeometry(0.61, 0.055, 14, 40), inkMat);
    capBand.rotation.x = Math.PI / 2;
    capBand.position.y = 0.22;
    capGroup.add(capBand);
    var capTop = new T.Mesh(new T.CylinderGeometry(0.36, 0.42, 0.14, 32), inkMat);
    capTop.position.y = 0.67;
    capGroup.add(capTop);
    var capShine = new T.Mesh(new T.BoxGeometry(0.16, 0.4, 0.08), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 }));
    capShine.position.set(-0.26, 0.36, 0.52);
    capShine.rotation.z = -0.18;
    capGroup.add(capShine);

    // ngòi bom
    var fuseCurve = new T.CatmullRomCurve3([
      new T.Vector3(0.12, 2.66, 0.02),
      new T.Vector3(0.42, 3.0, 0.16),
      new T.Vector3(0.98, 2.86, 0.28),
      new T.Vector3(1.52, 3.16, 0.22),
      new T.Vector3(2.1, 2.98, 0.12),
      new T.Vector3(2.44, 3.24, 0.1)
    ]);
    var fuseMat = new T.MeshStandardMaterial({ color: 0x2b2246, roughness: 0.85, metalness: 0.0 });
    var fuse = new T.Mesh(new T.TubeGeometry(fuseCurve, 80, 0.088, 12, false), fuseMat);
    bombBody.add(fuse);

    // tia lửa ở đầu ngòi
    var spark = new T.Group();
    spark.position.copy(fuseCurve.getPoint(1));
    bombGroup.add(spark);
    var sparkCore = new T.Mesh(new T.SphereGeometry(0.15, 18, 14), new T.MeshBasicMaterial({ color: YELLOW }));
    spark.add(sparkCore);
    var sparkGlow = new T.Mesh(
      new T.SphereGeometry(0.3, 18, 14),
      new T.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.36, blending: T.AdditiveBlending, depthWrite: false })
    );
    spark.add(sparkGlow);
    var sparkBits = [];
    for (var sb = 0; sb < 7; sb++) {
      var bit = new T.Mesh(new T.SphereGeometry(0.042, 8, 6), new T.MeshBasicMaterial({ color: sb % 2 ? YELLOW : ORANGE }));
      var ang = sb * 1.7;
      bit.position.set(Math.cos(ang) * (0.2 + (sb % 3) * 0.06), Math.sin(ang) * (0.2 + ((sb + 1) % 3) * 0.06), (sb % 2 ? 0.08 : -0.06));
      spark.add(bit);
      sparkBits.push(bit);
    }
    var sparkLight = new T.PointLight(0xffa53a, 0.8, 7);
    sparkLight.position.copy(fuseCurve.getPoint(1));
    bombGroup.add(sparkLight);

    // khói
    var smoke = [];
    var smokeGeo = new T.SphereGeometry(1, 10, 8);
    for (var sm = 0; sm < 10; sm++) {
      var smMat = new T.MeshBasicMaterial({ color: 0xd9d3ee, transparent: true, opacity: 0, depthWrite: false });
      var smMesh = new T.Mesh(smokeGeo, smMat);
      smMesh.visible = false;
      bombGroup.add(smMesh);
      smoke.push({ mesh: smMesh, life: 0, max: 1, drift: 0, spin: 0 });
    }
    var smokeTimer = 0;
    var smokeCursor = 0;
    function spawnSmoke(x, y, z, scale, drift) {
      var s = smoke[smokeCursor % smoke.length];
      smokeCursor++;
      s.life = s.max = rand(0.7, 1.15);
      s.drift = drift === undefined ? rand(-0.35, 0.35) : drift;
      s.mesh.position.set(x, y, z);
      s.mesh.scale.setScalar(scale || 0.1);
      s.mesh.visible = true;
      s.mesh.material.opacity = 0.3;
    }

    // mảnh vỡ khi nổ
    var debris = [];
    var debGeos = [new T.SphereGeometry(0.16, 10, 8), new T.BoxGeometry(0.22, 0.14, 0.14), new T.IcosahedronGeometry(0.15, 0)];
    var debMats = [
      new T.MeshStandardMaterial({ color: INK, roughness: 0.5, metalness: 0.2 }),
      new T.MeshStandardMaterial({ color: 0x3a2e6e, roughness: 0.5, metalness: 0.2 }),
      new T.MeshStandardMaterial({ color: YELLOW, roughness: 0.4 }),
      new T.MeshStandardMaterial({ color: CORAL, roughness: 0.4 }),
      new T.MeshStandardMaterial({ color: BLUE, roughness: 0.4 }),
      new T.MeshStandardMaterial({ color: CREAM, roughness: 0.55 })
    ];
    for (var db = 0; db < 46; db++) {
      var dmesh = new T.Mesh(debGeos[db % debGeos.length], debMats[db % debMats.length]);
      dmesh.visible = false;
      root.add(dmesh);
      debris.push({ mesh: dmesh, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, life: 0 });
    }

    // vòng xung kích + tia chớp
    var wave1 = new T.Mesh(
      new T.RingGeometry(0.55, 0.8, 64),
      new T.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })
    );
    wave1.position.set(0, 0.15, 1.2);
    scene.add(wave1);
    var wave2 = new T.Mesh(
      new T.RingGeometry(0.5, 0.64, 64),
      new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })
    );
    wave2.position.set(0, 0.15, 1.3);
    scene.add(wave2);
    var flash = new T.Mesh(
      new T.SphereGeometry(1, 24, 18),
      new T.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })
    );
    flash.position.set(0, 0.2, 1.0);
    scene.add(flash);
    var boomLight = new T.PointLight(0xffb347, 0, 30);
    boomLight.position.set(0, 0.3, 3.4);
    scene.add(boomLight);

    var mode = 'idle'; // idle | live | explode
    var explodeT = 0;
    var lastW = 0, lastH = 0;

    var api = {
      canvas: canvas,
      reset: function () {
        mode = 'idle';
        explodeT = 0;
        bombGroup.visible = true;
        bombGroup.position.set(0, baseY, 0);
        bombGroup.rotation.set(0, 0, 0);
        bombGroup.scale.setScalar(1);
        spark.visible = true;
        sparkLight.intensity = 0.8;
        wave1.material.opacity = 0; wave2.material.opacity = 0;
        flash.material.opacity = 0; boomLight.intensity = 0;
        debris.forEach(function (d) { d.life = 0; d.mesh.visible = false; });
        smoke.forEach(function (s) { s.life = 0; s.mesh.visible = false; });
        camera.position.set(camBase.x, camBase.y, camBase.z);
        camera.lookAt(0, 0.42, 0);
      },
      setLive: function (value) {
        if (value) { mode = 'live'; }
        else if (mode === 'live') { mode = 'idle'; }
      },
      explode: function () {
        mode = 'explode';
        explodeT = 0;
        spark.visible = false;
        bombBody.visible = false;
        sparkLight.intensity = 0;
        for (var i = 0; i < debris.length; i++) {
          var d = debris[i];
          d.life = rand(0.85, 1.45);
          d.mesh.visible = true;
          d.mesh.position.set(rand(-0.4, 0.4), baseY + rand(-0.2, 0.4), rand(0.1, 0.7));
          var ang = Math.random() * TAU;
          var up = rand(0.4, 1.0);
          var horiz = rand(3.2, 7.2);
          d.vx = Math.cos(ang) * horiz;
          d.vy = Math.sin(ang) * horiz * 0.72 + up * 3.2;
          d.vz = rand(0.4, 3.2);
          d.rx = rand(-9, 9); d.ry = rand(-9, 9); d.rz = rand(-9, 9);
          d.mesh.scale.setScalar(rand(0.8, 1.8));
          d.mesh.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
        }
        for (var k = 0; k < 7; k++) {
          spawnSmoke(rand(-1.2, 1.2), baseY + rand(-0.5, 0.9), rand(0.2, 1.2), rand(0.3, 0.6), rand(-0.8, 0.8));
        }
        flash.material.opacity = 0.95;
        flash.scale.setScalar(1.1);
        wave1.material.opacity = 0.95;
        wave2.material.opacity = 0.95;
        wave1.scale.setScalar(0.35);
        wave2.scale.setScalar(0.55);
        boomLight.intensity = 9;
      }
    };

    function fit() {
      var w = Math.max(1, Math.round(host.querySelector('.bomb-canvas').clientWidth));
      var h = Math.max(1, Math.round(host.querySelector('.bomb-canvas').clientHeight));
      if (w !== lastW || h !== lastH) {
        lastW = w; lastH = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    }

    var renderScene = addScene(scene, renderer, host, canvas, fit);
    renderScene.camera = camera;
    renderScene.onFonts = function () {
      if (faceTex) faceTex.dispose();
      faceTex = makeCanvasTexture(drawBombFace(), renderer);
      bodyMat.map = faceTex;
      bodyMat.needsUpdate = true;
    };

    renderScene.update = function (dt, t) {
      if (mode === 'explode') {
        explodeT += dt;
        var e = explodeT;
        for (var i = 0; i < debris.length; i++) {
          var d = debris[i];
          if (d.life <= 0) continue;
          d.life -= dt;
          if (d.life <= 0) { d.mesh.visible = false; continue; }
          d.vy -= 10.5 * dt;
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          d.mesh.rotation.x += d.rx * dt;
          d.mesh.rotation.y += d.ry * dt;
          d.mesh.rotation.z += d.rz * dt;
        }
        var fk = Math.min(1, e / 0.38);
        flash.scale.setScalar(1.1 + fk * 4.6);
        flash.material.opacity = Math.max(0, 0.95 * (1 - fk));
        boomLight.intensity = Math.max(0, 9 * (1 - Math.min(1, e / 0.5)));
        var wk = Math.min(1, e / 0.62);
        wave1.scale.setScalar(0.35 + wk * 7.2);
        wave1.material.opacity = Math.max(0, 0.95 * (1 - wk));
        wave2.scale.setScalar(0.55 + wk * 5.4);
        wave2.material.opacity = Math.max(0, 0.9 * (1 - wk));
        if (!reduced && e < 0.55) {
          var sh = 1 - e / 0.55;
          camera.position.x = camBase.x + Math.sin(t * 97) * 0.13 * sh;
          camera.position.y = camBase.y + Math.cos(t * 83) * 0.09 * sh;
          camera.lookAt(0, 0.42, 0);
        } else {
          camera.position.set(camBase.x, camBase.y, camBase.z);
          camera.lookAt(0, 0.42, 0);
        }
        if (e > 1.25) {
          mode = 'idle';
          bombGroup.visible = true;
          bombBody.visible = true;
          bombGroup.position.set(0, baseY, 0);
          bombGroup.rotation.set(0, 0, 0);
          bombGroup.scale.setScalar(1);
          spark.visible = true;
          sparkLight.intensity = 0.8;
        }
      } else {
        var live = mode === 'live';
        if (!reduced) {
          if (live) {
            bombGroup.rotation.z = Math.sin(t * 24) * 0.075;
            bombGroup.rotation.y = Math.sin(t * 6.4) * 0.16;
            bombGroup.position.y = baseY + Math.sin(t * 24) * 0.06;
            bombGroup.scale.setScalar(1 + Math.sin(t * 17) * 0.022);
          } else {
            bombGroup.rotation.z = Math.sin(t * 1.2) * 0.04;
            bombGroup.rotation.y = Math.sin(t * 0.75) * 0.34;
            bombGroup.position.y = baseY + Math.sin(t * 1.6) * 0.06;
            bombGroup.scale.setScalar(1);
          }
          spark.scale.setScalar(live ? 0.9 + Math.abs(Math.sin(t * 23)) * 0.9 : 0.62 + Math.sin(t * 3) * 0.07);
          spark.rotation.z = live ? t * 7.5 : t * 0.6;
          for (var b = 0; b < sparkBits.length; b++) {
            var p = sparkBits[b];
            var k = live ? 0.7 + Math.abs(Math.sin(t * 26 + b * 1.9)) * 0.9 : 0.55;
            p.position.x = Math.cos(b * 1.7 + t * (live ? 9 : 1.2)) * (0.2 + (b % 3) * 0.06) * k;
            p.position.y = Math.sin(b * 1.7 + t * (live ? 9 : 1.2)) * (0.2 + ((b + 1) % 3) * 0.06) * k;
          }
          var flick = live ? 0.7 + Math.abs(Math.sin(t * 21)) * 0.75 : 0.4 + Math.sin(t * 3) * 0.08;
          sparkLight.intensity = flick;
          sparkLight.position.set(2.44 + Math.sin(t * 5) * 0.05, baseY + 3.24, 0.1);
          if (live) {
            smokeTimer -= dt;
            if (smokeTimer <= 0) {
              smokeTimer = 0.085;
              spawnSmoke(2.3 + rand(-0.22, 0.22), baseY + 3.22 + rand(0, 0.2), 0.12 + rand(-0.2, 0.2), rand(0.07, 0.12));
            }
          }
        } else {
          bombGroup.rotation.set(0, 0.18, 0);
          bombGroup.position.y = baseY;
          bombGroup.scale.setScalar(1);
          spark.scale.setScalar(live ? 1.15 : 0.75);
          sparkLight.intensity = live ? 0.95 : 0.45;
        }
      }

      // cập nhật khói
      for (var s = 0; s < smoke.length; s++) {
        var puff = smoke[s];
        if (puff.life <= 0) continue;
        puff.life -= dt;
        if (puff.life <= 0) { puff.mesh.visible = false; continue; }
        var pr = 1 - puff.life / puff.max;
        puff.mesh.position.y += (0.62 + pr * 0.55) * dt;
        puff.mesh.position.x += puff.drift * dt;
        puff.mesh.position.z += 0.18 * dt;
        puff.mesh.scale.setScalar(0.09 + pr * 0.38);
        puff.mesh.material.opacity = 0.3 * Math.sin(Math.PI * Math.min(1, pr));
      }
    };

    api.setActive = renderScene.setActive;
    host.classList.add('has-3d');
    return api;
  }

  LB3D.mountBomb = function (host) { return createBomb3D(host); };

  /* ==========================================================================
     3. SONG ĐẤU 1v1 3D
     ========================================================================== */
  function drawAvatarFace(name) {
    var S = 512, C = 256;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var g = cv.getContext('2d');
    g.fillStyle = '#1e183f'; g.fillRect(0, 0, S, S);
    g.beginPath(); g.arc(C, C, 250, 0, TAU); g.fillStyle = name ? avatarHex(name) : '#b3a0ff'; g.fill();
    g.lineWidth = 20; g.strokeStyle = '#1e183f'; g.stroke();
    g.beginPath(); g.arc(C, C, 214, 0, TAU); g.lineWidth = 7; g.strokeStyle = 'rgba(30,24,63,.20)'; g.stroke();

    // đốm sáng nhỏ
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.arc(128, 118, 22, 0, TAU); g.fill();
    g.beginPath(); g.arc(392, 368, 12, 0, TAU); g.fill();
    g.beginPath(); g.arc(372, 128, 8, 0, TAU); g.fill();

    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!name) {
      g.font = '400 290px "Bungee", "Be Vietnam Pro", sans-serif';
      g.lineWidth = 22; g.strokeStyle = '#1e183f'; g.lineJoin = 'round';
      g.strokeText('?', C, C + 8);
      g.fillStyle = '#FFD23F';
      g.fillText('?', C, C + 8);
    } else {
      var ini = initials(name);
      var size = ini.length >= 3 ? 148 : ini.length === 2 ? 198 : 238;
      g.font = '400 ' + size + 'px "Bungee", "Be Vietnam Pro", sans-serif';
      g.fillStyle = '#1e183f';
      // viền kem mỏng cho chữ nổi trên nền màu
      g.lineWidth = 12; g.strokeStyle = 'rgba(255,253,248,.75)'; g.lineJoin = 'round';
      g.strokeText(ini, C, C + 6);
      g.fillText(ini, C, C + 6);
    }
    return cv;
  }

  function drawVsFace(bg, fg) {
    var S = 512, C = 256;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var g = cv.getContext('2d');
    g.fillStyle = '#1e183f'; g.fillRect(0, 0, S, S);
    g.beginPath(); g.arc(C, C, 250, 0, TAU); g.fillStyle = bg; g.fill();
    g.lineWidth = 22; g.strokeStyle = '#1e183f'; g.stroke();

    // tia sáng trang trí
    g.save(); g.translate(C, C); g.rotate(-0.14);
    for (var i = 0; i < 10; i++) {
      g.rotate(TAU / 10);
      g.beginPath(); g.moveTo(0, -218); g.lineTo(-13, -178); g.lineTo(13, -178); g.closePath();
      g.fillStyle = 'rgba(30,24,63,.22)'; g.fill();
    }
    g.restore();

    g.save(); g.translate(C, C); g.rotate(-0.13);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 220px "Bungee", "Be Vietnam Pro", sans-serif';
    g.lineWidth = 30; g.lineJoin = 'round'; g.strokeStyle = '#1e183f';
    g.strokeText('VS', 0, 12);
    g.fillStyle = fg;
    g.fillText('VS', 0, 12);
    g.restore();
    return cv;
  }

  function createDuel3D(host) {
    if (!host) return null;
    var canvas = document.createElement('canvas');
    canvas.className = 'duel-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    var renderer;
    try { renderer = baseRenderer(canvas); }
    catch (err) { canvas.remove(); return null; }

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(36, 1.8, 0.1, 120);
    var CAM_Y = 1.12, CAM_Z = 10.2;
    camera.position.set(0, CAM_Y, CAM_Z);
    camera.lookAt(0, -0.12, 0);

    scene.add(new T.HemisphereLight(0xe4efff, 0x1a1850, 0.62));
    var key = new T.DirectionalLight(0xffffff, 0.66);
    key.position.set(0, 5, 8);
    scene.add(key);
    var leftGlow = new T.PointLight(0xff8fb0, 0.6, 18);
    leftGlow.position.set(-3.4, 2.0, 3.2);
    scene.add(leftGlow);
    var rightGlow = new T.PointLight(0x58e6ff, 0.6, 18);
    rightGlow.position.set(3.4, 2.0, 3.2);
    scene.add(rightGlow);
    var centerGlow = new T.PointLight(0xffc94d, 0.32, 16);
    centerGlow.position.set(0, 1.6, 4.2);
    scene.add(centerGlow);

    var inkMat = new T.MeshStandardMaterial({ color: INK, roughness: 0.45, metalness: 0.25 });
    var coralMat = new T.MeshStandardMaterial({ color: CORAL, roughness: 0.42, metalness: 0.15 });
    var tealMat = new T.MeshStandardMaterial({ color: TEAL, roughness: 0.42, metalness: 0.15 });
    var goldMat = new T.MeshStandardMaterial({ color: YELLOW, roughness: 0.35, metalness: 0.3 });

    // sàn sân khấu: đấu trường thiên thể nền tối, vòng quỹ đạo phát sáng
    var floor = new T.Mesh(
      new T.CircleGeometry(9, 72),
      new T.MeshStandardMaterial({ color: 0x0a1238, roughness: 0.78, metalness: 0.22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.55;
    scene.add(floor);
    [1.7, 3.2, 4.9, 6.7].forEach(function (r, idx) {
      var ring = new T.Mesh(
        new T.TorusGeometry(r, idx === 0 ? 0.055 : 0.035, 8, 100),
        new T.MeshBasicMaterial({ color: idx === 0 ? 0x58e6ff : 0x9d7bff, transparent: true, opacity: idx === 0 ? 0.6 : 0.36 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -1.52;
      scene.add(ring);
    });

    // bục đấu sĩ
    function makePodium(mat) {
      var g = new T.Group();
      var base = new T.Mesh(new T.CylinderGeometry(1.1, 1.2, 0.2, 48), inkMat);
      base.position.y = -1.44;
      g.add(base);
      var top = new T.Mesh(new T.CylinderGeometry(0.94, 1.08, 0.84, 48), mat);
      top.position.y = -0.94;
      g.add(top);
      var ring = new T.Mesh(new T.TorusGeometry(0.9, 0.065, 14, 64), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.5;
      g.add(ring);
      g.position.z = 0.15;
      scene.add(g);
      return g;
    }
    var podiumL = makePodium(coralMat);
    var podiumR = makePodium(tealMat);

    // đồng xu avatar 3D
    function makeCoin(side) {
      var g = new T.Group();
      var sideMesh = new T.Mesh(new T.CylinderGeometry(0.96, 0.96, 0.22, 64), inkMat);
      sideMesh.rotation.x = Math.PI / 2;
      g.add(sideMesh);
      var frontMat = new T.MeshStandardMaterial({ map: null, roughness: 0.46, metalness: 0.06 });
      var backMat = new T.MeshStandardMaterial({ map: null, roughness: 0.5, metalness: 0.06 });
      var front = new T.Mesh(new T.CircleGeometry(0.96, 64), frontMat);
      front.position.z = 0.111;
      g.add(front);
      var back = new T.Mesh(new T.CircleGeometry(0.96, 64), backMat);
      back.position.z = -0.111;
      back.rotation.y = Math.PI;
      g.add(back);
      var rimF = new T.Mesh(new T.TorusGeometry(0.93, 0.082, 16, 64), inkMat);
      rimF.position.z = 0.12;
      g.add(rimF);
      var rimB = rimF.clone();
      rimB.position.z = -0.12;
      g.add(rimB);
      g.position.set(side * 4.2, 1.0, 0.62);
      g.scale.setScalar(0.8);
      scene.add(g);
      return { group: g, frontMat: frontMat, backMat: backMat, nameTex: null, spin: false, lockAnim: null, landPop: -1, side: side };
    }
    var coinL = makeCoin(-1);
    var coinR = makeCoin(1);
    var questionTex = makeCanvasTexture(drawAvatarFace(null), renderer);

    function setCoinFace(coin, name) {
      if (coin.nameTex) { coin.nameTex.dispose(); coin.nameTex = null; }
      if (name) coin.nameTex = makeCanvasTexture(drawAvatarFace(name), renderer);
      coin.frontMat.map = coin.nameTex || questionTex;
      coin.backMat.map = questionTex;
      coin.frontMat.needsUpdate = true;
      coin.backMat.needsUpdate = true;
    }
    setCoinFace(coinL, null);
    setCoinFace(coinR, null);

    // huy hiệu VS ở giữa
    var emblem = new T.Group();
    var emSide = new T.Mesh(new T.CylinderGeometry(0.98, 0.98, 0.26, 64), inkMat);
    emSide.rotation.x = Math.PI / 2;
    emblem.add(emSide);
    var emFrontMat = new T.MeshStandardMaterial({ map: null, roughness: 0.42, metalness: 0.08 });
    var emBackMat = new T.MeshStandardMaterial({ map: null, roughness: 0.42, metalness: 0.08 });
    var emFront = new T.Mesh(new T.CircleGeometry(0.98, 64), emFrontMat);
    emFront.position.z = 0.131;
    emblem.add(emFront);
    var emBack = new T.Mesh(new T.CircleGeometry(0.98, 64), emBackMat);
    emBack.position.z = -0.131;
    emBack.rotation.y = Math.PI;
    emblem.add(emBack);
    var emRimF = new T.Mesh(new T.TorusGeometry(0.95, 0.085, 16, 64), inkMat);
    emRimF.position.z = 0.14;
    emblem.add(emRimF);
    var emRimB = emRimF.clone();
    emRimB.position.z = -0.14;
    emblem.add(emRimB);
    var spikeMat = new T.MeshStandardMaterial({ color: YELLOW, roughness: 0.38, metalness: 0.2 });
    for (var sp = 0; sp < 8; sp++) {
      var sa = sp / 8 * TAU;
      var spike = new T.Mesh(new T.ConeGeometry(0.14, 0.4, 4), spikeMat);
      spike.position.set(Math.cos(sa) * 1.36, Math.sin(sa) * 1.36, 0);
      spike.rotation.z = sa - Math.PI / 2;
      spike.rotation.y = Math.PI / 4;
      emblem.add(spike);
    }
    emblem.position.set(0, 0.62, 1.15);
    scene.add(emblem);
    var texPurple = makeCanvasTexture(drawVsFace('#b3a0ff', '#fffdf8'), renderer);
    var texPurple2 = makeCanvasTexture(drawVsFace('#b3a0ff', '#fffdf8'), renderer);
    var texCoral = makeCanvasTexture(drawVsFace('#ff7a7a', '#fffdf8'), renderer);
    var texCoral2 = makeCanvasTexture(drawVsFace('#ff7a7a', '#fffdf8'), renderer);
    function setEmblem(kind) {
      var a = kind === 'coral' ? texCoral : texPurple;
      var b = kind === 'coral' ? texCoral2 : texPurple2;
      emFrontMat.map = a; emBackMat.map = b;
      emFrontMat.needsUpdate = true; emBackMat.needsUpdate = true;
    }
    setEmblem('purple');

    // luồng đèn sân khấu
    function makeBeam(hex) {
      var mat = new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide });
      var mesh = new T.Mesh(new T.ConeGeometry(1.85, 5.4, 40, 1, true), mat);
      mesh.renderOrder = 1;
      scene.add(mesh);
      return mesh;
    }
    var beamL = makeBeam(CORAL);
    var beamR = makeBeam(TEAL);

    // tia điện
    function makeBolt(color, phase) {
      var SEG = 13;
      var arr = new Float32Array((SEG + 1) * 3);
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(arr, 3));
      var line = new T.Line(geo, new T.LineBasicMaterial({ color: color, transparent: true, opacity: 0.95 }));
      line.frustumCulled = false;
      line.visible = false;
      scene.add(line);
      return { line: line, arr: arr, geo: geo, phase: phase, SEG: SEG };
    }
    var bolts = [makeBolt(YELLOW, 0), makeBolt(0xfff3c4, 1.7), makeBolt(ORANGE, 3.1)];

    // confetti 3D
    var confetti = [];
    var confGeo = new T.PlaneGeometry(0.15, 0.085);
    var confMats = PALETTE.map(function (c) { return new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }); });
    for (var cf = 0; cf < 60; cf++) {
      var cm = new T.Mesh(confGeo, confMats[cf % confMats.length]);
      cm.visible = false;
      scene.add(cm);
      confetti.push({ mesh: cm, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, life: 0 });
    }
    function burstConfetti() {
      for (var i = 0; i < confetti.length; i++) {
        var c = confetti[i];
        c.life = rand(1.2, 2.1);
        c.mesh.position.set(rand(-0.7, 0.7), rand(0.5, 1.3), rand(1.4, 2.2));
        var ang = Math.random() * TAU, sp = rand(1.6, 5.2);
        c.vx = Math.cos(ang) * sp;
        c.vy = Math.abs(Math.sin(ang)) * sp * 0.7 + rand(0.8, 2.6);
        c.vz = rand(-0.6, 1.8);
        c.rx = rand(-8, 8); c.ry = rand(-8, 8); c.rz = rand(-8, 8);
        c.mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
        c.mesh.scale.setScalar(1);
        c.mesh.visible = true;
      }
    }

    var phase = 'idle'; // idle | cycling | locked | revealed
    var coinX = 4.4, coinY = 1.0;
    var COIN_SCALE = 0.8;
    var emSpin = false, emYaw = 0, emScale = 1, emScaleTarget = 1, emZ = -0.12, emZT = -0.12;
    var revealT = 0, boltTimer = 0, boltSeed = 0;
    var lastW = 0, lastH = 0;

    function startLock(coin, nowSec) {
      coin.spin = false;
      coin.landPop = -1;
      var from = coin.group.rotation.y;
      var mod = ((from % TAU) + TAU) % TAU;
      var to = from + ((TAU - mod) % TAU) + TAU;
      coin.lockAnim = { from: from, to: to, start: nowSec, dur: 0.42 };
    }

    var api = {
      canvas: canvas,
      reset: function () {
        phase = 'idle';
        revealT = 0;
        emSpin = false; emYaw = 0; emScale = 1; emScaleTarget = 1; emZ = -0.12; emZT = -0.12;
        setEmblem('purple');
        [coinL, coinR].forEach(function (coin) {
          coin.spin = false; coin.lockAnim = null; coin.landPop = -1;
          coin.group.rotation.set(0, 0, 0);
          coin.group.scale.setScalar(COIN_SCALE);
          setCoinFace(coin, null);
        });
        bolts.forEach(function (b) { b.line.visible = false; });
        confetti.forEach(function (c) { c.life = 0; c.mesh.visible = false; });
      },
      startCycle: function () {
        phase = 'cycling';
        emSpin = true; emScaleTarget = 0.94; emZT = 0;
        setEmblem('purple');
        [coinL, coinR].forEach(function (coin) {
          coin.lockAnim = null; coin.landPop = -1; coin.spin = true;
          coin.landed = false;
          coin.group.scale.setScalar(COIN_SCALE);
          setCoinFace(coin, null);
        });
      },
      lockLeft: function (name) {
        setCoinFace(coinL, name);
        startLock(coinL, performance.now() / 1000);
      },
      lockRight: function (name) {
        setCoinFace(coinR, name);
        startLock(coinR, performance.now() / 1000);
        phase = 'locked';
        emSpin = false; emScaleTarget = 1.02; emZT = -0.1;
      },
      finish: function (left, right) {
        phase = 'revealed';
        revealT = 0;
        setCoinFace(coinL, left);
        setCoinFace(coinR, right);
        [coinL, coinR].forEach(function (coin) {
          if (!coin.lockAnim && !coin.spin) {
            var from = coin.group.rotation.y;
            var mod = ((from % TAU) + TAU) % TAU;
            coin.lockAnim = { from: from, to: from + ((TAU - mod) % TAU), start: performance.now() / 1000, dur: 0.3 };
          } else if (coin.spin) {
            startLock(coin, performance.now() / 1000);
          }
        });
        emSpin = false; emScaleTarget = 1.24; emZT = -0.04;
        setEmblem('coral');
        emYaw = 0;
        burstConfetti();
        boltSeed++;
      }
    };

    function layout() {
      var aw = Math.max(1, host.clientWidth);
      var ah = Math.max(1, host.clientHeight);
      var hw = Math.tan(camera.fov * DEG / 2) * (CAM_Z + 0.6) * camera.aspect;
      var midEl = host.querySelector('.duel-mid');
      var midW = midEl ? midEl.offsetWidth : 100;
      coinX = hw * Math.min(0.76, (1 + midW / aw) / 2 + 0.004);
      coinX = Math.max(1.45, Math.min(6.4, coinX));
      coinL.group.position.x = -coinX;
      coinR.group.position.x = coinX;
      coinL.group.position.z = 0.62;
      coinR.group.position.z = 0.62;
      podiumL.position.x = -coinX;
      podiumR.position.x = coinX;
      emblem.position.set(0, coinY, 1.15);

      var apexY = 4.7, baseY = -0.7, H = apexY - baseY;
      [[beamL, -1], [beamR, 1]].forEach(function (entry) {
        var beam = entry[0], side = entry[1];
        var ax = side * coinX * 0.92, bx = side * coinX;
        beam.position.set((ax + bx) / 2, (apexY + baseY) / 2, 0.25);
        beam.rotation.z = Math.atan2(-(ax - bx), H);
        beam.rotation.x = 0.1;
      });
    }

    function fit() {
      var w = Math.max(1, Math.round(host.clientWidth));
      var h = Math.max(1, Math.round(host.clientHeight));
      if (w !== lastW || h !== lastH) {
        lastW = w; lastH = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        layout();
      }
    }

    var renderScene = addScene(scene, renderer, host, canvas, fit);
    renderScene.camera = camera;
    renderScene.onFonts = function () {
      if (coinL.nameTex) { setCoinFace(coinL, currentName(coinL)); }
      if (coinR.nameTex) { setCoinFace(coinR, currentName(coinR)); }
    };
    var names = { L: null, R: null };
    function currentName(coin) { return coin === coinL ? names.L : names.R; }
    // ghi nhớ tên đang hiển thị để vẽ lại khi font tải xong
    var _setCoin = setCoinFace;
    setCoinFace = function (coin, name) {
      if (coin === coinL) names.L = name || null; else names.R = name || null;
      _setCoin(coin, name);
    };

    function updateBolt(bolt, seed, t) {
      var SEG = bolt.SEG;
      var a = bolt.arr;
      for (var i = 0; i <= SEG; i++) {
        var p = i / SEG;
        var x = -coinX + p * coinX * 2;
        var env = Math.sin(p * Math.PI);
        var jag = (Math.sin(i * 2.7 + seed * 3.1 + bolt.phase) + Math.sin(i * 5.3 + seed * 1.7 + bolt.phase * 2.1)) * 0.5;
        var y = coinY + 0.12 + jag * 0.42 * env + Math.sin(t * 6 + i) * 0.05 * env;
        var z = 1.24 + Math.sin(i * 1.9 + seed + bolt.phase) * 0.14 * env;
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      bolt.geo.attributes.position.needsUpdate = true;
    }

    renderScene.update = function (dt, t) {
      var nowSec = performance.now() / 1000;
      if (phase === 'revealed') revealT += dt;
      var bob = reduced ? 0 : 1;

      // hai đồng xu
      [coinL, coinR].forEach(function (coin, idx) {
        var g = coin.group;
        if (coin.lockAnim) {
          var p = Math.min(1, (nowSec - coin.lockAnim.start) / coin.lockAnim.dur);
          var eased = 1 - Math.pow(1 - p, 3);
          g.rotation.y = coin.lockAnim.from + (coin.lockAnim.to - coin.lockAnim.from) * eased;
          g.rotation.z = coin.side * -0.06 * eased;
          if (p >= 1) {
            var mod = ((g.rotation.y % TAU) + TAU) % TAU;
            g.rotation.y = mod > Math.PI ? mod - TAU : mod;
            coin.lockAnim = null;
            coin.landPop = 0;
          }
        } else if (coin.spin) {
          if (!reduced) g.rotation.y += dt * (phase === 'cycling' ? 15.5 : 9);
          g.rotation.z = reduced ? 0 : Math.sin(t * 19 + idx * 2) * 0.1;
        } else {
          if (reduced) g.rotation.y = 0;
          g.rotation.y += (0 - g.rotation.y) * Math.min(1, dt * 12);
          g.rotation.z = (reduced ? 0 : Math.sin(t * 1.5 + idx * 2.2) * 0.025) - coin.side * 0.07;
        }
        if (coin.landPop >= 0) {
          coin.landPop += dt;
          var k = coin.landPop;
          g.scale.setScalar(COIN_SCALE * (1.07 + 0.24 * Math.exp(-k * 6.5) * Math.cos(k * 21)));
        } else {
          g.scale.setScalar(COIN_SCALE);
        }
        g.position.y = coinY + bob * Math.sin(t * 1.8 + idx * 1.6) * (phase === 'cycling' ? 0.03 : 0.075);
        g.position.x = coin.side * coinX;
      });

      // huy hiệu VS
      if (emSpin) {
        if (!reduced) emYaw += dt * 5.8;
        emZ += (emZT - emZ) * Math.min(1, dt * 8);
      } else {
        var m = emYaw % TAU;
        if (m > Math.PI) m -= TAU;
        if (m < -Math.PI) m += TAU;
        emYaw = reduced ? 0 : m * Math.exp(-dt * 9);
        emZ += (emZT - emZ) * Math.min(1, dt * 8);
      }
      emScale += (emScaleTarget - emScale) * Math.min(1, dt * 9);
      emblem.rotation.y = emYaw;
      emblem.rotation.z = emZ + (reduced ? 0 : Math.sin(t * 1.3) * 0.035);
      emblem.position.y = coinY + bob * Math.sin(t * 2.0 + 0.8) * 0.06;
      var emPop = phase === 'revealed' ? 1 + 0.08 * Math.sin(Math.min(1, revealT / 0.5) * Math.PI) : 1;
      emblem.scale.setScalar(emScale * emPop);

      // luồng đèn
      var beamOpacity = phase === 'revealed' ? 0.3 : phase === 'cycling' ? 0.2 : 0.12;
      beamL.material.opacity += (beamOpacity - beamL.material.opacity) * Math.min(1, dt * 5);
      beamR.material.opacity += (beamOpacity - beamR.material.opacity) * Math.min(1, dt * 5);

      // tia điện
      var showBolts = !reduced && (phase === 'cycling' || (phase === 'revealed' && revealT < 0.5));
      boltTimer -= dt;
      if (boltTimer <= 0 && showBolts) {
        boltTimer = phase === 'revealed' ? 0.05 : 0.075;
        var flick = phase === 'revealed' ? 0.0005 : 0.06;
        boltSeed += flick;
      }
      for (var b = 0; b < bolts.length; b++) {
        var bolt = bolts[b];
        var visible = showBolts && (b === 0 || Math.sin(boltSeed * 37 + b * 2.3) > -0.15);
        bolt.line.visible = visible;
        if (visible) updateBolt(bolt, boltSeed, t);
      }

      // camera lắc nhẹ
      if (!reduced) {
        var shake = phase === 'revealed' ? Math.max(0, 1 - revealT / 0.45) : 0;
        camera.position.x = Math.sin(t * 0.38) * 0.16 + Math.sin(t * 77) * 0.05 * shake;
        camera.position.y = CAM_Y + Math.sin(t * 0.47) * 0.05 + Math.cos(t * 63) * 0.035 * shake;
        camera.lookAt(0, -0.12, 0);
      } else {
        camera.position.set(0, CAM_Y, CAM_Z);
        camera.lookAt(0, -0.12, 0);
      }

      // confetti
      for (var c = 0; c < confetti.length; c++) {
        var cc = confetti[c];
        if (cc.life <= 0) continue;
        cc.life -= dt;
        if (cc.life <= 0) { cc.mesh.visible = false; continue; }
        cc.vy -= 4.3 * dt;
        cc.vx *= (1 - dt * 0.7);
        cc.mesh.position.x += cc.vx * dt;
        cc.mesh.position.y += cc.vy * dt;
        cc.mesh.position.z += cc.vz * dt;
        cc.mesh.rotation.x += cc.rx * dt;
        cc.mesh.rotation.y += cc.ry * dt;
        cc.mesh.rotation.z += cc.rz * dt;
        cc.mesh.scale.setScalar(Math.min(1, cc.life / 0.3));
      }
    };

    api.setActive = renderScene.setActive;
    host.classList.add('has-3d');
    return api;
  }

  LB3D.mountDuel = function (host) { return createDuel3D(host); };
})();
