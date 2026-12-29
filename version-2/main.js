const $ = id => document.getElementById(id);
const root = document.documentElement;

/* ───────── Galleries: add or remove images here ───────── */
// A third entry makes the item a video, with the first file as its still picture.
const GALLERIES = {
  internship: {
    folder: 'assets/photos/internship/',
    items: [['certificate.webp', 'Certificate of internship completion, Makerspace']],
  },
  dog: {
    folder: 'assets/photos/dog/',
    items: [
      ['standing.webp', 'RoboDog on its feet'],
      ['moving.webp', 'RoboDog moving', 'moving.mp4'],
      ['bench.webp', 'On the bench with its computer'],
      ['early-build.webp', 'An early build of the frame'],
      ['demo.webp', 'Showing RoboDog to visitors'],
      ['demo-wide.webp', 'Questions during the demo'],
      ['nqcomp-certificate.webp', 'Certificate of presentation, NQComp 2026'],
      ['dashboard-devices.webp', 'RoboDog Vision on a laptop and a phone'],
      ['dashboard-dark.webp', 'The dashboard, dark theme'],
      ['dashboard-light.webp', 'The dashboard, light theme'],
      ['dashboard-phone.webp', 'The dashboard on a phone'],
      ['live-view.webp', 'Live view with unknown people marked'],
      ['live-alert.webp', 'An alert: unknown person here for 20 seconds'],
      ['finding-people.webp', 'Finding people and faces'],
      ['seeing-in-the-dark.webp', 'Seeing in the dark: before and after'],
      ['known-people.webp', 'The people RoboDog knows'],
      ['alert-settings.webp', 'Schedule and alert settings'],
      ['first-start.webp', 'Setting a password on first start'],
    ],
  },
  humanoid: {
    folder: 'assets/photos/humanoid/',
    items: [
      ['bench.webp', 'Humanoid upper body on the bench'],
      ['arms-out.webp', 'Both arms spread'],
      ['printing.webp', 'A part on the 3D printer'],
      ['stand.webp', 'On its taller stand'],
    ],
  },
  caretoken: {
    folder: 'assets/photos/caretoken/',
    items: [
      ['find-a-time.webp', 'Every free time on one board'],
      ['doctors.webp', 'Find a doctor'],
      ['doctor-profile.webp', 'Doctor profile and booking'],
      ['my-appointments.webp', 'Tokens and appointments'],
      ['doctor-queue.webp', 'The doctor\'s queue for today'],
      ['doctor-requests.webp', 'Requests waiting for the doctor'],
      ['admin-overview.webp', 'Clinic overview'],
      ['admin-bookings.webp', 'Clinic bookings'],
      ['login.webp', 'Log in'],
      ['find-a-time-dark.webp', 'Dark theme'],
      ['phone-find-a-time.webp', 'Free times on a phone'],
      ['phone-my-appointments.webp', 'Appointments on a phone'],
      ['phone-doctor-queue.webp', 'Doctor\'s queue on a phone'],
    ],
  },
  traffic: {
    folder: 'assets/photos/traffic/',
    items: [
      ['battle-mgroad-light.webp', 'Four controllers, same traffic: MG Road'],
      ['camera-counting-dark.webp', 'Counting vehicles in a real video'],
      ['predict-mgroad-dark.webp', 'Queues forecast one minute ahead, MG Road'],
      ['results-mgroad-dark.webp', '80 traffic patterns compared, MG Road'],
      ['results-majestic-light.webp', '80 traffic patterns compared, Majestic'],
      ['inside-the-ai-mgroad-light.webp', 'Why the AI picks a light, MG Road'],
      ['inside-the-ai-majestic-dark.webp', 'Why the AI picks a light, Majestic'],
      ['battle-goraguntepalya-light.webp', 'Four controllers at Goraguntepalya'],
      ['battle-majestic-map-dark.webp', 'Four controllers across Majestic'],
      ['battle-gridcity-dark.webp', 'Four controllers in the grid city'],
      ['camera-start-light.webp', 'Drawing the counting line'],
      ['camera-finished-dark.webp', 'The finished vehicle count'],
      ['battle-from-video-dark.webp', 'The city running on traffic from the video'],
      ['predict-majestic-light.webp', 'Queues forecast one minute ahead, Majestic'],
      ['train-dark.webp', 'Training a new AI'],
      ['play-start.webp', 'Can you beat the AI?'],
      ['play-mgroad-light.webp', 'Playing every junction at once'],
      ['play-mgroad-light-result.webp', 'You against the AI, MG Road'],
      ['play-goraguntepalya-dark.webp', 'Playing one junction'],
      ['play-goraguntepalya-dark-result.webp', 'You against the AI, Goraguntepalya'],
      ['phone-battle-mgroad.webp', 'Controllers compared on a phone'],
      ['phone-predict-goraguntepalya.webp', 'The forecast on a phone'],
    ],
  },
  home: {
    folder: 'assets/photos/home-guardian/',
    items: [
      ['live-camera.webp', 'Live camera, shown with a demo scene'],
      ['dashboard-dark.webp', 'Dashboard'],
      ['recent-visits.webp', 'Recent visits'],
      ['alerts.webp', 'Alerts sent by text message'],
      ['dashboard-light.webp', 'Light theme'],
      ['phone.webp', 'On a small screen'],
    ],
  },
  awards: {
    folder: 'assets/awards/',
    items: [
      ['best-innovator.webp', 'Best Innovator Award'],
      ['hackathon.webp', 'Smart India Hackathon internal round, third place'],
      ['student-expo.webp', 'Student Expo 2024, top 25 of 450'],
      ['anveshan.webp', 'Anveshan 2024, South Zone'],
      ['achievers-dialogues.webp', 'Achievers Dialogues volunteer'],
    ],
  },
  certificates: {
    folder: 'assets/certificates/',
    items: [
      ['full-stack-bootcamp.webp', 'The Complete Full-Stack Web Development Bootcamp'],
      ['data-visualization.webp', 'Data Visualization Techniques'],
      ['dsa-using-java.webp', 'DSA using Java'],
      ['beginner-dsa-java.webp', 'Beginner DSA in Java'],
    ],
  },
};

