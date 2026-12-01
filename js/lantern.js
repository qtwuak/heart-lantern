/* Heart Lantern 心燈 - the lanterns: the 3D hero lantern, the distant sky lanterns and the scroll release scene. */
window.HL = window.HL || {};
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var MOOD = { 0: "#ff6a2c", 1: "#6f6cf0", 2: "#4f93f5", 3: "#a678e0", 4: "#ffab2e", 5: "#ff7a38" };

  /* ---------- a small paper lantern sprite, reused by both 2D canvases ---------- */
  function sprite(hue) {
    var c = document.createElement("canvas"); c.width = 160; c.height = 220;
    var g = c.getContext("2d");
    var halo = g.createRadialGradient(80, 100, 10, 80, 100, 80);
    halo.addColorStop(0, hue + "88"); halo.addColorStop(1, hue + "00");
    g.fillStyle = halo; g.fillRect(0, 0, 160, 220);
    var body = g.createRadialGradient(80, 118, 4, 80, 105, 58);
    body.addColorStop(0, "#fff3c4"); body.addColorStop(.45, hue); body.addColorStop(1, "#8d2038");
    g.fillStyle = body; g.beginPath(); g.ellipse(80, 102, 44, 48, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(90,15,30,.35)"; g.lineWidth = 1.5;
    [10, 25, 38].forEach(function (rx) { g.beginPath(); g.ellipse(80, 102, rx, 47, 0, 0, 7); g.stroke(); });
    g.fillStyle = "#c58b3b"; g.fillRect(62, 50, 36, 8); g.fillRect(62, 146, 36, 8);
    g.strokeStyle = hue; g.lineWidth = 2;
    for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(80, 154); g.lineTo(80 + i * 4, 188 - Math.abs(i) * 3); g.stroke(); }
    return c;
  }
  var SPRITES = ["#ff6a3d", "#ffb547", "#ff7f9f", "#ff8c42"].map(sprite);

  function fit(cv) {
    var d = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }

  /* ---------- background sky: stars and far-off lanterns drifting up ---------- */
  var bg = $("#sky"), B = null, stars = [], far = [];
  function seed() {
    B = fit(bg); stars = []; far = [];
    for (var i = 0; i < Math.round(B.w * B.h / 7000); i++) stars.push({ x: Math.random() * B.w, y: Math.random() * B.h * .8, r: Math.random() * 1.2 + .2, p: Math.random() * 7 });
    var n = B.w < 700 ? 7 : 16;
    for (var j = 0; j < n; j++) far.push({ x: Math.random() * B.w, y: Math.random() * B.h, s: Math.pow(Math.random(), 2) * .26 + .09, p: Math.random() * 7, k: j % 4 });
  }
  function drawBg(t, dt) {
    var g = B.g, dawn = document.documentElement.getAttribute("data-sky") === "dawn";
    g.clearRect(0, 0, B.w, B.h);
    g.fillStyle = dawn ? "#fff" : "#fff1d6";
    stars.forEach(function (s) { g.globalAlpha = (dawn ? .35 : .7) * (.55 + .45 * Math.sin(t * .9 + s.p)); g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); });
    var home = document.body.dataset.page === "home" || document.body.dataset.page === "lanterns";
    far.forEach(function (l) {
      l.y -= dt * (8 + l.s * 40); if (l.y < -80) { l.y = B.h + 60; l.x = Math.random() * B.w; }
      var w = 160 * l.s, hh = 220 * l.s;
      g.globalAlpha = home ? .85 : .28;
      g.drawImage(SPRITES[l.k], l.x + Math.sin(t * .35 + l.p) * 14 - w / 2, l.y - hh / 2, w, hh);
    });
    g.globalAlpha = 1;
  }

  /* ---------- scroll scene: one lantern is written, lit, then released ---------- */
  var rc = $("#release"), R = null;
  function drawRelease(p, t) {
    if (!R) return;
    var g = R.g, w = R.w, h = R.h; g.clearRect(0, 0, w, h);
    var wide = w > 820, cx = wide ? w * .72 : w * .5;
    var lit = clamp((p - .28) / .3, 0, 1), up = clamp((p - .64) / .36, 0, 1);
    var size = Math.min(w * (wide ? .38 : .7), h * (wide ? .8 : .5)) / 220;
    var cy = (wide ? h * .52 : h * .32) - up * up * h * .55, s = size * (1 - up * .55);
    var sway = reduce ? 0 : Math.sin(t * 1.1) * .035;
    g.save(); g.translate(cx, cy); g.rotate(sway); g.scale(s, s); g.translate(-80, -102);
    g.globalAlpha = .22 + lit * .78; g.drawImage(SPRITES[0], 0, 0);
    g.globalAlpha = 1 - clamp(up * 2, 0, 1);
    g.fillStyle = "#fff6e6"; g.font = "700 22px 'LXGW WenKai TC', serif"; g.textAlign = "center";
    var word = "放下吧", n = Math.ceil(clamp(p / .26, 0, 1) * word.length);
    for (var i = 0; i < n; i++) g.fillText(word[i], 80, 84 + i * 25);
    g.restore();
    for (var k = 0; k < 14; k++) {
      var q = clamp((up - k * .025) / .7, 0, 1); if (!q) continue;
      var x = ((k * 137) % 100) / 100 * w, y = h + 80 - q * (h * (.5 + (k % 5) * .14)), z = .22 + (k % 4) * .08;
      g.globalAlpha = Math.min(1, q * 3) * .8; g.drawImage(SPRITES[k % 4], x - 80 * z, y - 110 * z, 160 * z, 220 * z);
    }
    g.globalAlpha = 1;
  }

  /* ---------- hero: the 3D lantern ---------- */
  var lamp = $("#lamp"), L = null;
  function paperTexture() {
    var c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
    var g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 2048, 1024);
    for (var i = 0; i < 9000; i++) { /* paper fibres */
      g.strokeStyle = "rgba(120,60,20," + (Math.random() * .09) + ")"; g.lineWidth = Math.random() * 1.6;
      var x = Math.random() * 2048, y = Math.random() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 26 - 13, y + Math.random() * 26 - 13); g.stroke();
    }
    g.fillStyle = "rgba(70,8,18,.82)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "700 230px 'LXGW WenKai TC', 'Noto Serif TC', serif";
    [[512, "心燈"], [1536, "安心"]].forEach(function (s) { g.fillText(s[1][0], s[0], 375); g.fillText(s[1][1], s[0], 640); });
    return c;
  }
  function build3d() {
    if (!window.THREE || !lamp) return false;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    lamp.appendChild(renderer.domElement);
    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
    cam.position.set(0, 0, 11);
    var pivot = new THREE.Group(); pivot.position.y = 5; scene.add(pivot);
    var body = new THREE.Group(); body.position.y = -5; pivot.add(body);

    var pts = [], N = 48;
    for (var i = 0; i <= N; i++) { var v = i / N, a = (v - .5) * Math.PI * .8; pts.push(new THREE.Vector2(1.62 * Math.cos(a), Math.sin(a) * 1.42)); }
    var geo = new THREE.LatheGeometry(pts, 160);
    var tex = new THREE.CanvasTexture(paperTexture()); tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    var mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, tint: { value: new THREE.Color(MOOD[0]) }, time: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vP=-mv.xyz; gl_Position=projectionMatrix*mv; }",
      fragmentShader: "uniform sampler2D map; uniform vec3 tint; uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vP;" +
        "void main(){ float facing=abs(dot(normalize(vN),normalize(vP)));" +
        " float flick=0.96+0.025*sin(time*7.3)+0.015*sin(time*13.1);" +
        " float core=pow(facing,2.4)*exp(-pow((vUv.y-0.4)*2.3,2.0));" +
        " vec3 col=mix(tint*vec3(0.42,0.2,0.34), tint, pow(facing,0.8));" +
        " col=mix(col, vec3(1.0,0.9,0.58), core*0.9*flick);" +
        " float rib=abs(fract(vUv.x*20.0)-0.5)*2.0;" +
        " col*=1.0-0.26*smoothstep(0.84,1.0,rib); col+=tint*0.09*(1.0-rib);" +
        " float hoop=smoothstep(0.93,1.0,abs(fract(vUv.y*9.0)-0.5)*2.0); col*=1.0-0.09*hoop;" +
        " vec3 ink=texture2D(map,vUv).rgb; col*=mix(vec3(1.0),ink,0.94);" +
        " gl_FragColor=vec4(col*(0.94+0.06*flick),1.0); }"
    });
    var paper = new THREE.Mesh(geo, mat); body.add(paper);

    var wood = new THREE.MeshStandardMaterial({ color: 0x4a1420, roughness: .45, metalness: .2 });
    var gold = new THREE.MeshStandardMaterial({ color: 0xe2a94f, roughness: .3, metalness: .65, emissive: 0x3a2006 });
    var capR = pts[0].x, capY = pts[N].y;
    function cyl(r1, r2, h, y, m) { var c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 64), m); c.position.y = y; body.add(c); return c; }
    [1, -1].forEach(function (s) {
      cyl(capR * 1.04, capR * 1.04, .3, s * (capY + .13), wood);
      cyl(capR * 1.08, capR * 1.08, .05, s * (capY + .02), gold);
      cyl(capR * 1.08, capR * 1.08, .05, s * (capY + .26), gold);
    });
    cyl(.018, .018, 6, capY + 3.25, gold);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 16), gold); knot.position.y = -capY - .55; body.add(knot);
    cyl(.012, .012, .3, -capY - .38, gold);
    var tassel = new THREE.Group(); tassel.position.y = -capY - .62; body.add(tassel);
    var silk = new THREE.LineBasicMaterial({ color: 0xff7a4d, transparent: true, opacity: .85 });
    for (var k = 0; k < 90; k++) {
      var an = Math.random() * 6.283, rr = Math.sqrt(Math.random());
      var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(an) * rr * .11, -.45, Math.sin(an) * rr * .11),
        new THREE.Vector3(Math.cos(an) * rr * .17, -1.05 - Math.random() * .18, Math.sin(an) * rr * .17)]), silk);
      tassel.add(line);
    }
    scene.add(new THREE.HemisphereLight(0xffe0b0, 0x201040, .9));
    var key = new THREE.DirectionalLight(0xffffff, .8); key.position.set(3, 4, 5); scene.add(key);

    function size() {
      var w = lamp.clientWidth, h = lamp.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      var t = Math.tan(cam.fov * Math.PI / 360);
      cam.position.z = Math.max(3.1 / t, 2.25 / (t * cam.aspect));
      cam.position.y = -.35; cam.updateProjectionMatrix();
    }
    size();
    var st = { ang: reduce ? 0 : .09, vel: 0, spin: 0, spinV: .12, drag: false, x: 0, tint: new THREE.Color(MOOD[0]) };
    lamp.addEventListener("pointerdown", function (e) { st.drag = true; st.x = e.clientX; lamp.setPointerCapture(e.pointerId); });
    lamp.addEventListener("pointermove", function (e) {
      if (!st.drag) return; var dx = e.clientX - st.x; st.x = e.clientX;
      st.vel = clamp(st.vel + dx * .0016, -.5, .5); st.spinV = clamp(st.spinV + dx * .012, -3, 3);
    });
    ["pointerup", "pointercancel"].forEach(function (n) { lamp.addEventListener(n, function () { st.drag = false; }); });

    L = {
      st: st, size: size,
      refont: function () { tex.image = paperTexture(); tex.needsUpdate = true; },
      draw: function (t, dt) {
        if (!reduce) {
          st.vel += (-st.ang * 4.2 - st.vel * .9 + Math.sin(t * .7) * .035) * dt;
          st.ang = clamp(st.ang + st.vel * dt, -.22, .22);
          st.spinV += (.14 - st.spinV) * dt * 1.2; st.spin += st.spinV * dt;
        }
        pivot.rotation.z = st.ang; body.rotation.y = -Math.PI / 2 - .1 + (reduce ? 0 : Math.sin(st.spin * .8) * .55 + st.vel);
        tassel.rotation.z = -st.vel * .7;
        mat.uniforms.time.value = reduce ? 0 : t; mat.uniforms.tint.value.lerp(st.tint, reduce ? 1 : .07);
        renderer.render(scene, cam);
      }
    };
    return true;
  }
  var has3d = build3d();
  if (!has3d && lamp) {
    var flat = sprite(MOOD[0]); flat.className = "flat"; lamp.appendChild(flat);
  }
  if (L && document.fonts && document.fonts.load) document.fonts.load("700 100px 'LXGW WenKai TC'", "心燈安放下吧").then(function () { L.refont(); kick(); }).catch(function () {});

  /* ---------- manifesto: words light up as you read ---------- */
  var man = $("#manifesto"), words = [];
  if (man) {
    var txt = man.textContent.trim().split(/\s+/); man.textContent = "";
    txt.forEach(function (w) { var s = document.createElement("span"); s.textContent = w; man.appendChild(s); man.appendChild(document.createTextNode(" ")); words.push(s); });
  }
  var ritual = $("#ritual"), steps = [];
  if (ritual) steps = Array.prototype.slice.call(ritual.querySelectorAll("li"));
  function scrollScene(t) {
    if (document.body.dataset.page !== "home") return;
    var vh = window.innerHeight;
    var mr = man.getBoundingClientRect(), mp = clamp((vh * .85 - mr.top) / (mr.height + vh * .3), 0, 1), n = Math.round(mp * words.length);
    words.forEach(function (w, i) { w.classList.toggle("on", reduce || i < n); });
    var rr = ritual.getBoundingClientRect();
    if (rr.bottom < 0 || rr.top > vh) return;
    var p = reduce ? .5 : clamp(-rr.top / Math.max(1, rr.height - vh), 0, 1);
    var idx = p < .3 ? 0 : p < .64 ? 1 : 2;
    steps.forEach(function (s, i) { s.classList.toggle("on", reduce || i === idx); });
    drawRelease(p, t);
  }

  /* ---------- the "what do you need" list: a lantern follows the pointer ---------- */
  var follow = $("#follow"), needs = $("#needs");
  if (follow && needs && !reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var cache = {};
    needs.addEventListener("pointerover", function (e) {
      var a = e.target.closest("a"); if (!a) return; var hue = a.dataset.hue;
      if (!cache[hue]) cache[hue] = sprite(hue);
      follow.textContent = ""; follow.appendChild(cache[hue]); follow.classList.add("on");
    });
    needs.addEventListener("pointermove", function (e) { follow.style.transform = "translate(" + (e.clientX - 80) + "px," + (e.clientY - 120) + "px) rotate(" + clamp(e.movementX, -12, 12) + "deg)"; });
    needs.addEventListener("pointerleave", function () { follow.classList.remove("on"); });
  }

  /* ---------- one loop ---------- */
  var last = 0, running = false;
  function frame(ms) {
    var t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
    if (B) drawBg(t, reduce ? 0 : dt);
    if (L && document.body.dataset.page === "home" && window.scrollY < window.innerHeight * 1.1) L.draw(t, dt);
    scrollScene(t);
    if (!reduce && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function resize() { seed(); if (rc && rc.clientWidth) R = fit(rc); if (L) L.size(); kick(); }
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(resize, 120); });
  window.addEventListener("scroll", function () { if (reduce) kick(); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });

  HL.sky = {
    setHorizon: function (hex) { document.documentElement.style.setProperty("--horizon", hex); },
    setMood: function (v) { if (L) { L.st.tint.set(MOOD[v] || MOOD[0]); if (v && !reduce) L.st.vel += .06; kick(); } },
    refresh: function () { kick(); }
  };
  HL.onRoute = function () { requestAnimationFrame(resize); };
  seed();
})();
