// Three.js studio behind the page. One object sits in each section's .slot,
// so the 3D and the text always line up.
window.makeStudio = function (canvas) {
  const T = THREE, R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const slots = [...document.querySelectorAll('.slot')], FOV = 26;

  /* ---------------- objects placed in slots ---------------- */
  // Perspective camera set so that 1 world unit = 1 CSS pixel at z = 0.
  function slotWorld(S, objs, fit, tick) {
    const C = new T.PerspectiveCamera(FOV, 1, 10, 20000);
    R.localClippingEnabled = true;
    // every object is drawn twice: solid below a rising scan line, wireframe above it
    const INK = 0x0b2130, bars = {};
    for (const k in objs) {
      const o = objs[k], below = new T.Plane(new T.Vector3(0, -1, 0), 0), above = new T.Plane(new T.Vector3(0, 1, 0), 0), mats = new Map(), wire = new T.LineBasicMaterial({ color: INK, transparent: true, opacity: .5, clippingPlanes: [above] }), lines = [], ms = [];
      o.traverse(m => { if (m.isMesh) ms.push(m); });
      for (const m of ms) { if (!mats.has(m.material)) { const c = m.material.clone(); c.clippingPlanes = [below]; mats.set(m.material, c); } m.material = mats.get(m.material); const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 14), wire); m.add(l); lines.push(l); }
      const bar = new T.Mesh(new T.PlaneGeometry(2.7, .014), new T.MeshBasicMaterial({ color: 0xf2640f, transparent: true, depthTest: false })); bar.renderOrder = 9; S.add(bar);
      bars[k] = { below, above, lines, bar, from: null }; S.add(o);
    }
    // drifting network with packets, behind everything
    const N = 58, nd = [], links = [], PK = 22, r01 = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; i < N; i++) nd.push({ x: r01(i + 1) * 1.5 - .75, y: r01(i + 77), z: r01(i + 191), sx: 0, sy: 0 });
    nd.forEach((a, i) => nd.map((b, j) => [j, Math.hypot(a.x - b.x, (a.y - b.y) * .8)]).filter(q => q[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, 3).forEach(([j]) => { if (!links.some(l => l[0] === j && l[1] === i)) links.push([i, j]); }));
    const lp = new Float32Array(links.length * 6), np = new Float32Array(N * 3), pp = new Float32Array(PK * 3), geo = a => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); return g; };
    const lg = geo(lp), ng = geo(np), pg = geo(pp), net = [new T.LineSegments(lg, new T.LineBasicMaterial({ color: INK, transparent: true, opacity: .13, depthWrite: false })), new T.Points(ng, new T.PointsMaterial({ color: INK, size: 5, sizeAttenuation: false, transparent: true, opacity: .28, depthWrite: false })), new T.Points(pg, new T.PointsMaterial({ color: 0xf2640f, size: 5, sizeAttenuation: false, transparent: true, opacity: .6, depthWrite: false }))];
    net.forEach((n, i) => { n.frustumCulled = false; n.renderOrder = -5 + i; S.add(n); });
    const drawNet = (t, v, W, H) => {
      // quieter on small screens, where the text runs over it
      const small = W < 900; net[0].material.opacity = small ? .07 : .12; net[1].material.opacity = small ? .14 : .26; net[2].material.opacity = small ? .28 : .6;
      const Z = -420, sw = Math.max(W, 700) * 1.25, sh = H * 1.7;
      nd.forEach((n, i) => { const y = (((n.y + scrollY * (.12 + n.z * .1) / sh + Math.sin(t * .2 + i) * .008) % 1) + 1) % 1; n.sx = (n.x + Math.sin(t * .17 + i * 2) * .012) * sw + v.x * 14 * n.z; n.sy = (y - .5) * sh; np.set([n.sx, n.sy, Z], i * 3); });
      const ok = ([a, b]) => Math.abs(nd[a].sy - nd[b].sy) < sh * .4;
      links.forEach((l, i) => { const a = nd[l[0]], b = ok(l) ? nd[l[1]] : a; lp.set([a.sx, a.sy, Z, b.sx, b.sy, Z], i * 6); });
      for (let i = 0; i < PK; i++) { const c = t * (.35 + r01(i) * .3) + r01(i + 40) * 9, l = links[Math.floor(r01(i * 3 + Math.floor(c)) * links.length)], a = nd[l[0]], b = ok(l) ? nd[l[1]] : a, f = c % 1; pp.set([a.sx + (b.sx - a.sx) * f, a.sy + (b.sy - a.sy) * f, Z + 1], i * 3); }
      lg.attributes.position.needsUpdate = ng.attributes.position.needsUpdate = pg.attributes.position.needsUpdate = true;
    };
    return { S, C, draw(t, v, W, H) {
      const d = H / 2 / Math.tan(FOV * Math.PI / 360); C.position.set(0, 0, d); C.near = d * .1; C.far = d * 6; C.updateProjectionMatrix();
      for (const el of slots) {
        const k = el.dataset.obj, o = objs[k]; if (!o) continue;
        const r = el.getBoundingClientRect(), on = r.width > 0 && r.bottom > -H * .4 && r.top < H * 1.4; o.visible = on; const b = bars[k]; if (!on) { b.from = null; b.bar.visible = false; continue; }
        // keep the object in view while a tall section scrolls past
        const f = fit(k, r, W, H), half = f.s * f.pad, cy = r.height > half * 2.2 ? Math.min(Math.max(H * .5, r.top + half), r.bottom - half) : r.top + r.height / 2;
        o.position.set(r.left + r.width / 2 - W / 2 + (f.x || 0), H / 2 - cy + (f.y || 0), f.z || 0); o.scale.setScalar(f.s);
        if (b.from === null && cy < H * .92 && cy > 0) b.from = t;
        const p = v.still ? 1.1 : b.from === null ? 0 : (t - b.from) / 2.1, e = p >= 1 ? 1 : p * p * (3 - 2 * p), ys = o.position.y + (-1.3 + 2.6 * e) * f.s, done = p >= 1;
        b.below.constant = done ? 1e6 : ys; b.above.constant = -ys; b.lines.forEach(l => { l.visible = !done; });
        b.bar.visible = !done && p > 0; b.bar.position.set(o.position.x, ys, 0); b.bar.scale.setScalar(f.s);
        const q = (cy - H / 2) / H; if (o.userData.tick) o.userData.tick(t, v, q, r, H);
      }
      drawNet(t, v, W, H); if (tick) tick(t, v, W, H, d);
    } };
  }

  /* ---------------- Lab ---------------- */
  function lab() {
    const S = new T.Scene(), E = new T.Scene(), panel = (i, p, s) => { const m = new T.Mesh(new T.BoxGeometry(...s), new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); m.position.set(...p); E.add(m); };
    E.background = new T.Color(.62, .63, .65); panel(7, [-5, 4, 3], [1, 4, 4]); panel(6, [0, 6, 0], [6, .4, 4]); panel(4, [6, 1, 3], [.6, 5, 2]); panel(.04, [3, -3, 5], [5, .8, .5]); panel(.05, [-5, -2, -2], [.5, 3, 6]);
    S.environment = new T.PMREMGenerator(R).fromScene(E, .02).texture;
    const L = new T.DirectionalLight(0xffffff, 1.05); L.position.set(-500, 900, 900); S.add(L, new T.AmbientLight(0xffffff, .05));
    const P = (c, r = .32, m = 0, x = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: .7, clearcoatRoughness: .15, ...x });
    const W = P(0xf0f2f3), O = P(0xf2640f, .3), K = P(0x143043, .38), X = P(0xd9dade, .16, 1, { clearcoat: 0 }), G = P(0xffc9ad, .06, 0, { transparent: true, opacity: .42 }), PA = P(0xffffff, .85, 0, { clearcoat: 0, side: T.DoubleSide });
    const add = (g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o; };
    const rbox = (w, h, d, r = .06) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; r = Math.max(.001, r); s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const e = Math.min(.025, d / 4), g = new T.ExtrudeGeometry(s, { depth: d - e * 2, bevelSize: e, bevelThickness: e, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -d / 2 + e); return g; };
    const cyl = (r, h, n = 64, r2 = r) => new T.CylinderGeometry(r2, r, h, n), H = Math.PI / 2;
    const spin = (g, y = .5, x = .22) => { const i = new T.Group(); i.add(...g.children); g.add(i); g.userData.tick = (t, v, q) => { i.rotation.set(x + q * .7 + v.y * .15, y + Math.sin(t * .4) * .25 + q * 1.5 + v.x * .35, 0); i.position.y = Math.sin(t * .9) * .03; }; return g; };
    const o = {};
    { // BillForce: a point-of-sale terminal printing a receipt
      const g = new T.Group(); add(g, rbox(1.15, .2, 1.0, .08), W, [0, -.72, 0]); add(g, rbox(.3, .5, .12, .05), K, [0, -.45, -.1], [-.2, 0, 0]);
      const s = new T.Group(); s.position.set(0, .05, 0); s.rotation.x = -.24; g.add(s); add(s, rbox(1.3, .9, .1, .07), K); add(s, rbox(1.18, .78, .01, .04), P(0xffffff, .5), [0, 0, .055]);
      for (let i = 0; i < 6; i++) add(s, rbox(.2, .2, .02, .03), i === 1 ? O : i === 5 ? K : P(0xdedfe2, .5), [-.42 + i % 3 * .25, .2 - (i / 3 | 0) * .25, .066]);
      for (let i = 0; i < 4; i++) add(s, rbox(i === 3 ? .16 : .3, .035, .012, .01), i === 3 ? O : K, [.4 - (i === 3 ? .07 : 0), .25 - i * .1, .064]); add(s, rbox(.34, .1, .02, .03), O, [.4, -.22, .066]);
      add(g, rbox(.42, .3, .42, .05), O, [.78, -.62, .22]); const pg = new T.PlaneGeometry(.3, .8, 1, 16); const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) + .4; pp.setZ(i, -y * y * .34); } pg.computeVertexNormals(); const rc = new T.Group(); rc.position.set(.78, -.47, .24); g.add(rc); add(rc, pg, PA, [0, .4, 0]); for (let i = 0; i < 7; i++) { const y = .18 + i * .08; add(rc, rbox(i % 3 ? .2 : .12, .016, .004, .002), K, [i % 3 ? 0 : -.04, y, -y * y * .34 + .006], [-y * .68, 0, 0]); }
      o.ventures = spin(g, -.42, .2);
    }
    { // work: a magnifier over a field of accounts, one of them fake
      const g = new T.Group(); for (let i = 0; i < 25; i++) { const x = (i % 5 - 2) * .36, y = ((i / 5 | 0) - 2) * .36, bad = i === 13; const k = new T.Group(); k.position.set(x, y, bad ? .06 : 0); g.add(k); add(k, rbox(.3, .3, .07, .06), bad ? O : W); add(k, new T.SphereGeometry(.05, 20, 14), bad ? W : K, [0, .05, .04]); add(k, rbox(.16, .07, .03, .034), bad ? W : K, [0, -.07, .04]); }
      const m = new T.Group(); m.position.set(.36, 0, .5); g.add(m); add(m, new T.TorusGeometry(.4, .055, 24, 80), K); add(m, cyl(.38, .03), G, [0, 0, 0], [H, 0, 0]); add(m, cyl(.05, .16, 32), X, [.33, -.33, 0], [0, 0, Math.PI / 4]); add(m, cyl(.075, .5, 32, .06), O, [.56, -.56, 0], [0, 0, Math.PI / 4]);
      o.work = spin(g, .38, -.12); const old = g.userData.tick; g.userData.tick = (t, v, q) => { old(t, v, q); m.position.x = .36 + Math.sin(t * .6) * .1; m.position.y = Math.cos(t * .5) * .08; };
    }
    { // OffsecHub: a combination padlock
      const g = new T.Group(); add(g, rbox(1.25, 1.02, .5, .16), W, [0, -.3, 0]); const s = new T.Group(); s.position.y = .2; g.add(s); add(s, new T.TorusGeometry(.4, .085, 24, 64, Math.PI), X, [0, .28, 0]); add(s, cyl(.085, .4, 32), X, [-.4, .1, 0]); add(s, cyl(.085, .4, 32), X, [.4, .1, 0]);
      const d = new T.Group(); d.position.set(0, -.3, .26); g.add(d); add(d, cyl(.36, .1), K, [0, 0, 0], [H, 0, 0]); add(d, cyl(.2, .2, 40, .19), O, [0, 0, .06], [H, 0, 0]); for (let a = 0; a < 40; a++) add(d, rbox(.012, a % 5 ? .035 : .065, .01, .003), W, [Math.sin(a * Math.PI / 20) * .3, Math.cos(a * Math.PI / 20) * .3, .054], [0, 0, -a * Math.PI / 20]); add(d, rbox(.03, .12, .02, .008), W, [0, .09, .165]);
      o.projects = spin(g, -.5, .16); const old = g.userData.tick; g.userData.tick = (t, v, q) => { old(t, v, q); const c = (t % 7) / 7, u = Math.min(1, Math.max(0, (c - .55) * 14)) * Math.min(1, Math.max(0, (.95 - c) * 14)); d.rotation.z = c < .55 ? Math.sin(c * 17) * 2.2 : Math.sin(.55 * 17) * 2.2; s.position.y = .2 + .2 * u * u * (3 - 2 * u); };
    }
    { // skills: a keypad of tools
      const g = new T.Group(); add(g, rbox(1.7, 1.3, .16, .12), K); const ks = []; for (let i = 0; i < 12; i++) ks.push(add(g, rbox(.33, .33, .16, .06), i === 6 ? O : W, [(i % 4 - 1.5) * .385, (1 - (i / 4 | 0)) * .385, .12]));
      o.skills = spin(g, -.45, -.6); const old = g.userData.tick; g.userData.tick = (t, v, q) => { old(t, v, q); ks.forEach((k, i) => { k.position.z = .13 - .07 * Math.max(0, Math.sin(t * 1.5 - i * 1.9) * 4 - 3); }); };
    }
    { // journey: books, a graduation cap and a trophy cup
      const g = new T.Group(); [[1.5, .22, 1.05, O, .1], [1.35, .18, 1.0, W, -.14], [1.42, .2, .98, K, .06]].reduce((y, [w, h, d, m, r]) => { const b = new T.Group(); b.position.y = y + h / 2; b.rotation.y = r; g.add(b); const c = rbox(w, .035, d, .012); add(b, c, m, [0, h / 2 - .017, 0]); add(b, c, m, [0, -h / 2 + .017, 0]); add(b, rbox(.035, h, d, .012), m, [-w / 2 + .01, 0, 0]); add(b, rbox(w - .1, h - .07, d - .08, .01), PA, [.0, 0, 0]); return y + h; }, -.85);
      const c = new T.Group(); c.position.y = -.02; c.rotation.y = .5; g.add(c); add(c, cyl(.36, .26, 48, .33), K, [0, -.1, 0]); add(c, rbox(1.05, .045, 1.05, .015), K, [0, .06, 0]); add(c, new T.SphereGeometry(.04, 20, 12), O, [0, .1, 0]); add(c, rbox(.5, .014, .018, .004), O, [.25, .09, .0]); add(c, cyl(.01, .3, 10), O, [.5, -.05, 0]); add(c, cyl(.045, .16, 20, .02), O, [.5, -.24, 0]);
      const u = new T.Group(); u.position.set(-.38, .42, 0); g.add(u); o.journey = spin(g, .5, .3); g.remove(u);
    }
    { // services: a shield with a check mark
      const s = new T.Shape(); s.moveTo(0, .92); s.bezierCurveTo(.3, .72, .52, .66, .78, .66); s.bezierCurveTo(.82, -.1, .55, -.66, 0, -.95); s.bezierCurveTo(-.55, -.66, -.82, -.1, -.78, .66); s.bezierCurveTo(-.52, .66, -.3, .72, 0, .92);
      const ex = (d, k) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelSize: .04, bevelThickness: .04, bevelSegments: 5, curveSegments: 32 }); g.scale(k, k, 1); return g; }, g = new T.Group(); add(g, ex(.18, 1), W, [0, 0, -.12]); add(g, ex(.06, .8), O, [0, 0, .06]); add(g, rbox(.15, .42, .1, .04), W, [-.24, -.07, .2], [0, 0, .785]); add(g, rbox(.15, .78, .1, .04), W, [.12, .06, .2], [0, 0, -.62]); o.services = spin(g, -.45, .08);
    }
    const w = slotWorld(S, o, (k, r) => ({ s: Math.min(r.width * .44, 220, r.height * .42), pad: 1.2 }));
    return Object.assign(w, { clear: 0xdceef8, tone: T.NeutralToneMapping || T.LinearToneMapping });
  }

  const cur = lab(); let w = 0, h = 0;
  R.setClearColor(cur.clear); R.toneMapping = cur.tone;
  return {
    draw(t, v) {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (W !== w || H !== h) { w = W; h = H; R.setSize(W, H, false); cur.C.aspect = W / H; cur.C.updateProjectionMatrix(); }
      cur.draw(t, v, W, H); R.render(cur.S, cur.C);
    }
  };
};
