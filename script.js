/* ==========================================================================
   Divyasri — Portfolio  ·  Motion system
   No libraries. Everything animates transform/opacity only, driven by a
   small set of IntersectionObservers plus one scroll listener.
   ========================================================================== */

/* Tells the stylesheet that JS is live and may hide things before revealing
   them. Set first, so a no-JS visitor gets the fully rendered page instead
   of a blank one. */
document.documentElement.classList.add('js-motion');

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia('(pointer: fine)').matches;

/* One broken effect must never take the rest of the page down with it. */
function safe(name, fn) {
  try {
    return fn();
  } catch (error) {
    console.error(`[motion] ${name} failed:`, error);
    return undefined;
  }
}

const RESUME_PATH = 'resume.pdf';
const RESUME_FILENAME = 'Divyasri_Resume.pdf';


/* --------------------------------------------------------------------------
   Preloader — counts 00→100, then wipes off the top.
   Resolves immediately when reduced motion is requested.
   -------------------------------------------------------------------------- */
function runPreloader() {
  const el = document.getElementById('preloader');
  const count = document.getElementById('preloader-count');
  const bar = document.getElementById('preloader-bar');

  if (!el) return Promise.resolve();

  if (REDUCED) {
    el.remove();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const DURATION = 1400;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min((now - start) / DURATION, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(eased * 100);

      if (count) count.textContent = String(value).padStart(2, '0');
      if (bar) bar.style.width = eased * 100 + '%';

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        el.classList.add('is-done');
        setTimeout(() => {
          el.remove();
          resolve();
        }, 900);
      }
    };

    requestAnimationFrame(tick);
  });
}


/* --------------------------------------------------------------------------
   Split text — wraps each character or word so it can mask-reveal upward.
   Done in JS so the HTML stays plain and editable.
   -------------------------------------------------------------------------- */
function initSplitText() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    const mode = el.dataset.split;
    const source = el.textContent.trim();
    const pieces = mode === 'chars' ? [...source] : source.split(/\s+/);
    const step = mode === 'chars' ? 0.03 : 0.06;

    el.textContent = '';

    pieces.forEach((piece, i) => {
      if (piece === ' ') {
        el.append(' ');
        return;
      }

      const outer = document.createElement('span');
      outer.className = 'split__i';

      const inner = document.createElement('span');
      inner.className = 'split__c';
      inner.style.setProperty('--d', (i * step).toFixed(3) + 's');
      inner.textContent = piece;

      outer.append(inner);
      el.append(outer);

      // Words need a real space between them so the line can wrap
      if (mode === 'words' && i < pieces.length - 1) el.append(' ');
    });
  });
}


/* --------------------------------------------------------------------------
   Reveal — one observer drives every entrance on the page.
   Siblings stagger via a --delay custom property.
   -------------------------------------------------------------------------- */
function initReveals() {
  const targets = document.querySelectorAll('[data-reveal], [data-split], .rule, .plate');
  if (!targets.length) return;

  // Stagger each group of siblings
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    const siblings = [...(el.parentElement?.children || [])].filter((n) => n.hasAttribute('data-reveal'));
    const index = siblings.indexOf(el);
    if (index > 0) el.style.setProperty('--delay', (index * 0.08).toFixed(2) + 's');
  });

  if (REDUCED) {
    targets.forEach((el) => el.classList.add('in-view'));
    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = el.dataset.count;
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      entry.target.querySelectorAll?.('[data-count]').forEach(countUp);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  targets.forEach((el) => observer.observe(el));
}

/* Numbers tick up when their row lands in view */
function countUp(el) {
  if (el.dataset.counted) return;
  el.dataset.counted = 'true';

  const target = parseInt(el.dataset.count, 10) || 0;
  const DURATION = 900;
  const start = performance.now();

  const tick = (now) => {
    const t = Math.min((now - start) / DURATION, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(eased * target);
    if (t < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}


/* --------------------------------------------------------------------------
   Section sync — keeps the nav highlight matched to whichever section is
   currently arriving.
   -------------------------------------------------------------------------- */
function initSectionSync() {
  const sections = [...document.querySelectorAll('[data-section]')];
  const navLinks = [...document.querySelectorAll('.site-nav a')];

  if (!sections.length) return;

  // Sections currently crossing the trigger band, kept as a set so that
  // when two overlap we can pick deterministically rather than letting
  // callback order decide.
  const active = new Set();

  const apply = () => {
    if (!active.size) return;

    // Furthest down the document wins — that is the one being scrolled into.
    const section = [...active].sort((a, b) => sections.indexOf(a) - sections.indexOf(b)).pop();

    navLinks.forEach((link) => {
      link.classList.toggle('is-current', link.getAttribute('href') === '#' + section.id);
    });
  };

  // The band sits near the top of the viewport, so the highlight updates as a
  // section arrives rather than halfway through it.
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) active.add(entry.target);
      else active.delete(entry.target);
    });
    apply();
  }, { rootMargin: '-12% 0px -80% 0px', threshold: 0 });

  sections.forEach((el) => observer.observe(el));
}


