export {};

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const bar = document.getElementById('bar');
  function onScroll() {
    if (bar) bar.classList.toggle('is-scrolled', window.scrollY > 8);
    drift();
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  const menuBtn = document.getElementById('menuBtn') as HTMLButtonElement | null;
  const sheet = document.getElementById('sheet');
  const menuBackdrop = document.getElementById('menuBackdrop');
  let lockedScrollY = 0;
  function setMenuOpen(open: boolean) {
    if (sheet?.classList.contains('is-open') === open) return;
    if (open) {
      lockedScrollY = window.scrollY;
      document.documentElement.style.setProperty('--menu-scroll-y', `-${lockedScrollY}px`);
    }
    sheet?.classList.toggle('is-open', open);
    sheet?.toggleAttribute('inert', !open);
    sheet?.setAttribute('aria-hidden', String(!open));
    bar?.classList.toggle('is-menu-open', open);
    menuBtn?.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    menuBtn?.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    menuBackdrop?.classList.toggle('is-open', open);
    menuBackdrop?.setAttribute('aria-hidden', String(!open));
    document.documentElement.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
    if (!open) {
      document.documentElement.style.removeProperty('--menu-scroll-y');
      const restoreScrollY = lockedScrollY;
      requestAnimationFrame(() => {
        if (!sheet?.classList.contains('is-open')) {
          requestAnimationFrame(() => {
            if (!sheet?.classList.contains('is-open')) {
              window.scrollTo({ top: restoreScrollY, behavior: 'instant' });
            }
          });
        }
      });
    }
  }
  menuBtn?.addEventListener('click', () => {
    setMenuOpen(!sheet?.classList.contains('is-open'));
  });
  menuBackdrop?.addEventListener('click', () => setMenuOpen(false));
  sheet?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setMenuOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet?.classList.contains('is-open')) {
      setMenuOpen(false);
      menuBtn?.focus();
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => {
    if (e.matches) setMenuOpen(false);
  });

  function pick(group: Element, value: string) {
    group.querySelectorAll<HTMLButtonElement>('.chip').forEach((c) => {
      c.setAttribute('aria-pressed', c.dataset.value === value ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.chips').forEach((g) => {
    g.addEventListener('click', (e) => {
      const c = (e.target as HTMLElement).closest('.chip') as HTMLButtonElement | null;
      if (c) pick(g, c.dataset.value!);
    });
  });

  const formType = document.getElementById('formType');
  function carryType(value: string) {
    if (formType) pick(formType, value);
    setTimeout(() => {
      (document.getElementById('f-name') as HTMLInputElement | null)?.focus({ preventScroll: true });
    }, reduce ? 0 : 500);
  }
  document.getElementById('startQuote')?.addEventListener('click', () => {
    const on = document.querySelector<HTMLButtonElement>('.quote-start .chip[aria-pressed="true"]');
    carryType(on ? on.dataset.value! : 'Not sure yet');
  });
  document.querySelectorAll<HTMLAnchorElement>('.row-link').forEach((a) => {
    a.addEventListener('click', () => carryType(a.dataset.type!));
  });

  const form = document.getElementById('quoteForm') as HTMLFormElement | null;
  const email = document.getElementById('f-email') as HTMLInputElement | null;
  const err = document.getElementById('f-email-err');
  const submitErr = document.getElementById('f-submit-err');
  const done = document.getElementById('done');
  const submitButton = form?.querySelector<HTMLButtonElement>('[type="submit"]');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = (email?.value ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      if (err) err.hidden = false;
      email?.setAttribute('aria-invalid', 'true');
      email?.focus();
      return;
    }
    if (err) err.hidden = true;
    email?.removeAttribute('aria-invalid');

    const endpoint = import.meta.env.PUBLIC_FORMSPREE_ENDPOINT?.trim();
    if (!endpoint || !/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(endpoint)) {
      if (submitErr) submitErr.hidden = false;
      return;
    }

    const selectedType = form.querySelector<HTMLButtonElement>('#formType .chip[aria-pressed="true"]')?.dataset.value ?? 'Not sure yet';
    const selectedBudget = form.querySelector<HTMLButtonElement>('[data-group="budget"] .chip[aria-pressed="true"]')?.dataset.value ?? 'Not specified';
    const name = (form.elements.namedItem('name') as HTMLInputElement | null)?.value.trim() ?? '';
    const message = (form.elements.namedItem('message') as HTMLTextAreaElement | null)?.value.trim() ?? '';
    const payload = {
      name,
      email: v,
      project_type: selectedType,
      budget: selectedBudget,
      message,
      _subject: `New project enquiry${name ? ` from ${name}` : ''}`,
    };
    if (submitErr) submitErr.hidden = true;
    form.setAttribute('aria-busy', 'true');
    if (submitButton) submitButton.disabled = true;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Formspree returned ${response.status}`);

      const doneText = document.getElementById('doneText');
      if (doneText) doneText.textContent = `We'll reply to ${v} to book a free call.`;
      if (form) form.hidden = true;
      if (done) done.hidden = false;
    } catch (error) {
      console.error('Project enquiry submission failed.', error);
      if (submitErr) submitErr.hidden = false;
    } finally {
      form.removeAttribute('aria-busy');
      if (submitButton) submitButton.disabled = false;
    }
  });
  form?.addEventListener('input', () => {
    if (submitErr) submitErr.hidden = true;
  });
  form?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('.chip') && submitErr) submitErr.hidden = true;
  });
  email?.addEventListener('input', () => {
    if (err && !err.hidden) {
      err.hidden = true;
      email.removeAttribute('aria-invalid');
    }
  });
  document.getElementById('again')?.addEventListener('click', () => {
    form?.reset();
    if (done) done.hidden = true;
    if (form) form.hidden = false;
    if (submitErr) submitErr.hidden = true;
    (document.getElementById('f-name') as HTMLInputElement | null)?.focus();
  });

  const sky = document.getElementById('skyline');
  function drift() {
    if (reduce || !sky) return;
    const y = Math.min(window.scrollY, 900);
    sky.style.transform = `translateY(${(y * 0.08).toFixed(1)}px)`;
  }

  const cv = document.getElementById('ribbon') as HTMLCanvasElement | null;
  const tobj = document.getElementById('tobject');
  if (!cv || !tobj) return;
  const ctx = cv.getContext('2d')!;
  let W = 0, H = 0, dpr = 1, raf = 0, prog = 1;
  const pointer = { x: 0, y: 0, on: false };
  const bend = { x: 0, y: 0 };

  function size() {
    const r = cv!.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv!.width = Math.round(W * dpr);
    cv!.height = Math.round(H * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const bez = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  };
  const smooth = (a: number, b: number, x: number) => {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };

  type Pt = { x: number; y: number; ax: number; ay: number; bx: number; by: number; hw: number };

  function face(pts: Pt[], from: number, to: number, P0: number[], P3: number[], back: boolean, hiMax: number) {
    ctx!.beginPath();
    for (let i = from; i <= to; i++) {
      const p = pts[i];
      if (i === from) ctx!.moveTo(p.ax, p.ay); else ctx!.lineTo(p.ax, p.ay);
    }
    for (let k = to; k >= from; k--) ctx!.lineTo(pts[k].bx, pts[k].by);
    ctx!.closePath();
    const g = ctx!.createLinearGradient(P0[0], P0[1], P3[0], P3[1]);
    if (back) {
      g.addColorStop(0, 'rgba(45,62,80,.5)');
      g.addColorStop(.55, 'rgba(44,110,88,.7)');
      g.addColorStop(1, 'rgba(58,156,116,1)');
    } else {
      g.addColorStop(0, 'rgba(155,227,198,.62)');
      g.addColorStop(.6, 'rgba(96,190,150,.8)');
      g.addColorStop(1, 'rgba(58,156,116,1)');
    }
    ctx!.fillStyle = g; ctx!.fill();
    const hi = Math.min(to, hiMax);
    if (hi <= from) return;
    ctx!.beginPath();
    for (let s = from; s <= hi; s++) {
      const q = pts[s];
      const mx = q.x + (q.ax - q.x) * .35;
      const my = q.y + (q.ay - q.y) * .35;
      if (s === from) ctx!.moveTo(mx, my); else ctx!.lineTo(mx, my);
    }
    for (let r = hi; r >= from; r--) ctx!.lineTo(pts[r].ax, pts[r].ay);
    ctx!.closePath();
    ctx!.fillStyle = back ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.2)';
    ctx!.fill();
    ctx!.beginPath();
    for (let e = from; e <= hi; e++) {
      if (e === from) ctx!.moveTo(pts[e].ax, pts[e].ay); else ctx!.lineTo(pts[e].ax, pts[e].ay);
    }
    ctx!.strokeStyle = back ? 'rgba(214,244,230,.9)' : 'rgba(255,255,255,.8)';
    ctx!.lineWidth = back ? 1.8 : 1.4;
    ctx!.lineJoin = 'round';
    ctx!.stroke();
  }

  function draw() {
    if (!W) return;
    ctx!.clearRect(0, 0, W, H);
    const cr = cv!.getBoundingClientRect();
    const or = tobj!.getBoundingClientRect();
    const ox = or.left - cr.left, oy = or.top - cr.top, ow = or.width, oh = or.height;
    const capH = oh * 0.29, ex = ox + ow * 0.36, ey = oy + oh * 0.157;
    const mobile = W < 700;
    const P0 = mobile ? [W * 1.08, H * 0.02] : [W * 1.08, H * 0.08];
    const P1 = mobile ? [W * -0.2 + bend.x, H * 0.02 + bend.y] : [W * 0.36 + bend.x, H * 0.0 + bend.y];
    const P2 = [ex - (mobile ? W * 0.55 : W * 0.46), ey];
    const P3 = [ex, ey];
    const N = 320;
    const Wd = mobile ? W * 0.30 : Math.max(110, Math.min(W * 0.26, 210));
    const pts: Pt[] = [];
    const bx = (t: number) => bez(P0[0], P1[0], P2[0], P3[0], t);
    const by = (t: number) => bez(P0[1], P1[1], P2[1], P3[1], t);
    const h = 0.004;
    let tStar = .5, kMax = 0;
    for (let m = 1; m < 100; m++) {
      const tm = m / 100;
      const xa = bx(tm - h), xm = bx(tm), xb = bx(tm + h);
      const ya = by(tm - h), ym = by(tm), yb = by(tm + h);
      const vx = (xb - xa) / (2 * h), vy = (yb - ya) / (2 * h);
      const ax2 = (xb - 2 * xm + xa) / (h * h), ay2 = (yb - 2 * ym + ya) / (h * h);
      const km = Math.abs(vx * ay2 - vy * ax2) / Math.pow(Math.hypot(vx, vy) || 1, 3);
      if (tm < .85 && km > kMax) { kMax = km; tStar = tm; }
    }
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const ta = Math.max(0, t - h), tb = Math.min(1, t + h);
      const x = bx(t), y = by(t);
      const x1 = (bx(tb) - bx(ta)) / (tb - ta), y1 = (by(tb) - by(ta)) / (tb - ta);
      const x2 = (bx(tb) - 2 * x + bx(ta)) / (h * h), y2 = (by(tb) - 2 * y + by(ta)) / (h * h);
      const sp = Math.hypot(x1, y1) || 1;
      const nx = -y1 / sp, ny = x1 / sp;
      const full = Wd * .5 * Math.cos(Math.PI / 2 + (t - tStar) * Math.PI * 1.1);
      const hw = lerp(full, -capH * .5, smooth(.66, 1, t));
      pts.push({ x, y, ax: x + nx * hw, ay: y + ny * hw, bx: x - nx * hw, by: y - ny * hw, hw });
    }
    const hiMax = Math.round(N * 0.82);
    const last = Math.max(2, Math.round(N * prog));
    let start = 0;
    for (let j = 1; j <= last; j++) {
      const flip = j === last || (pts[j].hw >= 0) !== (pts[start].hw >= 0);
      if (flip) { face(pts, start, j, P0, P3, pts[start].hw < 0, hiMax); start = j; }
    }
  }

  function tick() {
    const tx = pointer.on ? Math.max(-1, Math.min(1, (pointer.x - .5) * 2)) * 18 : 0;
    const ty = pointer.on ? Math.max(-1, Math.min(1, (pointer.y - .5) * 2)) * 12 : 0;
    bend.x = lerp(bend.x, tx, .12);
    bend.y = lerp(bend.y, ty, .12);
    draw();
    if (Math.abs(bend.x - tx) > .2 || Math.abs(bend.y - ty) > .2) raf = requestAnimationFrame(tick);
    else raf = 0;
  }

  if (!reduce) {
    document.querySelector('.hero')?.addEventListener('pointermove', (e) => {
      const ev = e as PointerEvent;
      const r = cv!.getBoundingClientRect();
      pointer.x = (ev.clientX - r.left) / r.width;
      pointer.y = (ev.clientY - r.top) / r.height;
      pointer.on = pointer.x > -0.2;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    document.querySelector('.hero')?.addEventListener('pointerleave', () => {
      pointer.on = false;
      if (!raf) raf = requestAnimationFrame(tick);
    });
  }

  window.addEventListener('resize', size);
  if (document.fonts?.ready) document.fonts.ready.then(size);
  window.addEventListener('load', size);
  tobj.addEventListener('transitionend', draw);

  const motion = document.documentElement.classList.contains('js');
  if (motion) {
    prog = 0;
    let t0: number | null = null;
    const dur = 1600;
    const grow = (ts: number) => {
      if (t0 === null) t0 = ts;
      const k = Math.min(1, (ts - t0) / dur);
      prog = 1 - Math.pow(1 - k, 3);
      if (prog > .78) tobj.classList.add('is-in');
      draw();
      if (k < 1) requestAnimationFrame(grow);
    };
    setTimeout(() => requestAnimationFrame(grow), 250);
  } else {
    tobj.classList.add('is-in');
  }
  size();

  if (motion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        en.target.classList.toggle('is-in', en.isIntersecting);
      });
    }, { threshold: .15 });
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

    let countRun = 0;
    const lead = document.querySelector('.about-lead');
    if (lead) {
      const cio = new IntersectionObserver((entries) => {
        const run = ++countRun;
        if (!entries[0].isIntersecting) return;
        lead.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
          const end = Number(el.dataset.count);
          let s: number | null = null;
          const step = (ts: number) => {
            if (run !== countRun) return;
            if (s === null) s = ts;
            const k = Math.min(1, (ts - s) / 900);
            el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
            if (k < 1) requestAnimationFrame(step);
          };
          el.textContent = '0';
          requestAnimationFrame(step);
        });
      }, { threshold: .15 });
      cio.observe(lead);
    }
  } else {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  }

  // --- UPDATED SCROLL SPY (Header & Footer active links) ---
  // Select ALL links in the header nav AND all links in the footer that have the class 'nav-link'
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav a, .foot ul a.nav-link'));
  
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const targetId = en.target.id;
      
      links.forEach((a) => {
        const isMatch = a.getAttribute('href') === `/#${targetId}` || a.getAttribute('href') === `#${targetId}`;
        
        if (isMatch) {
          a.classList.add('is-current');
          a.setAttribute('aria-current', 'true');
        } else {
          a.classList.remove('is-current');
          a.removeAttribute('aria-current');
        }
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  
  ['services', 'work', 'process', 'about', 'faq', 'contact'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });

  // FAQ Accordion Logic (Only one open at a time)
  const details = document.querySelectorAll('.qa details');
  details.forEach((targetDetail) => {
    targetDetail.addEventListener('click', () => {
      details.forEach((detail) => {
        if (detail !== targetDetail) {
          detail.removeAttribute('open');
        }
      });
    });
  });
})();