/* ───────── Menu ───────── */
const menu = $('menu'), menuToggle = $('menuToggle');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', open);
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuToggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('click', e => { if (!e.target.closest('.top')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuToggle.focus(); }
});

// Mark the section being read
const links = [...menu.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section')];
function markSection() {
  document.querySelector('.top').classList.toggle('solid', scrollY > 24);
  const line = innerHeight * 0.35;
  let now = sections.filter(s => s.getBoundingClientRect().top <= line).pop();
  if (innerHeight + scrollY >= root.scrollHeight - 4) now = sections[sections.length - 1];
  const id = now && now.id;
  for (const a of links) a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
addEventListener('scroll', markSection, { passive: true });
addEventListener('resize', markSection);
markSection();

/* ───────── Resume ─────────
   To update it, replace assets/Hemanth-G-Resume.pdf and keep the name. False hides the buttons. */
const HAS_RESUME = true;
for (const a of document.querySelectorAll('[data-resume]')) a.hidden = !HAS_RESUME;

/* ───────── 3D scenes ───────── */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvases = [...document.querySelectorAll('canvas[data-scene]')];
let world = null;
try { world = Scenes.start({ canvases, still: calm.matches, night: root.dataset.theme === 'dark' }); }
catch (e) { root.classList.add('no-3d'); }   // no WebGL: the page still reads in full

if (world) {
  const { hero, peek } = world.stages;
  calm.addEventListener('change', () => world.setStill(calm.matches));
  // Every model watches the pointer
  let resting = 0;
  const lookAt = (stage, x, y) => {
    const r = stage.canvas.getBoundingClientRect();
    stage.look.x = (x - r.left - r.width / 2) / (innerWidth * .5);
    stage.look.y = (y - r.top - r.height * .38) / (innerHeight * .6);
  };
  addEventListener('pointermove', e => {
    resting = performance.now() + 4000;
    for (const k in world.stages) if (k !== 'peek' || !document.activeElement.closest('form')) lookAt(world.stages[k], e.clientX, e.clientY);
  }, { passive: true });
  // With no pointer around, the robot glances about by itself
  setInterval(() => {
    if (performance.now() < resting) return;
    hero.look.x = Math.random() * 1.2 - .75; hero.look.y = Math.random() * .5 - .2;
    if (!document.activeElement.closest('form')) { peek.look.x = Math.random() - .5; peek.look.y = Math.random() * .4; }
  }, 2200);
  setTimeout(() => hero.model.greet(3), 700);
  $('robot').addEventListener('click', () => hero.model.jump());

  // In the contact form it follows what is being typed
  const watch = e => {
    if (!e.target.matches('#name, textarea')) return;
    const r = e.target.getBoundingClientRect(), typed = Math.min(1, e.target.value.length / 34);
    lookAt(peek, r.left + 20 + (r.width - 40) * typed, r.top + 20);
    peek.look.x *= 1.5;
  };
  $('contactForm').addEventListener('focusin', watch);
  $('contactForm').addEventListener('input', watch);

  // Drag a project model to turn it
  for (const k of ['dog', 'humanoid', 'traffic', 'calendar', 'home']) {
    const { canvas } = world.stages[k];
    let from = null;
    canvas.addEventListener('pointerdown', e => { from = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (from !== null) { world.stages[k].drag += (e.clientX - from) * .011; from = e.clientX; } });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { from = null; });
  }
}

/* ───────── Project picker ───────── */
const tabs = [...document.querySelectorAll('.picker [role="tab"]')];
function pick(tab) {
  for (const t of tabs) {
    const on = t === tab, page = $(t.getAttribute('aria-controls'));
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    page.hidden = !on;
    page.classList.toggle('enter', on);
    const canvas = on && page.querySelector('canvas');
    if (canvas && world && !calm.matches) world.stages[canvas.dataset.scene].enter();
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => pick(tab));
  tab.addEventListener('keydown', e => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    pick(next); next.focus();
  });
});

