// Page behaviour: hero depth, header, email copy and the 3D render loop.
{
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const crowd = $('.crowd'), me = $('.me'), name = $('h1'), scan = $('.scan'), nav = $('nav');
  let studio = null, dirty = true, mx = 0, my = 0, x = 0, y = 0;
  try { studio = window.makeStudio($('#world')); } catch (e) { console.warn('3D is off:', e.message); }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const head = () => { dirty = true; nav.classList.toggle('on', scrollY > 24); };
  addEventListener('scroll', head, { passive: true }); addEventListener('resize', () => { dirty = true; }); head();
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget; try { await navigator.clipboard.writeText('ajfanmuhammed2000@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select the address above'; }
    setTimeout(() => { b.textContent = 'Copy email'; }, 1800);
  });
  // headings decrypt letter by letter; each letter keeps its width, so nothing jumps
  const GL = '01<>/#$%&*+=?XZ';
  const decrypt = (el, ms) => {
    if (still || el.dataset.busy) return; el.dataset.busy = 1;
    const html = el.innerHTML, cs = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    el.setAttribute('aria-label', el.textContent); if (!/^H/.test(el.tagName)) el.removeAttribute('aria-label');
    for (const n of nodes) { const f = document.createDocumentFragment(); for (const p of n.data.split(/(\s+)/)) { if (!p) continue; if (!p.trim()) { f.append(p); continue; } const s = document.createElement('span'); s.className = 'word'; for (const c of p) { const i = document.createElement('i'); i.textContent = c; s.append(i); cs.push(i); } f.append(s); } n.replaceWith(f); }
    const wd = cs.map(i => i.getBoundingClientRect().width); cs.forEach((i, k) => { i.style.width = wd[k] + 'px'; i.dataset.c = i.textContent; });
    const t0 = performance.now(), end = cs.map((_, k) => ms * (.25 + .75 * k / cs.length)); let last = 0;
    const step = now => {
      const t = now - t0; if (t >= ms) { el.innerHTML = html; delete el.dataset.busy; return; }
      if (now - last > 45) { last = now; cs.forEach((i, k) => { const done = t > end[k]; i.textContent = done ? i.dataset.c : GL[Math.random() * GL.length | 0]; i.className = done ? '' : 'x'; }); }
      requestAnimationFrame(step);
    };
    step(t0);
  };
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); decrypt(e.target, e.target.tagName === 'TIME' ? 700 : 900); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('h2,.line time').forEach(e => seen.observe(e));
  (document.fonts?.ready || Promise.resolve()).then(() => decrypt(name, 1300));

  // simulated triage queue
  const feed = $('#feed'), jobs = [['Phishing page', 'brand-login.example'], ['Fake executive profile', 'Telegram'], ['Scam giveaway post', 'X'], ['Leaked credentials', 'Dark web forum', 1], ['Lookalike domain', 'brand-support.example'], ['Counterfeit listing', 'brand-outlet.example'], ['Fake support account', 'WhatsApp'], ['Impersonation page', 'Meta']];
  let nj = 0; const state = (li, k) => { const em = li.lastChild, esc = li.dataset.esc; em.textContent = ['New', 'Triaged', esc ? 'Escalated' : 'Taken down'][k]; em.className = ['', 't', 'd'][k]; li.dataset.k = k; };
  const push = anim => { const [a, b, esc] = jobs[nj++ % jobs.length], li = document.createElement('li'); li.append(a, Object.assign(document.createElement('span'), { textContent: b }), document.createElement('em')); if (esc) li.dataset.esc = 1; state(li, 0); if (anim) li.className = 'in'; feed.prepend(li); [...feed.children].forEach((l, i) => { if (i && +l.dataset.k < 2) state(l, Math.min(2, i)); }); while (feed.children.length > 6) feed.lastChild.remove(); };
  for (let i = 0; i < 5; i++) push(false);
  let feedOn = false; new IntersectionObserver(e => { feedOn = e[0].isIntersecting; }).observe(feed); if (!still) setInterval(() => { if (feedOn && !document.hidden) push(true); }, 1900);

  // each sketch is scanned in when it comes into view, then follows the mouse a little
  const rides = [...document.querySelectorAll('.ride')].map((el, i) => ({ el, imgs: [...el.querySelectorAll('img')], on: false, seen: false, ready: false, k: [6, 10, 14][i] }));
  if (!still) {
    document.documentElement.classList.add('js');
    const of = e => rides.find(r => r.el === e.target), start = r => { if (r.ready && r.seen) r.el.classList.add('go2'); };
    // hold the scan until both layers can be drawn, but never for more than 1.5 s
    const wait = new Promise(done => setTimeout(done, 1500));
    rides.forEach(r => Promise.race([wait, Promise.allSettled(r.imgs.map(i => i.decode()))]).then(() => { r.ready = true; start(r); }));
    const io = new IntersectionObserver(es => es.forEach(e => { const r = of(e); r.on = e.isIntersecting; r.seen = e.intersectionRatio > .35 || (r.seen && r.on); if (r.on) start(r); else r.el.classList.remove('go2'); }), { threshold: [0, .36] });
    rides.forEach(r => io.observe(r.el));
  }

  // client screenshots: scanned once, then they lean towards the mouse
  if (!still) {
    const shots = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { shots.unobserve(e.target); e.target.classList.add('go2'); } }), { threshold: .3 });
    document.querySelectorAll('.shot').forEach(el => {
      shots.observe(el);
      const site = el.parentElement, lean = (a, b) => { el.style.setProperty('--rx', a + 'deg'); el.style.setProperty('--ry', b + 'deg'); };
      site.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = site.getBoundingClientRect();
        lean(((e.clientY - r.top) / r.height - .5) * -5, ((e.clientX - r.left) / r.width - .5) * 7);
      });
      site.addEventListener('pointerleave', () => lean(0, 0));
    });
  }

  const move = (el, a, b, s = 1) => { el.style.transform = `translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0) scale(${s})`; };
  const frame = ms => {
    requestAnimationFrame(frame);
    if (still && !dirty) return; dirty = false;
    x += (mx - x) * .06; y += (my - y) * .06; const t = ms / 1000;
    // the crowd slides, the name follows a little, he stays put
    if (!still && scrollY < innerHeight) { move(crowd, x * 16 + Math.sin(t * .35) * 7, y * 4, 1.035); move(name, x * 6, y * 2); move(me, -x * 4, -y * 1.5); move(scan, -x * 4, -y * 1.5); }
    rides.forEach(r => { if (r.on) r.imgs.forEach(i => move(i, x * -r.k, y * -r.k * .4)); });
    if (studio) studio.draw(still ? 8 : t, { x: still ? 0 : x, y: still ? 0 : y, still });
  };
  requestAnimationFrame(frame);
}
