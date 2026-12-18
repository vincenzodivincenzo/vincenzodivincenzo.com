const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');

const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>';

function syncThemeLabel() {
  const isDark = root.getAttribute('data-theme') === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
  themeToggle.innerHTML = isDark ? SUN_ICON : MOON_ICON;
}

syncThemeLabel();

themeToggle.addEventListener('click', () => {
  const nextDark = root.getAttribute('data-theme') !== 'dark';
  if (nextDark) {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }
  try {
    localStorage.setItem('vdv-theme', nextDark ? 'dark' : 'light');
  } catch (e) {}
  syncThemeLabel();
  track('theme_toggle', { theme: nextDark ? 'dark' : 'light' });
});

const stages = [
  {
    heading: 'Order out of scattered effort.',
    copy: 'Everything starts messy and founder-bound, where every brief, review, and handoff runs through one person.'
  },
  {
    heading: 'The middle gets crowded fast.',
    copy: 'Generic AI tools push everyone right at once, producing faster drafts without shared context or real operational control.'
  },
  {
    heading: 'The last job on Earth.',
    copy: 'Designing and owning the connected system where content, business infrastructure, and AI orchestration compound together.'
  }
];

const svgEl = document.getElementById('gaussian-svg');
const trackEl = document.querySelector('.curve-track');
const baselineAxis = document.getElementById('baseline-axis');
const rulerTicks = document.getElementById('ruler-ticks');
const guideLeft = document.getElementById('guide-left');
const guideMean = document.getElementById('guide-mean');
const guideRight = document.getElementById('guide-right');
const sigmaLeft = document.getElementById('sigma-left');
const sigmaMean = document.getElementById('sigma-mean');
const sigmaRight = document.getElementById('sigma-right');
const originGhost = document.getElementById('origin-ghost');
const originAnchor = document.getElementById('origin-anchor');
const ghostEls = [
  document.getElementById('ghost-1'),
  document.getElementById('ghost-2'),
  document.getElementById('ghost-3'),
  document.getElementById('ghost-4')
];
const bodyFill = document.getElementById('curve-body-fill');
const tailFill = document.getElementById('curve-tail-fill');
const tailHatch = document.getElementById('curve-tail-hatch');
const tailDivider = document.getElementById('tail-divider');
const curveStroke = document.getElementById('curve-stroke');
const tailStroke = document.getElementById('curve-tail-stroke');
const leapArc = document.getElementById('leap-arc');
const tracerLine = document.getElementById('tracer-line');
const tracerRing = document.getElementById('tracer-ring');
const tracerDot = document.getElementById('tracer-dot');
const tagGroup = document.getElementById('tracer-tag-group');
const tagText = document.getElementById('tracer-tag-text');
const axisLeft = document.getElementById('axis-left-label');
const axisMid = document.getElementById('axis-mid-label');
const axisRight = document.getElementById('axis-right-label');
const headingEl = document.getElementById('curve-heading');
const copyEl = document.getElementById('curve-copy');
const stepBtns = document.querySelectorAll('.curve-step');

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function getLayout() {
  if (window.innerWidth <= 760) {
    return {
      mobile: true,
      viewW: 640,
      viewH: 440,
      xMin: 20,
      xMax: 620,
      baselineY: 382,
      guideTop: 42,
      sigmaY: 30,
      axisY: 418,
      tickStep: 30,
      majorStep: 90,
      muStart: 172,
      muSpan: 246,
      sigmaBase: 76,
      sigmaWave: 8,
      ampBase: 278,
      ampGain: 28,
      tagMinY: 44,
      tagMaxY: 310,
      tagOffsetY: 52
    };
  }
  return {
    mobile: false,
    viewW: 1080,
    viewH: 396,
    xMin: 40,
    xMax: 1040,
    baselineY: 322,
    guideTop: 46,
    sigmaY: 36,
    axisY: 358,
    tickStep: 40,
    majorStep: 120,
    muStart: 290,
    muSpan: 410,
    sigmaBase: 126,
    sigmaWave: 16,
    ampBase: 216,
    ampGain: 26,
    tagMinY: 48,
    tagMaxY: 250,
    tagOffsetY: 56
  };
}

let layout = getLayout();

function gaussianY(x, mu, sigma, amp) {
  const z = (x - mu) / sigma;
  return layout.baselineY - amp * Math.exp(-0.5 * z * z);
}