/* ───────── Cards that lean toward the pointer ───────── */
if (matchMedia('(hover: hover)').matches && !calm.matches) for (const el of document.querySelectorAll('[data-tilt]')) {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
    el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
}

/* Typing on a real keyboard presses the matching skill keys */
addEventListener('keydown', e => {
  if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || document.activeElement.closest('form, dialog')) return;
  for (const li of document.querySelectorAll('.keys ul:not(.plain) li')) if (li.textContent[0].toLowerCase() === e.key.toLowerCase()) {
    li.classList.add('down'); setTimeout(() => li.classList.remove('down'), 260);
  }
});

/* ───────── Day and night ───────── */
function setTheme(name) {
  root.dataset.theme = name;
  $('themeToggle').setAttribute('aria-label', name === 'dark' ? 'Switch to day' : 'Switch to night');
  document.querySelector('meta[name="theme-color"]').content = name === 'dark' ? '#181a21' : '#e8edf5';
  if (world) world.setNight(name === 'dark');
}
setTheme(root.dataset.theme);
$('themeToggle').addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('portfolio-theme', next); } catch (e) { /* storage blocked: still switches for this visit */ }
});

/* ───────── Gallery viewer ───────── */
const viewer = $('viewer'), thumbs = $('viewerThumbs');
let gallery, index = 0;

