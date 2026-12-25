const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('canvas');
let world = null;
try { world = Scenes.start({ canvases: [canvas], still: calm.matches }); }
catch (e) { document.documentElement.classList.add('no-3d'); }   // no WebGL: the words and buttons still work

if (world) {
  const robot = world.stages.welcome;
  calm.addEventListener('change', () => world.setStill(calm.matches));
  const lookAt = (x, y) => {
    const r = canvas.getBoundingClientRect();
    robot.look.x = (x - r.left - r.width / 2) / (innerWidth * .4);
    robot.look.y = (y - r.top - r.height * .35) / (innerHeight * .6);
  };
  let resting = 0;
  addEventListener('pointermove', e => { resting = performance.now() + 4000; lookAt(e.clientX, e.clientY); }, { passive: true });
  // The robot looks at whichever button has the keyboard
  addEventListener('focusin', e => {
    const r = e.target.getBoundingClientRect();
    resting = performance.now() + 4000;
    if (e.target.id !== 'robot') lookAt(r.left + r.width / 2, r.top + r.height / 2);
  });
  setInterval(() => {
    if (performance.now() < resting) return;
    robot.look.x = Math.random() * 1.2 - .6; robot.look.y = Math.random() * .4 - .15;
  }, 2200);
  setTimeout(() => robot.model.greet(4), 500);
}

/* ───────── The robot's welcome ─────────
   On every visit it introduces Hemanth by itself while the bar fills, then the portfolio opens.
   Browsers block sound until the visitor taps, so the words always show and a tap turns the voice on.
   Edit the lines here. A second text is what the voice says, when it should differ from the bubble:
   voices run "AI" together until it sounds like "I". */
const LINES = [
  ["Hi, I'm Hemanth's robot!"],
  ['Hemanth is a full-stack and AI engineer.', 'Hemanth is a full-stack and artificial intelligence engineer.'],
  ['Come on in!'],
];
const root = document.documentElement;
const words = document.getElementById('words'), invite = words.textContent;
const enter = document.getElementById('enter'), bar = document.getElementById('bar'), percent = document.getElementById('percent');
const model = world && world.stages.welcome.model;
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
// Some browsers load their voices late, so the first line waits a moment for them
const voicesReady = new Promise(done => {
  if (!canSpeak || speechSynthesis.getVoices().length) return done();
  speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
  setTimeout(done, 1000);
});
const wait = ms => new Promise(done => setTimeout(done, ms));
const readingTime = line => 700 + line.length * 60;
let turn = 0, opening = false, muted = !canSpeak, heard = false;

// Lets the portfolio know the visitor came through here. A shared link to a section, such as #work, still ends there.
const givePass = () => { try { sessionStorage.setItem('pass', 'yes'); } catch (e) { /* storage is off: the portfolio opens anyway */ } };
enter.href += location.search + location.hash;

/* The bar runs toward `goal` over `over` milliseconds */
let fill = 0, from = 0, goal = 0, since = 0, over = 1, frame = 0;
function drawBar(now) {
  fill = from + (goal - from) * Math.min(1, Math.max(0, now - since) / over);
  root.style.setProperty('--fill', fill.toFixed(4));
  const whole = Math.round(fill * 100);
  if (percent.textContent !== whole + '%') { percent.textContent = whole + '%'; bar.setAttribute('aria-valuenow', whole); }
  frame = opening ? requestAnimationFrame(drawBar) : 0;
}
function fillTo(share, ms) { from = fill; goal = share; since = performance.now(); over = Math.max(1, ms); }

/* Stops talking and loading. The page then waits for the button. */
function hush() {
  turn++;
  opening = heard = false;
  cancelAnimationFrame(frame);
  if (canSpeak) speechSynthesis.cancel();
  if (model) model.talk(false);
  root.classList.remove('loading', 'silent');
  words.textContent = invite;
}
/* A boy's voice: an Indian English one first, then any other English one. Browsers don't label voices
   as male or female, so these are the names of the male voices on Windows, Apple and Chrome. */