/* --------------------------------------------------------------------------
   Header condense + scroll progress.
   One scroll listener for both.
   -------------------------------------------------------------------------- */
function initScrollChrome() {
  const header = document.getElementById('site-header');
  const progress = document.getElementById('progress');

  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    if (header) header.classList.toggle('is-condensed', y > 40);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });

  update();
}


/* --------------------------------------------------------------------------
   Custom cursor — fine pointers only, never on touch.
   -------------------------------------------------------------------------- */
function initCursor() {
  const cursor = document.getElementById('cursor');
  const label = document.getElementById('cursor-label');
  if (!cursor || !FINE_POINTER || REDUCED) return;

  document.body.classList.add('has-cursor');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let cx = mx;
  let cy = my;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
  }, { passive: true });

  const loop = () => {
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  document.querySelectorAll('a, button, [data-cursor]').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      cursor.classList.add('is-active');
      if (label) label.textContent = el.dataset.cursor || '';
    });
    el.addEventListener('mouseleave', () => {
      cursor.classList.remove('is-active');
      if (label) label.textContent = '';
    });
  });
}


/* --------------------------------------------------------------------------
   Magnetic buttons — drift toward the pointer, spring back on exit.
   -------------------------------------------------------------------------- */
function initMagnetic() {
  if (!FINE_POINTER || REDUCED) return;

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      el.style.transition = 'transform 0s';
      el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
    });

    el.addEventListener('mouseleave', () => {
      el.style.transition = 'transform .6s cubic-bezier(.16, 1, .3, 1)';
      el.style.transform = '';
    });
  });
}


/* --------------------------------------------------------------------------
   Resume button — force a download rather than opening the PDF in a viewer.
   -------------------------------------------------------------------------- */
function initResumeDownload() {
  const btn = document.getElementById('downloadbtn');
  if (!btn) return;

  btn.href = RESUME_PATH;
  btn.setAttribute('download', RESUME_FILENAME);
}


/* --------------------------------------------------------------------------
   Contact form — posts to Web3Forms without reloading, reports in
   terminal-style status lines.
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (!form || !statusEl) return;

  // Colours live in style.css under .form-status.is-success / .is-error
  const setStatus = (message, state) => {
    statusEl.textContent = message;
    statusEl.className = state ? `form-status is-${state}` : 'form-status';
  };

  const button = form.querySelector('button[type="submit"]');
  const keyField = form.querySelector('[name="access_key"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Fail loudly and usefully rather than throwing a confusing network error
    if (!keyField || keyField.value.startsWith('PASTE_YOUR')) {
      setStatus('> not configured yet — add your Web3Forms access key.', 'error');
      return;
    }

    setStatus('> sending…');
    if (button) button.disabled = true;

    try {
      // Web3Forms takes JSON and answers { success, message }
      const payload = Object.fromEntries(new FormData(form));
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        setStatus('> ok. message received — I\'ll reply soon.', 'success');
        form.reset();
      } else {
        setStatus('> error: ' + (data.message || 'could not send. try again.'), 'error');
      }
    } catch (error) {
      setStatus('> error: network unreachable. try again later.', 'error');
    } finally {
      if (button) button.disabled = false;
    }
  });
}


/* --------------------------------------------------------------------------
   Footer year
   -------------------------------------------------------------------------- */
function initYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
}


/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  safe('year', initYear);
  safe('resume', initResumeDownload);
  safe('form', initContactForm);

  safe('split', initSplitText);
  safe('sections', initSectionSync);
  safe('scroll', initScrollChrome);
  safe('cursor', initCursor);
  safe('magnetic', initMagnetic);

  // Hold the entrance animations until the preloader has cleared. Reveals run
  // whatever happens above — otherwise a failure upstream leaves a blank page.
  const start = () => safe('reveals', initReveals);
  const pending = safe('preloader', runPreloader);
  Promise.resolve(pending).then(start, start);
});