function getParams(p) {
  const clamped = clamp(p, 0, 1);
  const e = easeInOut(clamped);
  const mu = layout.muStart + layout.muSpan * e;
  const sigma = layout.sigmaBase + layout.sigmaWave * Math.sin(clamped * Math.PI);
  const amp = layout.ampBase + layout.ampGain * clamped;
  const tailStart = mu + (1.05 - 0.25 * clamped) * sigma;
  const sigmaOffset = -0.65 + 2.40 * e;
  const tracerX = mu + sigmaOffset * sigma;
  return { mu, sigma, amp, tailStart, tracerX, sigmaOffset };
}

function buildStroke(xStart, xEnd, mu, sigma, amp, step = 10) {
  let d = '';
  for (let x = xStart; x < xEnd; x += step) {
    const y = gaussianY(x, mu, sigma, amp).toFixed(1);
    d += (d ? ' L' : 'M') + x.toFixed(1) + ',' + y;
  }
  d += ' L' + xEnd.toFixed(1) + ',' + gaussianY(xEnd, mu, sigma, amp).toFixed(1);
  return d;
}

function buildArea(xStart, xEnd, mu, sigma, amp, step = 10) {
  if (xStart >= xEnd) return '';
  let d = `M${xStart.toFixed(1)},${layout.baselineY}`;
  for (let x = xStart; x < xEnd; x += step) {
    const y = gaussianY(x, mu, sigma, amp).toFixed(1);
    d += ` L${x.toFixed(1)},${y}`;
  }
  d += ` L${xEnd.toFixed(1)},${gaussianY(xEnd, mu, sigma, amp).toFixed(1)} L${xEnd.toFixed(1)},${layout.baselineY} Z`;
  return d;
}

function applyLayout() {
  layout = getLayout();
  svgEl.setAttribute('viewBox', `0 0 ${layout.viewW} ${layout.viewH}`);

  baselineAxis.setAttribute('x1', String(layout.xMin));
  baselineAxis.setAttribute('x2', String(layout.xMax));
  baselineAxis.setAttribute('y1', String(layout.baselineY));
  baselineAxis.setAttribute('y2', String(layout.baselineY));

  [guideLeft, guideMean, guideRight].forEach(line => {
    line.setAttribute('y1', String(layout.guideTop));
    line.setAttribute('y2', String(layout.baselineY));
  });
  [sigmaLeft, sigmaMean, sigmaRight].forEach(label => {
    label.setAttribute('y', String(layout.sigmaY));
  });

  originAnchor.setAttribute('cx', String(layout.muStart));
  originAnchor.setAttribute('cy', String(layout.baselineY));
  tailDivider.setAttribute('y2', String(layout.baselineY));
  tracerLine.setAttribute('y2', String(layout.baselineY));

  axisLeft.setAttribute('x', String(layout.xMin));
  axisLeft.setAttribute('y', String(layout.axisY));
  axisMid.setAttribute('x', String(layout.viewW / 2));
  axisMid.setAttribute('y', String(layout.axisY));
  axisRight.setAttribute('x', String(layout.xMax));
  axisRight.setAttribute('y', String(layout.axisY));

  rulerTicks.innerHTML = '';
  for (let x = layout.xMin; x <= layout.xMax; x += layout.tickStep) {
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const major = (x - layout.xMin) % layout.majorStep === 0;
    tick.setAttribute('class', 'svg-ruler');
    tick.setAttribute('x1', String(x));
    tick.setAttribute('x2', String(x));
    tick.setAttribute('y1', String(layout.baselineY));
    tick.setAttribute('y2', String(major ? layout.baselineY + 9 : layout.baselineY + 5));
    rulerTicks.appendChild(tick);
  }

  const initParams = getParams(0);
  originGhost.setAttribute('d', buildStroke(layout.xMin, layout.xMax, initParams.mu, initParams.sigma, initParams.amp, 12));
}

applyLayout();

let activeStage = -1;
let currentP = 0;
let targetP = 0;
let rafId = null;

function setStage(index) {
  if (index === activeStage) return;
  activeStage = index;
  headingEl.textContent = stages[index].heading;
  copyEl.textContent = stages[index].copy;
  stepBtns.forEach((btn, idx) => {
    btn.setAttribute('aria-pressed', String(idx === index));
  });
}