function stopVideo() {
  const video = $('viewerVideo');
  video.pause();
  if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
}
function show(i) {
  const { folder, items } = gallery;
  index = (i + items.length) % items.length;
  const [file, title, film] = items[index], video = $('viewerVideo');
  $('viewerImage').hidden = !!film;
  video.hidden = !film;
  stopVideo();
  if (film) {
    video.poster = folder + file;
    video.src = folder + film;
    video.setAttribute('aria-label', title);
    if (!calm.matches) video.play().catch(() => {});   // blocked autoplay: the controls still work
  }
  $('viewerPrev').hidden = $('viewerNext').hidden = thumbs.hidden = items.length < 2;
  $('viewerImage').src = folder + file;
  $('viewerImage').alt = title;
  $('viewerTitle').textContent = title;
  $('viewerCount').textContent = `${index + 1} of ${items.length}`;
  [...thumbs.children].forEach((b, n) => {
    if (n !== index) return b.removeAttribute('aria-current');
    b.setAttribute('aria-current', 'true');
    thumbs.scrollLeft = b.offsetLeft - thumbs.clientWidth / 2 + b.clientWidth / 2;
  });
}
function openGallery(name, start) {
  gallery = GALLERIES[name];
  thumbs.replaceChildren(...gallery.items.map(([file, title], n) => {
    const b = document.createElement('button'), img = new Image();
    b.type = 'button';
    b.setAttribute('aria-label', title);
    img.loading = 'lazy'; img.src = gallery.folder + file; img.alt = '';
    b.append(img);
    b.addEventListener('click', () => show(n));
    return b;
  }));
  viewer.showModal();
  root.style.overflow = 'hidden';
  show(start);
}
for (const b of document.querySelectorAll('[data-gallery]')) {
  b.addEventListener('click', () => openGallery(b.dataset.gallery, Number(b.dataset.index || 0)));
}
$('viewerPrev').addEventListener('click', () => show(index - 1));
$('viewerNext').addEventListener('click', () => show(index + 1));
$('viewerClose').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => { root.style.overflow = ''; stopVideo(); });
viewer.addEventListener('click', e => { if (e.target.matches('.frame')) viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (e.target.matches('video')) return;   // arrows seek inside the video
  if (e.key === 'ArrowLeft') show(index - 1);
  if (e.key === 'ArrowRight') show(index + 1);
});
let touchX = null;
viewer.addEventListener('touchstart', e => { touchX = e.target.closest('.frame') ? e.changedTouches[0].clientX : null; }, { passive: true });
viewer.addEventListener('touchend', e => {
  if (touchX === null) return;
  const moved = e.changedTouches[0].clientX - touchX;
  if (Math.abs(moved) > 50) show(index + (moved < 0 ? 1 : -1));
});

/* ───────── Awards and certificates: a carousel in 3D ─────────
   `at` is the card in front. It eases toward `to`, and every card is placed by its distance from it. */
