/* DriveWorks Maastricht: de garage aan de Postwagenstraat in 3D. Buiten in de sneeuw, door de glazen gevel naar binnen, klik op een auto.
   Maten zijn geschat uit luchtfoto en Street View: hal van ongeveer 21 bij 60 meter, glazen voorgevel onder een lichtgrijze luifelband. */
(function () {
  'use strict';
  var T = THREE, SITE = window.SITE || {}, CARS = window.BV_CARS, KERST = SITE.kerst !== false, ACC = SITE.accent || '#3b8ff5';
  var canvas = document.getElementById('garage'), wrap = document.getElementById('garageWrap'), label = document.getElementById('gLabel'), hint = document.getElementById('gHint');
  if (!canvas || !window.BVCar) return;
  var renderer; try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  var MOB = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOB ? 2 : 1.5)); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  var scene = new T.Scene(), SKY = 0x090f1c; scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 34, 130);
  var camera = new T.PerspectiveCamera(40, 1, .1, 400);

  /* ---------- texturen in code ---------- */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep, srgb) { var t = new T.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.colorSpace = srgb === false ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; return t; }
  function noiseTex(base, amp, n) {
    var c = cv(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256), d = im.data, i, v;
    for (i = 0; i < d.length; i += 4) { v = base + (Math.random() - .5) * amp; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    x.putImageData(im, 0, 0); return tex(c, n || [40, 40]);
  }
  function tileTex() { /* lichte vloertegels zoals in de showroom */
    var c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#d8d1c3'; x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { x.fillStyle = 'hsl(38,' + (16 + Math.random() * 8) + '%,' + (80 + Math.random() * 6) + '%)'; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    x.strokeStyle = '#b9b1a3'; x.lineWidth = 3; for (i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    return tex(c, [10, 28]);
  }
  function brickTex() {
    var c = cv(512, 256), x = c.getContext('2d'); x.fillStyle = '#3a2c25'; x.fillRect(0, 0, 512, 256);
    for (var r = 0; r < 8; r++) for (var k = -1; k < 8; k++) { x.fillStyle = 'hsl(' + (14 + Math.random() * 10) + ',' + (28 + Math.random() * 10) + '%,' + (20 + Math.random() * 9) + '%)'; x.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); }
    return tex(c, [12, 3]);
  }
  function ribTex() { /* geribbelde grijze gevelplaat */
    var c = cv(256, 64), x = c.getContext('2d'); x.fillStyle = '#9aa0a5'; x.fillRect(0, 0, 256, 64);
    for (var i = 0; i < 256; i += 16) { var g = x.createLinearGradient(i, 0, i + 16, 0); g.addColorStop(0, '#7f858a'); g.addColorStop(.45, '#b3b8bd'); g.addColorStop(1, '#878d92'); x.fillStyle = g; x.fillRect(i, 0, 16, 64); }
    return tex(c, [16, 1]);
  }
  function letterTex(txt, w, h, size, col) {
    var c = cv(w, h), x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.font = 'italic 900 ' + size + 'px Montserrat, "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = col || '#f4f6f8'; x.fillText(txt, w / 2, h / 2); var t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1); return t;
  }
  function glowTex() { var c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return tex(c); }
  function neonTex() { /* rode neon-auto op de witte wand, zoals in hun showroom */
    var c = cv(1024, 384), x = c.getContext('2d'); x.clearRect(0, 0, 1024, 384);
    function car() { x.beginPath(); x.moveTo(90, 270); x.lineTo(170, 268); x.quadraticCurveTo(230, 160, 380, 150); x.quadraticCurveTo(560, 140, 650, 190); x.lineTo(860, 220); x.quadraticCurveTo(940, 232, 940, 270); x.lineTo(90, 270); x.moveTo(250, 270); x.arc(250, 270, 46, 0, 7); x.moveTo(760, 270); x.arc(760, 270, 46, 0, 7); }
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,40,50,.35)'; x.lineWidth = 26; car(); x.stroke(); x.strokeStyle = '#ff3a45'; x.lineWidth = 9; car(); x.stroke(); x.strokeStyle = '#ffd5d8'; x.lineWidth = 3; car(); x.stroke();
    return tex(c);
  }
  function envTexture() { /* nachtlucht met warm licht van de hal, voor de spiegeling in de lak */
    var c = cv(1024, 512), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#182544'); g.addColorStop(.48, '#0b1222'); g.addColorStop(.52, '#2a2418'); g.addColorStop(1, '#070604'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    function soft(cx, cy, w, h, col, a) { var r = x.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, col); r.addColorStop(.5, col); r.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(cx, cy); x.scale(w, h); x.globalAlpha = a; x.fillStyle = r; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
    for (var i = 0; i < 8; i++) soft(64 + i * 128, 150, 70, 7, '#fff2dc', 1); for (i = 0; i < 6; i++) soft(90 + i * 170, 118, 60, 5, '#ffffff', 1); soft(512, 300, 400, 60, '#5a4a38', .9); soft(300, 400, 200, 40, '#d8d0c0', .5); soft(760, 400, 200, 40, '#d8d0c0', .5);
    soft(512, 60, 260, 40, '#dde8ff', .35); var t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; return t;
  }
  var pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(envTexture()).texture; pm.dispose();

  /* ---------- materialen ---------- */
  var M = {
    snow: new T.MeshStandardMaterial({ map: noiseTex(236, 14), color: 0xdfe6f0, roughness: .95 }),
    street: new T.MeshStandardMaterial({ map: noiseTex(90, 30, [30, 8]), color: 0x5a5f6a, roughness: .85 }),
    paving: new T.MeshStandardMaterial({ map: noiseTex(120, 30, [20, 12]), color: 0x6c6560, roughness: .9 }),
    fascia: new T.MeshStandardMaterial({ color: 0x8e9499, roughness: .6, metalness: .2 }),
    rib: new T.MeshStandardMaterial({ map: ribTex(), roughness: .6, metalness: .45 }),
    roof: new T.MeshStandardMaterial({ color: 0x24262b, roughness: .9 }),
    frame: new T.MeshStandardMaterial({ color: 0x0f1012, roughness: .5, metalness: .4 }),
    glass: new T.MeshPhysicalMaterial({ color: 0x8fb0c8, roughness: .04, metalness: .1, transparent: true, opacity: .22, envMapIntensity: 1.3, depthWrite: false, side: T.DoubleSide }),
    tiles: new T.MeshStandardMaterial({ map: tileTex(), roughness: .35, envMapIntensity: .9 }),
    brick: new T.MeshStandardMaterial({ map: brickTex(), roughness: .95 }),
    white: new T.MeshStandardMaterial({ color: 0xf1f1ee, roughness: .8 }),
    ceiling: new T.MeshStandardMaterial({ color: 0x1b1d21, roughness: .95, side: T.DoubleSide }),
    dome: new T.MeshStandardMaterial({ color: 0x2a3140, emissive: 0x1a2232, roughness: .6 }),
    alu: new T.MeshStandardMaterial({ color: 0xb9bcc1, roughness: .35, metalness: .9, side: T.DoubleSide }),
    bulb: new T.MeshBasicMaterial({ color: 0xffe9c8 }),
    led: new T.MeshBasicMaterial({ color: 0x3b8ff5 }),
    blueFrame: new T.MeshStandardMaterial({ color: 0x1d4f9c, roughness: .5 }),
    dark: new T.MeshStandardMaterial({ color: 0x15171b, roughness: .8 }),
    wood: new T.MeshStandardMaterial({ color: 0x6a4a2e, roughness: .7 }),
    hedge: new T.MeshStandardMaterial({ color: 0x1f3a22, roughness: 1 }),
    fence: new T.MeshStandardMaterial({ color: 0x0c0d10, roughness: .5, metalness: .5 }),
    tree: new T.MeshStandardMaterial({ color: 0x163a1f, roughness: 1 }),
    trunk: new T.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 1 }),
    neighbour: new T.MeshStandardMaterial({ color: 0x3a4250, roughness: .9, transparent: true, opacity: .35, depthWrite: false }),
    hit: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
    ring: new T.MeshBasicMaterial({ color: new T.Color(ACC), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })
  };
  var world = new T.Group(); scene.add(world);
  function box(w, h, d, mat, x, y, z, parent) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (parent || world).add(m); return m; }
  function plane(w, h, mat, x, y, z, rx, ry, parent) { var m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); (parent || world).add(m); return m; }

  /* ---------- terrein ---------- */
  var B = { x0: -10.5, x1: 10.5, z0: 0, z1: 60, h: 6.2 };
  plane(260, 260, KERST ? M.snow : M.paving, 0, -.02, 10, -Math.PI / 2);
  plane(120, 7, M.street, 0, 0, -21, -Math.PI / 2);                                     /* Postwagenstraat */
  var pad = plane(7, 18, M.paving, 6.5, .01, -9, -Math.PI / 2);                            /* geveegd pad van het hek naar de deur */
  if (!KERST) pad.visible = false;
  /* hek met open poort, haag en bordje */
  for (var fx = -20; fx <= 20; fx += .22) { if (fx > 2.2 && fx < 10.8) continue; box(.035, 1.7, .035, M.fence, fx, .85, -12); }
  box(40, .05, .05, M.fence, 0, 1.6, -12); box(40, .05, .05, M.fence, 0, .5, -12);
  [[2.2, -11.6, -.6], [10.8, -11.6, .6]].forEach(function (g) { var gate = new T.Group(); gate.position.set(g[0], 0, g[1]); gate.rotation.y = g[2]; world.add(gate); for (var k = 0; k < 4.2; k += .2) box(.035, 1.75, .035, M.fence, k * (g[2] > 0 ? -1 : 1), .9, 0, gate); box(4.2, .05, .05, M.fence, 2.1 * (g[2] > 0 ? -1 : 1), 1.7, 0, gate); });
  box(14, 1.2, .8, M.hedge, -13, .6, -12.6); box(.08, 2.2, .08, M.fence, -14, 1.1, -12.9); var bord = box(1.4, 1.0, .06, M.white, -14, 2.0, -12.9); bord.material = new T.MeshBasicMaterial({ map: letterTex('POSTWAGENSTRAAT 8', 512, 160, 44, '#1b2a44') });
  [-16, -18].forEach(function (x) { box(.08, 7, .08, M.alu, x, 3.5, -10); });
  /* buren als doorzichtige volumes, bomen klein */
  box(26, 6.5, 40, M.neighbour, 27, 3.25, 18); box(30, 5.5, 20, M.neighbour, -2, 2.75, -40); box(24, 5, 30, M.neighbour, -29, 2.5, 10);
  function tree(x, z, s) { var g = new T.Group(); g.position.set(x, 0, z); world.add(g); box(.25, 1.6, .25, M.trunk, 0, .8, 0, g); [[1.9, 2.6, 1.6], [1.5, 2.2, 3.1], [1.0, 1.8, 4.4]].forEach(function (c) { var m = new T.Mesh(new T.ConeGeometry(c[0], c[1], 9), M.tree); m.position.y = c[2]; g.add(m); }); if (KERST) { var cap = new T.Mesh(new T.ConeGeometry(.95, 1.2, 9), M.snow); cap.position.y = 4.95; g.add(cap); } g.scale.setScalar(s || 1); return g; }
  tree(-14, 6, 1.1); tree(-15, 16, .9); tree(-13.5, 28, 1.2); tree(-16, 40, 1); tree(16, 50, 1.1); tree(-6, -34, 1); tree(14, -33, .9);

  /* ---------- gebouw ---------- */
  box(B.x1 - B.x0 + .6, .35, B.z1 - B.z0 + .4, M.roof, 0, B.h, 30);                        /* dak */
  for (var di = 0; di < 5; di++) [-5, 5].forEach(function (dx) { box(2.2, .5, 2.2, M.dome, dx, B.h + .35, 8 + di * 11); });
  box(21.6, 1.35, .5, M.fascia, 0, 5.55, -.25);                                            /* luifelband voor */
  box(.5, 1.35, 60.5, M.fascia, 10.75, 5.55, 30);                                          /* luifelband westzijde */
  box(10.4, 1.25, 4.4, M.fascia, 5.8, 5.6, -2.2);                                          /* luifel bij de ingang: de band springt daar naar voren, met de letters op de rand */
  var col = new T.Mesh(new T.CylinderGeometry(.17, .17, 5, 20), M.alu); col.position.set(10.3, 2.5, -3.9); world.add(col);
  var letters = plane(9.4, 1.25, new T.MeshBasicMaterial({ map: letterTex('DRIVEWORKS', 1024, 140, 104, '#e8f3ff'), transparent: true }), 5.8, 5.6, -4.43, 0, Math.PI); letters.renderOrder = 2;
  box(8, .06, .06, M.alu, 5.8, 6.3, -4.9); [2.5, 4.5, 7, 9.2].forEach(function (lx) { var sl = new T.SpotLight(0xdfeeff, 3, 5, .95, .6, 1); sl.position.set(lx, 6.45, -5.1); sl.target.position.set(lx, 5.4, -4.4); world.add(sl); world.add(sl.target); });
  var letters2 = plane(9.4, 1.25, new T.MeshBasicMaterial({ map: letterTex('DRIVEWORKS', 1024, 140, 104, '#e8f3ff'), transparent: true }), 11.02, 5.55, 6, 0, Math.PI / 2); letters2.renderOrder = 2;
  box(2.5, 5, .3, M.rib, -9.25, 2.5, -.1);                                                 /* dichte plaat links */
  box(.3, 5, 60, M.rib, 10.5, 2.5, 30);                                                    /* westgevel */
  [14, 30, 46].forEach(function (z) { box(.05, 2.3, 1.1, M.dark, 10.34, 1.15, z); });
  box(21, 5, .3, M.brick, 0, 2.5, 60.1);                                                   /* achtergevel */
  box(.3, 5, 60, M.brick, -10.5, 2.5, 30);                                                 /* oostgevel */
  for (var wz = 12; wz < 56; wz += 8) { box(.2, 1.5, 1.5, M.blueFrame, -10.35, 3.2, wz); box(.08, 1.2, 1.2, M.glass, -10.25, 3.2, wz); }
  /* glazen voorgevel met zwarte stijlen, en de dubbele deur rechts */
  var gl = plane(18.5, 5, M.glass, 1.25, 2.5, 0); gl.renderOrder = 4;
  for (var mx = -8; mx <= 10.5; mx += 1.85) box(.12, 5, .22, M.frame, Math.min(mx, 10.44), 2.5, 0);
  box(18.6, .14, .22, M.frame, 1.25, 3.25, 0); box(18.6, .14, .22, M.frame, 1.25, 4.98, 0); box(18.6, .12, .22, M.frame, 1.25, .06, 0);
  box(.1, 2.4, .25, M.frame, 7.95, 1.2, 0); box(2.1, .1, .25, M.frame, 7.95, 2.42, 0); box(.18, .9, .05, M.alu, 7.72, 1.1, -.17); box(.18, .9, .05, M.alu, 8.18, 1.1, -.17);
  /* binnen: vloer, plafond, kolommen, richel met led, lampen, witte wand met neon, scherm */
  plane(21, 60, M.tiles, 0, .005, 30, -Math.PI / 2); plane(21, 60, M.ceiling, 0, B.h - .2, 30, Math.PI / 2);
  for (var cz = 0.3; cz < 60; cz += 6) { box(.28, 6, .28, M.frame, -10.2, 3, cz); box(.28, 6, .28, M.frame, 10.2, 3, cz); }
  [-8.5, -4.6, -.7, 3.2, 6.0].forEach(function (x) { box(.3, 6, .3, M.frame, x, 3, .45); });
  for (var tz = 3; tz < 58; tz += 4.5) [-7.5, -2.5, 2.5, 7.5].forEach(function (tx) { box(2.4, .06, .12, M.bulb, tx, B.h - .24, tz); }); /* tl-balken aan het plafond */
  box(18.5, .16, .5, M.frame, 1.25, 3.25, .5); box(18, .04, .06, M.led, 1.25, 3.35, .3);
  var lampPts = [];
  for (var lx = -6.2; lx <= 6.3; lx += 6.2) for (var lz = 5; lz < 58; lz += 9) { var cone = new T.Mesh(new T.ConeGeometry(.42, .34, 24, 1, true), M.alu); cone.position.set(lx, 5.1, lz); cone.rotation.x = Math.PI; world.add(cone); var bulb = new T.Mesh(new T.SphereGeometry(.09, 12, 8), M.bulb); bulb.position.set(lx, 4.98, lz); world.add(bulb); box(.02, .9, .02, M.frame, lx, 5.6, lz); lampPts.push([lx, 4.9, lz]); }
  box(.2, 3.4, 9, M.white, -10.2, 2.0, 26); var neon = plane(6.5, 2.4, new T.MeshBasicMaterial({ map: neonTex(), transparent: true }), -10.05, 2.3, 26, 0, Math.PI / 2); neon.renderOrder = 3;
  box(.12, 1.3, 2.2, M.dark, -10.2, 2.4, 36); plane(2.0, 1.1, new T.MeshBasicMaterial({ color: 0x1a3b6e }), -10.12, 2.4, 36, 0, Math.PI / 2);
  box(1.1, 2.2, .14, M.wood, -6, 1.1, 59.9); box(2.6, 3.2, 3.2, M.dark, 8, 1.6, 57);
  /* kerst: slinger met lampjes langs de band, kerstboom buiten en binnen, krans op de deur, sneeuw op de band en de luifel */
  var lights = null, flakes = null, tNow = 0;
  if (KERST) {
    box(21.8, .16, .55, M.snow, 0, 6.3, -.25); box(10.5, .14, 4.5, M.snow, 5.8, 6.3, -2.2); box(.55, .16, 60.5, M.snow, 10.75, 6.3, 30);
    var pts = [], cols = [], ph = [], warm = new T.Color(0xffd27a), cold = new T.Color(0xdff0ff), i;
    function strand(ax, ay, az, bx, by, bz, n) { for (i = 0; i <= n; i++) { var u = i / n; pts.push(ax + (bx - ax) * u, ay + (by - ay) * u - Math.abs(Math.sin(u * n * .5)) * .08, az + (bz - az) * u); var c = i % 3 ? warm : cold; cols.push(c.r, c.g, c.b); ph.push(Math.random() * 6.28); } }
    strand(-10.6, 4.85, -.55, .6, 4.85, -.55, 36); strand(.6, 4.85, -.55, .6, 4.85, -4.5, 13); strand(.6, 4.85, -4.6, 11, 4.85, -4.6, 34); strand(10.95, 4.85, 0, 10.95, 4.85, 60, 150);
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); lg.setAttribute('aPh', new T.Float32BufferAttribute(ph, 1));
    lights = new T.Points(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: glowTex() }, uS: { value: 26 * renderer.getPixelRatio() } },
      vertexShader: 'attribute float aPh; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uT; uniform float uS; void main(){ vC = color; vA = .55 + .45 * sin(uT * 2.2 + aPh); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uS * clamp(8.0 / -mv.z, .25, 2.5); }',
      fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * 1.6, t.a * vA); }' }));
    lights.frustumCulled = false; world.add(lights);
    function kerstboom(x, z, s) {
      var g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g); box(.3, .9, .3, M.trunk, 0, .45, 0, g);
      [[1.5, 2.0, 1.4], [1.2, 1.8, 2.5], [.8, 1.5, 3.5]].forEach(function (c) { var m = new T.Mesh(new T.ConeGeometry(c[0], c[1], 10), M.tree); m.position.y = c[2]; g.add(m); });
      var star = new T.Mesh(new T.OctahedronGeometry(.22), new T.MeshBasicMaterial({ color: 0xffe08a })); star.position.y = 4.35; g.add(star);
      var bp = [], bc = [], bph = [], pal = [new T.Color(0xff4a4a), new T.Color(0xffd27a), new T.Color(0x6fb6ff), new T.Color(0xffffff)];
      for (var q = 0; q < 90; q++) { var y = .9 + Math.random() * 3.2, r = (1.55 - (y - .9) * .4) * (.85 + Math.random() * .15), a = Math.random() * 6.283; bp.push(Math.cos(a) * r, y, Math.sin(a) * r); var c2 = pal[q % 4]; bc.push(c2.r, c2.g, c2.b); bph.push(Math.random() * 6.28); }
      var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bg.setAttribute('aPh', new T.Float32BufferAttribute(bph, 1));
      var bl = new T.Points(bg, lights.material); bl.frustumCulled = false; g.add(bl);
      return g;
    }
    kerstboom(-1.2, -5.2, .85); kerstboom(-8.8, 3.2, .9);
    var krans = new T.Mesh(new T.TorusGeometry(.42, .13, 10, 28), M.tree); krans.position.set(5.6, 2.2, -.2); world.add(krans);
    var strik = new T.Mesh(new T.SphereGeometry(.12, 10, 8), new T.MeshStandardMaterial({ color: 0xc8102e, roughness: .4 })); strik.position.set(5.6, 2.62, -.22); world.add(strik);
    /* sneeuwval buiten */
    var N = MOB ? 900 : 2200, sp = new Float32Array(N * 3), sv = new Float32Array(N);
    for (i = 0; i < N; i++) { sp[i * 3] = -34 + Math.random() * 68; sp[i * 3 + 1] = Math.random() * 22; sp[i * 3 + 2] = -46 + Math.random() * 46; sv[i] = .6 + Math.random() * .9; }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('aV', new T.BufferAttribute(sv, 1));
    flakes = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uMap: { value: glowTex() }, uS: { value: 9 * renderer.getPixelRatio() } },
      vertexShader: 'attribute float aV; uniform float uT; uniform float uS; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y - uT * aV, 22.0); p.x += sin(uT * .7 + position.z * .3 + position.y) * .6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = uS * clamp(6.0 / d, .3, 3.0); vA = clamp(1.0 - d / 70.0, .15, .9); }',
      fragmentShader: 'uniform sampler2D uMap; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(1.0, 1.0, 1.0, t.a * vA); }' }));
    flakes.frustumCulled = false; world.add(flakes);
  }

  /* ---------- licht ---------- */
  scene.add(new T.HemisphereLight(0x6f86b8, 0x2a2420, .9)); var amb = new T.AmbientLight(0xffe6c8, .22); scene.add(amb);
  var moon = new T.DirectionalLight(0x9fb4dd, .55); moon.position.set(-20, 30, -30); scene.add(moon);
  var hall = [];
  [[-3, 4.6, 6], [4, 4.6, 12], [-4, 4.6, 20], [3, 4.6, 30], [-3, 4.6, 42], [3, 4.6, 52]].forEach(function (p, i) { var pl = new T.PointLight(0xffe2bd, 1, 30, 1.4); pl.userData.k = i < 2 ? 5.5 : 4; pl.intensity = pl.userData.k * .45; pl.position.set(p[0], p[1], p[2]); scene.add(pl); hall.push(pl); });
  var spill = new T.PointLight(0xffd9a8, 1.6, 22, 1.8); spill.position.set(6, 3.6, -2.5); scene.add(spill);   /* warm licht dat uit de hal naar buiten valt */
  var spot = new T.SpotLight(0xffffff, 3.2, 18, .55, .5, 1.2); spot.position.set(-2, 5.6, 4); spot.target.position.set(-2.3, 0, 7.5); scene.add(spot); scene.add(spot.target);

  /* ---------- auto's in de hal ---------- */
  var SLOTS = { 'porsche-taycan': [-2.4, 7.4, -Math.PI / 2 + .32], 'lotus-evora-s': [-7.4, 9.2, -Math.PI / 2 + .3], 'mercedes-c300e-amg': [2.6, 9.4, -Math.PI / 2 + .3], 'bmw-x3-m-sport': [7.2, 9.6, -Math.PI / 2 + .3],
    'toyota-land-cruiser': [-7.4, 17.5, -Math.PI / 2 + .3], 'audi-q4-e-tron': [-2.4, 17.5, -Math.PI / 2 + .3], 'vw-tiguan': [2.6, 17.7, -Math.PI / 2 + .3], 'fiat-500e': [7.2, 17.9, -Math.PI / 2 + .3],
    'bmw-530e-touring': [-7.4, 26, -Math.PI / 2 + .3], 'citroen-c5': [-2.4, 26, -Math.PI / 2 + .3], 'kia-proceed': [2.6, 26.2, -Math.PI / 2 + .3], 'mini-cooper': [7.2, 26.4, -Math.PI / 2 + .3] };
  var FILLERS = ['vw-tiguan', 'fiat-500e', 'bmw-530e-touring', 'citroen-c5', 'kia-proceed', 'mini-cooper'];
  var picks = [], hits = [], ringTex = null;
  var glowT = null;
  function lampSprite(pos, col, sc, par) { if (!glowT) glowT = glowTex(); var sp = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: col, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); sp.position.copy(pos); sp.scale.set(sc, sc * .45, 1); sp.renderOrder = 6; par.add(sp); return sp; }
  function place(group, L, W, H, slot, idx, name, car) {
    var hold = new T.Group(); hold.position.set(slot[0], 0, slot[1]); hold.rotation.y = slot[2]; hold.add(group); world.add(hold);
    var sh = new T.Mesh(new T.PlaneGeometry(L * 1.15, W * 1.3), new T.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: .85 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; sh.renderOrder = 1; hold.add(sh);
    if (idx != null) {
      var hb = new T.Mesh(new T.BoxGeometry(L + .3, H + .2, W + .3), M.hit); hb.position.y = H / 2; hold.add(hb); hb.userData.idx = idx; hits.push(hb);
      var rg = new T.Mesh(new T.RingGeometry(Math.max(L, W) * .62, Math.max(L, W) * .64, 64), M.ring.clone()); rg.rotation.x = -Math.PI / 2; rg.position.y = .02; rg.renderOrder = 2; hold.add(rg);
      var pk = picks[idx] = { hold: hold, ring: rg, name: name, L: L, H: H, car: car, lamps: [], exh: [], lit: 0, run: 0 };
      if (car && car.lamps) { car.lamps.head.forEach(function (p) { pk.lamps.push(lampSprite(p, 0xdfe9ff, .9, group)); }); car.lamps.tail.forEach(function (p) { pk.lamps.push(lampSprite(p, 0xff2a2a, .7, group)); }); }
      if (car && car.exhausts) car.exhausts.forEach(function (e) { pk.exh.push(lampSprite(e.pos, 0xff9a3c, .5, group)); });
    }
    return hold;
  }
  var shTex = null; function shadowTex() { if (shTex) return shTex; var c = cv(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); shTex = tex(c); return shTex; }
  function codeCar(id, idx, name) { if (!window.BVCar.has(id)) return; var c = window.BVCar.build(id); c.uni.s.value.x = 99; c.lines.visible = false; place(c.group, c.L, c.W, c.H, SLOTS[id], idx, name, c); }
  CARS.forEach(function (c, i) { if (!c.scan) codeCar(c.id, i, c.brand + ' ' + c.model); });
  FILLERS.forEach(function (id) { codeCar(id, null); });
  /* de scan van de Taycan komt erbij zodra het modelbestand binnen is (gedeeld met de showroom) */
  (function () {
    var ti = -1; CARS.forEach(function (c, i) { if (c.scan) ti = i; }); if (ti < 0) return;
    var c = CARS[ti], mk = c.id + (MOB ? '-m' : ''), rec = window.BVLoad('js/models/' + mk + '.js?v=' + (SITE.v || 1), (window.BV_SIZES || {})[mk]);
    function use() { var md = window.BV_MODELS && window.BV_MODELS[c.id]; if (!md) return; var car = window.BVCar.buildScan(c.id, md); car.uni.s.value.x = 99; car.lines.visible = false; if (car.glow) car.glow.value = 1.1; place(car.group, car.L, car.W, car.H, SLOTS[c.id], ti, c.brand + ' ' + c.model, car); if (!flying && focus < 0) light(ti, 1); }
    if (rec.done) { if (rec.ok) use(); } else { var prev = rec.cb; rec.cb = function () { if (prev) prev(rec); if (rec.done && rec.ok) use(); }; }
  })();

  /* ---------- camera: eerst de rit naar binnen, daarna draaien en klikken ---------- */
  var PATH = [ /* [tijd, positie, kijkpunt] */
    [0, [9.6, 1.75, -24.5], [-.5, 2.9, 6]], [2.4, [9.6, 1.75, -24.5], [-.5, 2.9, 6]], [6.5, [7.4, 1.55, -9.5], [2, 2.0, 6]], [9.6, [8.0, 1.45, -1.4], [2, 1.2, 10]],
    [12.2, [6.8, 1.6, 3.4], [-1.5, 1.0, 12]], [15, [4.4, 2.6, 2.4], [-1.6, .9, 13]] ];
  var HOME = { az: 2.75, el: .19, r: MOB ? 15 : 12.5, tx: -1.6, ty: .9, tz: 13 }, orbit = Object.assign({}, HOME), goal = null, focus = -1, t = 0, flying = true, drag = null, pts = {}, pinch = null, hover = -1, started = false;
  var ray = new T.Raycaster(), ndc = new T.Vector2(), lookAt = new T.Vector3();
  function ez(u) { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }
  function flyCam(tt) {
    var i = 0; while (i < PATH.length - 2 && tt > PATH[i + 1][0]) i++;
    var a = PATH[i], b = PATH[i + 1], u = ez((tt - a[0]) / (b[0] - a[0]));
    camera.position.set(a[1][0] + (b[1][0] - a[1][0]) * u, a[1][1] + (b[1][1] - a[1][1]) * u, a[1][2] + (b[1][2] - a[1][2]) * u);
    lookAt.set(a[2][0] + (b[2][0] - a[2][0]) * u, a[2][1] + (b[2][1] - a[2][1]) * u, a[2][2] + (b[2][2] - a[2][2]) * u); camera.lookAt(lookAt);
    /* het glas wordt doorzichtig als de camera erdoorheen gaat */
    M.glass.opacity = .22 * (1 - ez((tt - 9.2) / 1.6)) + .06;
    if (tt >= PATH[PATH.length - 1][0]) { flying = false; syncOrbitFromCam(); hint.classList.remove('gone'); welcome(); }
  }
  function syncOrbitFromCam() { var dx = camera.position.x - orbit.tx, dz = camera.position.z - orbit.tz, dy = camera.position.y - orbit.ty; orbit.r = Math.hypot(dx, dy, dz); orbit.az = Math.atan2(dz, dx); orbit.el = Math.asin(dy / orbit.r); }
  function placeCam() {
    var ce = Math.cos(orbit.el); camera.position.set(orbit.tx + Math.cos(orbit.az) * ce * orbit.r, orbit.ty + Math.sin(orbit.el) * orbit.r, orbit.tz + Math.sin(orbit.az) * ce * orbit.r);
    /* binnen de hal blijven */
    camera.position.x = Math.max(B.x0 + 1.2, Math.min(B.x1 - 1.2, camera.position.x)); camera.position.z = Math.max(1.2, Math.min(B.z1 - 1.5, camera.position.z)); camera.position.y = Math.max(.6, Math.min(5.4, camera.position.y));
    camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
  }
  function resize() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 56 : 40; camera.updateProjectionMatrix(); }
  function skipFly() { if (!flying) return; flying = false; t = 99; var e = PATH[PATH.length - 1]; camera.position.fromArray(e[1]); camera.lookAt(e[2][0], e[2][1], e[2][2]); M.glass.opacity = .06; syncOrbitFromCam(); hint.classList.remove('gone'); welcome(); }
  /* binnen: de lampen van de hal gaan vol aan en de Taycan knipoogt */
  var hallK = .45, hallT = .45, welcomed = false;
  function welcome() { if (welcomed) return; welcomed = true; hallT = 1; CARS.forEach(function (c, i) { if (c.scan && picks[i]) light(i, 1); }); }
  function light(i, on) { var p = picks[i]; if (!p) return; p.lit = on; }
  function focusCar(i) {
    var p = picks[i]; if (!p) return; var c = CARS[i]; if (focus >= 0 && focus !== i) { light(focus, 0); stopEngine(); }
    focus = i; light(i, 1); var dir = new T.Vector3(-Math.cos(p.hold.rotation.y), 0, Math.sin(p.hold.rotation.y)), az = Math.atan2(dir.z, dir.x) + .62;
    goal = { az: az, el: MOB ? .2 : .14, r: Math.max(5.2, p.L * 1.35) * (MOB ? 1.75 : 1), tx: p.hold.position.x, ty: MOB ? -p.H * .9 : p.H * .45, tz: p.hold.position.z }; /* op de telefoon kijkt de camera lager, zodat de auto boven het paneel staat */
    document.body.classList.toggle('no-snd', !c.snd); document.body.classList.toggle('no-int', !c.int.length); wrap.classList.add('is-focus');
    var pn = document.getElementById('gPanel'); pn.hidden = false; document.getElementById('gpBrand').textContent = c.brand + ' · ' + c.engine; document.getElementById('gpModel').textContent = c.model;
    var sv = function (k) { for (var q = 0; q < c.specs.length; q++) if (c.specs[q][0].indexOf(k) === 0) return c.specs[q][1]; return ''; };
    document.getElementById('gpChips').innerHTML = [[sv('Vermogen') || (c.electric ? 'Elektrisch' : ''), sv('Vermogen') ? 'Vermogen' : 'Aandrijving'], [sv('Kilometerstand') || sv('Carrosserie'), sv('Kilometerstand') ? 'Stand' : 'Model'], [sv('Bouwjaar') || 'Showroom', sv('Bouwjaar') ? 'Bouwjaar' : 'Gezien in de'], [c.price.replace(',-', ''), 'Prijs']].map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('');
    document.getElementById('gpStart').querySelector('span').textContent = 'Start motor'; label.classList.remove('on'); hint.classList.add('gone');
  }
  function unfocus() { if (focus < 0) return; stopEngine(); light(focus, 0); focus = -1; goal = Object.assign({}, HOME); wrap.classList.remove('is-focus'); document.getElementById('gPanel').hidden = true; CARS.forEach(function (c, i) { if (c.scan) light(i, 1); }); }
  /* de motor starten in de hal: opname van de auto, uitlaat gloeit, de auto trilt */
  var eng = { a: null, on: false, t: 0 }, nowSnd = null;
  function startEngine() {
    var c = CARS[focus]; if (!c || !c.snd) return; if (eng.on) return stopEngine();
    if (!eng.a) eng.a = new Audio(); eng.a.src = 'audio/' + c.snd + '-start.mp3'; eng.a.currentTime = 0; var pr = eng.a.play(); if (pr && pr.catch) pr.catch(function () { });
    eng.on = true; eng.t = 0; document.getElementById('gpStart').querySelector('span').textContent = 'Zet uit';
  }
  function stopEngine() { if (!eng.on) return; eng.on = false; if (eng.a) { eng.a.pause(); } var b = document.getElementById('gpStart'); if (b) b.querySelector('span').textContent = 'Start motor'; }
  document.getElementById('gpStart').onclick = startEngine;
  document.getElementById('gpBack').onclick = unfocus;
  document.getElementById('gpStudio').onclick = function () { if (focus >= 0) toStudio(focus); };
  document.getElementById('gpIn').onclick = function () { if (focus >= 0) toStudio(focus, true); };
  document.getElementById('gpRide').onclick = function () { if (focus >= 0 && window.BVX) window.BVX.select(focus); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wrap.hidden) unfocus(); });
  canvas.addEventListener('pointerdown', function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0 }; if (flying && t > 2.5) skipFly(); if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', function (e) {
    if (drag && pts[e.pointerId]) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var ids = Object.keys(pts);
      if (ids.length === 2) { var d = Math.hypot(pts[ids[0]].x - pts[ids[1]].x, pts[ids[0]].y - pts[ids[1]].y); if (pinch) orbit.r = Math.min(22, Math.max(5, orbit.r * pinch / d)); pinch = d; return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (!flying) { orbit.az += dx * .005; orbit.el = Math.max(.04, Math.min(.75, orbit.el + dy * .004)); hint.classList.add('gone'); }
      return;
    }
    if (!flying) pick(e.clientX, e.clientY, false);
  });
  function up(e) { var moved = drag ? drag.moved : 99; delete pts[e.pointerId]; pinch = null; if (!Object.keys(pts).length) drag = null; if (moved < 8 && !flying) pick(e.clientX, e.clientY, true); }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; pinch = null; drag = null; });
  canvas.addEventListener('wheel', function (e) { if (e.ctrlKey || Math.abs(e.deltaY) >= 40) { e.preventDefault(); orbit.r = Math.min(22, Math.max(5, orbit.r * (1 + e.deltaY * .0015))); } }, { passive: false });
  function pick(cx, cy, click) {
    var r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    var hit = ray.intersectObjects(hits, false)[0], idx = hit ? hit.object.userData.idx : -1;
    if (idx !== hover) { hover = idx; canvas.style.cursor = idx >= 0 ? 'pointer' : ''; }
    if (idx >= 0) { var c = CARS[idx]; label.innerHTML = '<b>' + c.brand + ' ' + c.model + '</b><span>' + c.price + (click ? '' : ' · tik om te bekijken') + '</span>'; label.style.left = (cx - r.left) + 'px'; label.style.top = (cy - r.top) + 'px'; label.classList.add('on'); }
    else label.classList.remove('on');
    if (click && idx >= 0 && idx !== focus) focusCar(idx);
  }
  /* ---------- naar de showroom en terug ---------- */
  var paused = false, fade = document.getElementById('gFade');
  function toStudio(i, inside) {
    if (!window.BVX) return; stopEngine(); fade.classList.add('on'); label.classList.remove('on');
    setTimeout(function () { wrap.hidden = true; paused = true; document.body.classList.add('in-showroom'); window.BVX.pause(false); window.BVX.select(i); window.dispatchEvent(new Event('resize')); setTimeout(function () { fade.classList.remove('on'); if (inside) { var b = document.getElementById('btnIn'); if (b) b.click(); } }, 60); }, 420);
  }
  var choose = focusCar;
  window.BVG = { back: function () {
    fade.classList.add('on'); setTimeout(function () { if (window.BVX) window.BVX.pause(true); document.body.classList.remove('in-showroom'); wrap.hidden = false; paused = false; resize(); setTimeout(function () { fade.classList.remove('on'); }, 60); }, 420);
  }, scene: scene, choose: choose, studio: toStudio, focus: function () { return focus; }, unfocus: unfocus, start: startEngine, skip: skipFly, orbit: orbit, cam: camera, setT: function (v) { t = v; flying = true; flyCam(t); }, snap: function (dtMs) { step((dtMs || 16) / 1000); return canvas.toDataURL('image/jpeg', .85); }, picks: picks };
  var btnBack = document.getElementById('btnGarage'); if (btnBack) btnBack.onclick = window.BVG.back;

  /* ---------- lus ---------- */
  var last = performance.now(), lamp = document.getElementById('loader');
  function step(dt) {
    tNow += dt; if (flying) { t += dt; flyCam(t); } else {
      if (goal) { var k = Math.min(1, dt * 3.2), da = Math.atan2(Math.sin(goal.az - orbit.az), Math.cos(goal.az - orbit.az)); orbit.az += da * k; ['el', 'r', 'tx', 'ty', 'tz'].forEach(function (q) { orbit[q] += (goal[q] - orbit[q]) * k; }); if (Math.abs(da) < .004 && Math.abs(goal.r - orbit.r) < .02) goal = null; }
      if (!orbit.free) placeCam();
    }
    hallK += (hallT - hallK) * Math.min(1, dt * 1.4); hall.forEach(function (l) { l.intensity = l.userData.k * hallK; });
    if (eng.on) { eng.t += dt; if (eng.a && eng.a.ended) { eng.on = false; document.getElementById('gpStart').querySelector('span').textContent = 'Start motor'; } }
    picks.forEach(function (p, i) { if (!p) return; var want = i === hover && i !== focus ? .9 : 0; p.ring.material.opacity += (want - p.ring.material.opacity) * Math.min(1, dt * 8);
      var lk = p.lit ? 1 : 0, hot = eng.on && i === focus ? Math.max(0, 1 - eng.t / 3.2) : 0;
      p.lamps.forEach(function (sp, q) { sp.material.opacity += (lk * (q < p.lamps.length / 2 ? .85 : .6) - sp.material.opacity) * Math.min(1, dt * 6); });
      p.exh.forEach(function (sp) { sp.material.opacity = hot * (.5 + Math.random() * .5); var sc = .3 + hot * .5; sp.scale.set(sc, sc * .6, 1); });
      if (p.car) { if (p.car.head) p.car.head.emissiveIntensity += (lk * 2.2 - p.car.head.emissiveIntensity) * Math.min(1, dt * 6); if (p.car.tail) p.car.tail.emissiveIntensity += (lk * 1.4 - p.car.tail.emissiveIntensity) * Math.min(1, dt * 6); if (p.car.glow) p.car.glow.value += (lk * 1.2 - p.car.glow.value) * Math.min(1, dt * 6); }
      var vib = eng.on && i === focus ? .004 + hot * .006 : 0; p.hold.position.y = vib * (Math.random() - .5); p.hold.rotation.x = vib * (Math.random() - .5) * .6;
    });
    if (lights) lights.material.uniforms.uT.value = tNow; if (flakes) flakes.material.uniforms.uT.value = tNow;
    renderer.render(scene, camera);
  }
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(.05, (now - last) / 1000); last = now; if (paused || wrap.hidden) return;
    if (!started) { started = true; if (lamp) { lamp.classList.add('done'); setTimeout(function () { lamp.hidden = true; }, 450); } }
    step(dt);
  }
  resize(); window.addEventListener('resize', resize); if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  flyCam(0); requestAnimationFrame(frame);
})();