function render(p) {
  const { mu, sigma, amp, tailStart, tracerX, sigmaOffset } = getParams(p);
  const clampedTailStart = clamp(tailStart, layout.xMin, layout.xMax - 24);
  const tailStartY = gaussianY(clampedTailStart, mu, sigma, amp);
  const peakY = gaussianY(mu, mu, sigma, amp);
  const clampedTracerX = clamp(tracerX, layout.xMin + 10, layout.xMax - 10);
  const tracerY = gaussianY(clampedTracerX, mu, sigma, amp);

  const leftGuideX = clamp(mu - sigma, layout.xMin, layout.xMax);
  const rightGuideX = clamp(mu + sigma, layout.xMin, layout.xMax);
  guideLeft.setAttribute('x1', leftGuideX.toFixed(1));
  guideLeft.setAttribute('x2', leftGuideX.toFixed(1));
  guideMean.setAttribute('x1', mu.toFixed(1));
  guideMean.setAttribute('x2', mu.toFixed(1));
  guideRight.setAttribute('x1', rightGuideX.toFixed(1));
  guideRight.setAttribute('x2', rightGuideX.toFixed(1));
  sigmaLeft.setAttribute('x', leftGuideX.toFixed(1));
  sigmaMean.setAttribute('x', mu.toFixed(1));
  sigmaRight.setAttribute('x', rightGuideX.toFixed(1));

  bodyFill.setAttribute('d', buildArea(layout.xMin, layout.xMax, mu, sigma, amp, 12));
  curveStroke.setAttribute('d', buildStroke(layout.xMin, layout.xMax, mu, sigma, amp, 10));

  const tailArea = buildArea(clampedTailStart, layout.xMax, mu, sigma, amp, 10);
  tailFill.setAttribute('d', tailArea);
  tailFill.setAttribute('opacity', (0.34 + 0.31 * p).toFixed(2));
  tailHatch.setAttribute('d', tailArea);
  tailHatch.setAttribute('opacity', (0.55 + 0.45 * p).toFixed(2));
  tailDivider.setAttribute('x1', clampedTailStart.toFixed(1));
  tailDivider.setAttribute('x2', clampedTailStart.toFixed(1));
  tailDivider.setAttribute('y1', tailStartY.toFixed(1));
  tailStroke.setAttribute('d', buildStroke(clampedTailStart, layout.xMax, mu, sigma, amp, 8));

  const originOpacity = clamp((p - 0.10) / 0.22, 0, 0.78).toFixed(2);
  originGhost.setAttribute('opacity', originOpacity);
  originAnchor.setAttribute('opacity', originOpacity);

  const lags = [0.09, 0.18, 0.28, 0.39];
  const opacities = [0.30, 0.21, 0.14, 0.08];
  lags.forEach((lag, i) => {
    const gp = p - lag;
    if (gp <= 0.01) {
      ghostEls[i].setAttribute('opacity', '0');
    } else {
      const g = getParams(gp);
      ghostEls[i].setAttribute('d', buildStroke(layout.xMin, layout.xMax, g.mu, g.sigma, g.amp, 14));
      ghostEls[i].setAttribute('opacity', (opacities[i] * clamp(p * 3.5, 0, 1)).toFixed(2));
    }
  });

  if (p > 0.35) {
    const ctrlX = (mu + clampedTracerX) / 2;
    const ctrlY = clamp(Math.min(peakY, tracerY) - 34, layout.tagMinY, layout.tagMaxY - 30);
    leapArc.setAttribute('d', `M${mu.toFixed(1)},${peakY.toFixed(1)} Q${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${clampedTracerX.toFixed(1)},${tracerY.toFixed(1)}`);
    leapArc.setAttribute('opacity', clamp((p - 0.35) / 0.30, 0, 0.85).toFixed(2));
  } else {
    leapArc.setAttribute('opacity', '0');
  }

  tracerLine.setAttribute('x1', clampedTracerX.toFixed(1));
  tracerLine.setAttribute('x2', clampedTracerX.toFixed(1));
  tracerLine.setAttribute('y1', tracerY.toFixed(1));

  tracerRing.setAttribute('cx', clampedTracerX.toFixed(1));
  tracerRing.setAttribute('cy', tracerY.toFixed(1));
  tracerDot.setAttribute('cx', clampedTracerX.toFixed(1));
  tracerDot.setAttribute('cy', tracerY.toFixed(1));

  const tagX = clamp(clampedTracerX - 34, layout.xMin - 12, layout.xMax + 12 - 68);
  const tagY = clamp(tracerY - layout.tagOffsetY, layout.tagMinY, layout.tagMaxY);
  tagGroup.setAttribute('transform', `translate(${tagX.toFixed(1)}, ${tagY.toFixed(1)})`);
  const sign = sigmaOffset >= 0 ? '+' : '';
  tagText.textContent = `${sign}${sigmaOffset.toFixed(1)}σ`;

  const stageIndex = p < 0.33 ? 0 : p < 0.68 ? 1 : 2;
  setStage(stageIndex);
}