const BOYS = ['Prabhat', 'Ravi', 'Rishi', 'UK English Male', 'Ryan', 'Guy', 'Daniel', 'Arthur', 'Aaron', 'Mark', 'David', 'George', 'James', 'Alex', 'Fred'];
function pickVoice() {
  const all = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith('en'));
  for (const name of BOYS) {
    const voice = all.find(v => new RegExp('\\b' + name + '\\b').test(v.name));
    if (voice) return { voice, pitch: 1.2 };
  }
  // No known male voice, as on most Android phones: lower the pitch of what there is
  return { voice: all.find(v => v.lang.replace('_', '-') === 'en-IN') || all.find(v => v.default) || all[0], pitch: .75 };
}
function say([line, spoken = line], mine) {
  return new Promise(done => {
    words.textContent = line;
    if (model) model.talk(true);
    const began = performance.now(), reading = readingTime(line);
    let limit = 0, check = 0, ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      clearTimeout(limit); clearTimeout(check);
      if (mine === turn && model) model.talk(false);
      setTimeout(done, 200);
    };
    // No voice: leave the words up for as long as they take to read
    const readOnly = () => {
      if (ended || mine !== turn) return;
      muted = true;
      if (canSpeak) root.classList.add('silent');
      clearTimeout(limit);
      limit = setTimeout(finish, Math.max(0, reading - (performance.now() - began)));
    };
    if (muted) return readOnly();
    limit = setTimeout(finish, reading * 2.5);   // moves on if a voice never reports back
    const u = new SpeechSynthesisUtterance(spoken), { voice, pitch } = pickVoice();
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-IN';
    u.pitch = pitch; u.rate = 1.12;
    u.onstart = () => { heard = true; clearTimeout(check); fillTo(goal, reading * (spoken === line ? 1.4 : 1.6)); };   // speaking takes longer than reading
    // A device with no voice reports the end at once, so that counts as silence
    u.onend = () => { if (performance.now() - began < reading * .3) readOnly(); else finish(); };
    u.onerror = () => { clearTimeout(check); readOnly(); };
    check = setTimeout(() => { if (mine === turn) { readOnly(); speechSynthesis.cancel(); } }, 1200);   // some browsers block sound without saying so
    speechSynthesis.speak(u);
  });
}
async function welcome(open) {
  hush();
  const mine = turn;
  if (open) {
    opening = true;
    fill = 0; fillTo(0, 1);
    root.style.setProperty('--fill', 0);
    root.classList.add('loading');
    frame = requestAnimationFrame(drawBar);
  }
  if (model && !calm.matches) { model.jump(); model.greet(5); }
  if (!muted) { await voicesReady; if (mine !== turn) return; }
  const total = LINES.reduce((sum, [line]) => sum + readingTime(line), 0);
  let read = 0;
  for (const line of LINES) {
    read += readingTime(line[0]);
    fillTo(read / total, readingTime(line[0]) + 200);
    await say(line, mine);
    if (mine !== turn) return;
  }
  if (!open) return hush();
  fillTo(1, 150);
  await wait(200);
  if (mine !== turn) return;
  givePass();
  location.href = enter.href;
}

/* A tap plays the welcome out loud. Tapping again while it talks stops it. */
for (const id of ['robot', 'speak']) document.getElementById(id).addEventListener('click', () => {
  if (words.textContent !== invite && (heard || !canSpeak)) return hush();
  const open = opening;
  muted = !canSpeak;
  welcome(open);
});
enter.addEventListener('click', givePass);
document.getElementById('stay').addEventListener('click', () => { hush(); enter.focus({ preventScroll: true }); });
// Someone using the contact links, or another tab, shouldn't be moved on
const links = document.querySelector('nav');
for (const type of ['click', 'focusin']) links.addEventListener(type, () => { if (opening) hush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && opening) hush(); });
addEventListener('pagehide', hush);

/* Plays by itself on every visit. Going back from the portfolio, the page waits for the button. */
const arrival = performance.getEntriesByType('navigation')[0];
if (!arrival || arrival.type !== 'back_forward') {
  const begin = () => setTimeout(() => { if (!document.hidden && turn === 0) welcome(true); }, 700);
  if (!document.hidden) begin();
  else document.addEventListener('visibilitychange', begin, { once: true });
}
