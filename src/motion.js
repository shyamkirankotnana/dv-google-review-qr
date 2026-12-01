import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { animate } from 'animejs';

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initScroll() {
  if (reduceMotion) return null;
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  gsap.from('.hero-inner > *', {
    y: 40,
    opacity: 0,
    scale: 0.9,
    duration: 0.7,
    stagger: 0.1,
    ease: 'back.out(1.8)',
  });

  gsap.utils.toArray('[data-depth]').forEach((el) => {
    gsap.to(el, {
      yPercent: Number(el.dataset.depth) * 60,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  });

  gsap.set('.reveal', { opacity: 0, y: 48, scale: 0.92 });
  ScrollTrigger.batch('.reveal', {
    start: 'top 90%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.09, ease: 'back.out(1.7)', overwrite: true }),
  });

  const panels = gsap.utils.toArray('.story-panel');
  gsap.set(panels, { opacity: 0, y: 120, rotate: (i) => [-6, 5, -4][i] ?? 0, scale: 0.85 });
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.story', start: 'top top', end: '+=160%', scrub: 0.6, pin: '.story-pin' },
  });
  panels.forEach((panel, i) => {
    tl.to(panel, { opacity: 1, y: 0, rotate: [-2, 1.5, -1][i] ?? 0, scale: 1, duration: 1, ease: 'back.out(1.6)' }, i * 0.9);
  });
  tl.to({}, { duration: 0.6 });

  return lenis;
}

export function scrollToEl(lenis, el) {
  if (lenis) lenis.scrollTo(el, { offset: -88, duration: 1.1 });
  else el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

export function refreshScroll() {
  if (!reduceMotion) ScrollTrigger.refresh();
}

function tween(from, to, opts, apply) {
  const obj = { v: from };
  return animate(obj, { v: to, ...opts, onUpdate: () => apply(obj.v) });
}

export function initPressFeedback(root = document) {
  if (reduceMotion) return;
  const selector = '.btn, .tpl-card, .swatch, .segmented button, .logo-sticker';
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(selector);
    if (!el || el.disabled) return;
    tween(Number(el.style.scale) || 1, 0.94, { duration: 90, ease: 'outQuad' }, (v) => (el.style.scale = v));
    const release = () => {
      tween(Number(el.style.scale) || 0.94, 1, { duration: 650, ease: 'outElastic(1, .4)' }, (v) => (el.style.scale = v));
      el.removeEventListener('pointerup', release);
      el.removeEventListener('pointerleave', release);
      el.removeEventListener('pointercancel', release);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('pointercancel', release);
  });
}

export function tickCounter(el, from, to) {
  if (reduceMotion) {
    el.textContent = String(to);
    return;
  }
  tween(from, to, { duration: 500, ease: 'outQuad' }, (v) => (el.textContent = String(Math.round(v))));
  el.style.display = 'inline-block';
  tween(1.8, 1, { duration: 600, ease: 'outElastic(1, .5)' }, (v) => (el.style.scale = v));
}

export function popStar(el) {
  if (reduceMotion) return;
  tween(0.2, 1, { duration: 700, ease: 'outElastic(1, .45)' }, (v) => (el.style.scale = v));
  tween(-90, 0, { duration: 700, ease: 'outBack' }, (v) => (el.style.rotate = v + 'deg'));
}

export function shake(el) {
  if (reduceMotion) return;
  animate(el, { x: [0, -10, 10, -7, 7, -3, 0], duration: 420, ease: 'inOutQuad' });
}

const CONFETTI_COLORS = ['#FF3D81', '#FF7A1A', '#FFC93C', '#00C9A7', '#3FA9F5', '#FFF3DC'];

export function confettiBurst(layer, x, y, count = 36) {
  if (reduceMotion) return;
  for (let i = 0; i < count; i++) {
    const isStar = i % 4 === 0;
    let el;
    if (isStar) {
      el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', '0 0 24 24');
      el.innerHTML = '<use href="#i-star" />';
    } else {
      el = document.createElement('span');
      el.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      el.style.borderRadius = i % 3 === 0 ? '50%' : '3px';
    }
    el.classList.add('confetti');
    if (isStar) el.classList.add('is-star');
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    layer.appendChild(el);
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 200;
    animate(el, {
      x: Math.cos(angle) * dist,
      y: [0, Math.sin(angle) * dist - 60, Math.sin(angle) * dist + 140],
      rotate: (Math.random() - 0.5) * 720,
      opacity: [1, 1, 0],
      duration: 1100 + Math.random() * 600,
      ease: 'outCubic',
      onComplete: () => el.remove(),
    });
  }
}

export function stampSlam(layer, target, text) {
  if (reduceMotion) return;
  const rect = target.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'stamp';
  el.textContent = text;
  layer.appendChild(el);
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2)) + 'px';
  el.style.top = Math.max(80, rect.top + rect.height / 2 - h / 2) + 'px';
  animate(el, {
    scale: [2.8, 1],
    rotate: [-30, -8],
    opacity: [0, 1],
    duration: 380,
    ease: 'inQuad',
    onComplete: () => {
      shake(target);
      animate(el, { opacity: 0, scale: 1.1, delay: 900, duration: 400, ease: 'outQuad', onComplete: () => el.remove() });
    },
  });
}

export function flip(el, swap) {
  if (reduceMotion) {
    swap();
    return;
  }
  animate(el, {
    rotateY: [0, 90],
    duration: 160,
    ease: 'inQuad',
    onComplete: () => {
      swap();
      animate(el, { rotateY: [-90, 0], duration: 420, ease: 'outBack' });
    },
  });
}
