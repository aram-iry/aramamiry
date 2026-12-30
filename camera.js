// One reversible frame per scroll update. The HTML print remains the fallback.
const reel = document.querySelector('.reel');
const canvas = reel.querySelector('canvas');
const canal = reel.querySelector('img');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const ink = '#232425';
const paper = '#fff9e8';
const colors = ['#e65747', '#f5c46b', '#faeb95', '#90dcca'];

function box(x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function disc(x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function draw(progress) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 540, 600);
  const eject = Math.min(1, progress * 1.65);
  const develop = Math.max(0, (progress - .35) / .65);
  const flash = Math.max(0, 1 - Math.abs(progress - .13) * 10);

  // Backdrop and camera move at different speeds from the paper.
  disc(270, 312 - progress * 52, 245, '#faeb95');
  ctx.save();
  const tilt = -.085 + progress * .085;
  const shrink = 1 - progress * .36;
  const slot = 353 - progress * 160;
  ctx.translate(270, slot);
  ctx.rotate(tilt);
  ctx.save();
  ctx.scale(shrink, shrink);
  ctx.translate(0, -115);
  box(-212, -142, 424, 300, 35, '#25212633');
  box(-216, -150, 432, 294, 32, ink);
  box(-210, -144, 420, 235, 26, paper);
  colors.forEach((color, i) => box(-209, -12 + i * 16, 418, 16, 0, color));
  box(-183, -118, 114, 55, 9, ink);
  box(-176, -111, 100, 41, 5, '#d1c5ae');
  for (let x = -170; x < -78; x += 9) box(x, -108, 4, 35, 1, paper);
  box(92, -118, 88, 59, 11, ink);
  box(101, -110, 69, 42, 6, '#447070');
  box(110, -105, 41, 8, 4, '#90dcca');
  disc(-133, 16, 34, ink);
  disc(-133, 12 + flash * 5, 28, colors[0]);
  disc(0, -7, 91, ink);
  disc(0, -7, 82, '#716556');
  disc(0, -7, 76, '#16252b');
  disc(0, -7, 63 - flash * 18, '#36575a');
  disc(0, -7, 46 - flash * 18, '#121a24');
  disc(-24, -34, 15, '#90dcca');
  disc(20, 22, 7, paper);
  ctx.fillStyle = ink;
  ctx.font = 'bold italic 33px Georgia, serif';
  ctx.fillText('AA', 115, -22);
  box(-178, 102, 356, 30, 9, '#080d10');
  if (flash) {
    ctx.globalAlpha = flash;
    disc(-126, -91, 72, '#fffbe0');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Mask the hidden portion until the print passes in front of the camera.
  if (eject < 1) {
    ctx.beginPath();
    ctx.rect(-270, 0, 540, 650);
    ctx.clip();
  }
  ctx.translate(0, -79 + eject * 272 - develop * 28);
  ctx.rotate(develop * .12);
  const size = shrink + Math.max(0, (progress - .6) / .4) * .58;
  ctx.scale(size, size);
  box(-151, -167, 310, 355, 2, '#30252038');
  box(-155, -177, 310, 355, 2, paper);
  box(-140, -162, 280, 280, 0, '#423f38');
  ctx.globalAlpha = develop;
  ctx.drawImage(canal, -140, -162, 280, 280);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('AMSTERDAM', 0, 153);
  ctx.restore();
}

const work = document.querySelector('#work');
const stage = work.querySelector('.stage');
const film = work.querySelector('.film');
let travel = 0;
let lastOffset;

function measureFilm() {
  work.classList.toggle('reeling', motion.matches);
  travel = 0;
  if (!motion.matches) return;
  const lastCard = film.lastElementChild;
  const distance = lastCard.offsetLeft + lastCard.offsetWidth - film.clientWidth;
  const needed = film.offsetHeight + work.querySelector('h2').offsetHeight + 112;
  if (needed > stage.clientHeight || distance <= 0) {
    work.classList.remove('reeling');
    return;
  }
  travel = distance;
  lastOffset = undefined;
  work.style.setProperty('--travel', `${travel}px`);
  panFilm();
}

function panFilm() {
  if (!travel) return;
  const offset = stage.offsetTop;
  if (offset === lastOffset) return;
  lastOffset = offset;
  const progress = Math.min(1, Math.max(0, offset / travel));
  film.style.setProperty('--pan', `${-progress * travel}px`);
  film.style.setProperty('--position', `${15 + progress * 70}%`);
  film.style.setProperty('--depth', `${(progress - .5) * 32}px`);
  stage.style.setProperty('--progress', progress);
}

// Tab navigation must bring off-screen project links into view, too.
film.addEventListener('focusin', event => {
  if (!travel || !event.target.matches(':focus-visible')) return;
  const card = event.target.closest('article');
  const offset = card.offsetLeft - (film.clientWidth - card.offsetWidth) / 2;
  scrollTo({ top: work.offsetTop + Math.min(travel, Math.max(0, offset)), behavior: 'instant' });
  panFilm();
});

const nativeScroll = CSS.supports('(animation-timeline: view()) and (animation-range: entry 0% cover 35%)');
const entries = nativeScroll ? [] : Array.from(document.querySelectorAll('#experience li, #education li'));
function revealEntries() {
  if (!entries.length || !motion.matches) return;
  for (const entry of entries) {
    const range = entry.closest('#education') ? .48 : .35;
    const top = entry.parentElement.getBoundingClientRect().top + entry.offsetTop;
    const progress = (innerHeight - top) / ((innerHeight + entry.offsetHeight) * range);
    entry.style.setProperty('--delay', `${-Math.min(1, Math.max(0, progress))}s`);
  }
}

let pending = false;
let last;
function update() {
  pending = false;
  revealEntries();
  panFilm();
  if (canvas.hidden) return;
  const { top, height } = reel.getBoundingClientRect();
  const album = canvas.parentElement;
  const travel = height - album.offsetHeight;
  const start = parseFloat(getComputedStyle(album).top) || 0;
  const frame = Math.round(180 * Math.min(1, Math.max(0, (start - top) / travel)));
  if (frame !== last) draw(frame / 180);
  last = frame;
}
function schedule() {
  if (!pending && motion.matches) {
    pending = true;
    requestAnimationFrame(update);
  }
}
function enable() {
  canvas.hidden = !motion.matches;
  update();
}
if (ctx?.roundRect && CSS.supports('selector(:has(*))')) {
  canal.decode().then(() => {
    enable();
    motion.addEventListener('change', enable);
    measureFilm();
  }).catch(() => { canvas.hidden = true; });
}
measureFilm();
if (entries.length) {
  document.body.classList.add('scroll-fallback');
  revealEntries();
  motion.addEventListener('change', schedule);
}
motion.addEventListener('change', measureFilm);
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', () => {
  measureFilm();
  schedule();
});