function getTargetProgress() {
  const rect = trackEl.getBoundingClientRect();
  const stickyTop = window.innerWidth <= 760 ? 74 : 82;
  const stickyHeight = window.innerHeight - stickyTop;
  const scrollable = trackEl.offsetHeight - stickyHeight;
  if (scrollable <= 0) return currentP;
  return clamp((stickyTop - rect.top) / scrollable, 0, 1);
}

function tick() {
  const diff = targetP - currentP;
  if (Math.abs(diff) < 0.0005) {
    currentP = targetP;
    render(currentP);
    rafId = null;
    return;
  }
  currentP += diff * 0.14;
  render(currentP);
  rafId = requestAnimationFrame(tick);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScroll() {
  if (reducedMotion) return;
  targetP = getTargetProgress();
  if (!rafId) rafId = requestAnimationFrame(tick);
}

function onResize() {
  if ((window.innerWidth <= 760) !== layout.mobile) {
    applyLayout();
    render(currentP);
  }
  onScroll();
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onResize, { passive: true });

const stageTargets = [0.04, 0.50, 0.96];
stepBtns.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    const desiredP = stageTargets[idx];
    const stickyTop = window.innerWidth <= 760 ? 74 : 82;
    const stickyHeight = window.innerHeight - stickyTop;
    const scrollable = trackEl.offsetHeight - stickyHeight;
    if (reducedMotion || scrollable <= 0) {
      currentP = desiredP;
      targetP = desiredP;
      render(currentP);
      return;
    }
    const trackTop = window.scrollY + trackEl.getBoundingClientRect().top;
    window.scrollTo({
      top: trackTop - stickyTop + desiredP * scrollable,
      behavior: 'smooth'
    });
  });
});

targetP = reducedMotion ? 0.96 : getTargetProgress();
currentP = targetP;
render(currentP);

const track = (name, params) => window.gtag?.('event', name, params);
const locationOf = el => el.closest('section')?.id || el.closest('header, footer')?.localName || 'page';

document.addEventListener('click', event => {
  const summary = event.target.closest('details.project > summary');
  if (summary && !summary.parentElement.open) {
    track('project_expand', { project: summary.querySelector('.project-title').firstChild.textContent.trim() });
  }
  const link = event.target.closest('a[href]');
  if (!link) return;
  const href = link.getAttribute('href');
  const link_location = locationOf(link);
  if (href.startsWith('mailto:')) track('contact_click', { method: 'email', link_location });
  else if (href.startsWith('#')) track('nav_click', { target: href.slice(1) || 'top', link_location });
  else if (link.classList.contains('personal-card')) track('select_content', { content_type: 'project', item_id: link.querySelector('strong').textContent });
  else track('social_click', { network: new URL(link.href).hostname.replace('www.', ''), link_location });
});

const seenSections = new Set();
const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  const halfVisible = entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= innerHeight / 2;
  if (!halfVisible || seenSections.has(entry.target.id)) return;
  seenSections.add(entry.target.id);
  track('section_view', { section: entry.target.id });
}), { threshold: [0, 0.25, 0.5, 0.75, 1] });
document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));

const consentBanner = document.querySelector('.consent');
const storedConsent = () => { try { return localStorage.getItem('analytics-consent'); } catch (e) { return null; } };
const clearAnalyticsCookies = () => document.cookie.split('; ').map(c => c.split('=')[0]).filter(name => name.startsWith('_ga')).forEach(name => {
  [location.hostname, '.' + location.hostname.replace(/^www\./, '')].forEach(domain => { document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`; });
  document.cookie = `${name}=; Max-Age=0; path=/`;
});
consentBanner.hidden = storedConsent() !== null;
consentBanner.addEventListener('click', event => {
  const choice = event.target.closest('[data-consent]')?.dataset.consent;
  if (!choice) return;
  try { localStorage.setItem('analytics-consent', choice); } catch (e) {}
  window.gtag?.('consent', 'update', { analytics_storage: choice });
  if (choice === 'denied') clearAnalyticsCookies();
  consentBanner.hidden = true;
});
document.querySelector('.consent-open').addEventListener('click', () => {
  consentBanner.hidden = false;
  consentBanner.querySelector('button').focus();
});