for (const reel of document.querySelectorAll('.reel')) {
  const deck = reel.querySelector('.deck'), cards = [...deck.children], count = cards.length;
  let at = 0, to = 0, frame = 0, drag = null, dragged = false;
  reel.classList.add('on');

  const front = () => ((Math.round(to) % count) + count) % count;
  const place = () => cards.forEach((card, i) => {
    let d = (((i - at) % count) + count) % count;
    if (d > count / 2) d -= count;
    const far = Math.abs(d), side = Math.max(-1, Math.min(1, d));
    card.style.transform = `translateX(${side * 58 + (d - side) * 2}%) translateZ(${-Math.min(far, 1) * 260 - Math.max(0, far - 1) * 160}px) rotateY(${side * -48}deg)`;
    card.style.zIndex = 10 - Math.round(far * 2);
    card.style.visibility = far > 1.85 && count < 5 ? 'hidden' : '';
    card.firstElementChild.style.filter = `brightness(${1 - Math.min(far, 2) * .22})`;
    card.lastElementChild.style.opacity = Math.max(0, 1 - far * 2.5);
  });
  const run = () => {
    at += (to - at) * .16;
    if (Math.abs(to - at) < .002) { at = to; frame = 0; } else frame = requestAnimationFrame(run);
    place();
  };
  const go = n => {
    to = n;
    const f = front();
    cards.forEach((card, i) => { card.classList.toggle('front', i === f); card.tabIndex = i === f ? 0 : -1; });
    reel.querySelector('[role="status"]').textContent = `${f + 1} of ${count}`;
    if (calm.matches) { at = to; place(); } else if (!frame) frame = requestAnimationFrame(run);
  };

  for (const b of reel.querySelectorAll('[data-step]')) b.addEventListener('click', () => go(Math.round(to) + Number(b.dataset.step)));
  reel.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const inDeck = deck.contains(document.activeElement);
    go(Math.round(to) + step);
    if (inDeck) cards[front()].focus({ preventScroll: true });
  });
  deck.addEventListener('pointerdown', e => { if (e.button === 0) { drag = { x: e.clientX, from: to }; dragged = false; } });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const moved = e.clientX - drag.x;
    if (Math.abs(moved) > 6) dragged = true;
    if (!dragged) return;
    to = drag.from - moved / (cards[0].offsetWidth * .6);
    if (!frame) frame = requestAnimationFrame(run);
  });
  const drop = e => {
    if (!drag) return;
    const moved = e.clientX - drag.x, { from } = drag;
    drag = null;
    if (!dragged) return;
    const near = Math.round(to);   // a short flick still turns one card
    go(near === from && Math.abs(moved) > 40 ? from - Math.sign(moved) : near);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  // A side card comes to the front first; only the front one opens the viewer
  deck.addEventListener('click', e => {
    const i = cards.indexOf(e.target.closest('.deck > button'));
    if (i < 0) return;
    const swiped = dragged && e.detail > 0;
    dragged = false;
    if (!swiped && i === front()) return;
    e.stopPropagation();
    if (swiped) return;
    let d = i - front();
    if (d > count / 2) d -= count; else if (d < -count / 2) d += count;
    go(Math.round(to) + d);
  }, true);
  go(0); place();
}

/* ───────── Contact ───────── */
const EMAIL = 'ghemanth388@gmail.com', WHATSAPP = '919353000578';
const form = $('contactForm');
const RULES = {
  name: v => v ? '' : 'Add your name so I know who is writing.',
  message: v => v ? '' : 'Write a message first.',
};
function check(id) {
  const text = RULES[id]($(id).value.trim());
  $(id + 'Error').textContent = text;
  text ? $(id).setAttribute('aria-invalid', 'true') : $(id).removeAttribute('aria-invalid');
  return !text;
}
for (const id in RULES) $(id).addEventListener('input', () => { if ($(id).hasAttribute('aria-invalid')) check(id); });

function sendLink(way) {
  const name = $('name').value.trim(), message = $('message').value.trim(), topic = form.elements.topic.value;
  if (way === 'whatsapp') return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Hemanth, I'm ${name}.\nAbout: ${topic}\n\n${message}`)}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(`${topic}: message from ${name}`)}&body=${encodeURIComponent(`${message}\n\n${name}`.replace(/\n/g, '\r\n'))}`;
}
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter(id => !check(id));
  if (bad.length) return $(bad[0]).focus();
  const a = document.createElement('a');
  const way = e.submitter && e.submitter.value === 'email' ? 'email' : 'whatsapp';
  a.href = sendLink(way);
  if (way === 'whatsapp') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  a.click();
  if (world) world.stages.peek.model.greet(3);
  $('formStatus').textContent = `${way === 'email' ? 'Your email app' : 'WhatsApp'} should open now. Press send there to finish. If nothing opened, write to ${EMAIL}.`;
});

$('copyEmail').addEventListener('click', async () => {
  const b = $('copyEmail');
  try { await navigator.clipboard.writeText(EMAIL); b.textContent = 'Copied'; }
  catch (e) {            // clipboard blocked: select the address so it can be copied by hand
    getSelection().selectAllChildren($('emailText'));
    b.textContent = 'Selected';
  }
  setTimeout(() => { b.textContent = 'Copy email address'; }, 2000);
});
