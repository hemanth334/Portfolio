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

/* ───────── The robot's spoken welcome ─────────
   Browsers only allow sound after a click or tap, so it waits to be asked. Edit the lines here. */
const LINES = ['Hi there, and welcome!', "I'm Hemanth's robot.", 'Come in and see what he has built.'];
const words = document.getElementById('words'), invite = words.textContent;
const model = world && world.stages.welcome.model;
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
if (canSpeak) speechSynthesis.getVoices();   // asks the browser to load its voices early
let turn = 0;

function hush() {
  turn++;
  if (canSpeak) speechSynthesis.cancel();
  if (model) model.talk(false);
  words.textContent = invite;
}
function pickVoice() {
  const all = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith('en'));
  return all.find(v => v.lang.replace('_', '-') === 'en-IN') || all.find(v => v.default) || all[0];
}
function say(line, mine) {
  return new Promise(done => {
    words.textContent = line;
    if (model) model.talk(true);
    const finish = () => { clearTimeout(limit); if (mine === turn && model) model.talk(false); setTimeout(done, 220); };
    const reading = 900 + line.length * 65;
    let limit = setTimeout(finish, canSpeak ? reading * 2.5 : reading);   // moves on if a voice never reports back
    if (!canSpeak) return;
    const u = new SpeechSynthesisUtterance(line), voice = pickVoice();
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-IN';
    u.pitch = 1.35; u.rate = 1.02;
    u.onend = finish;
    u.onerror = () => { clearTimeout(limit); limit = setTimeout(finish, reading); };   // no sound: the words still show
    speechSynthesis.speak(u);
  });
}
async function welcome() {
  if (words.textContent !== invite) return hush();   // a second tap stops it
  const mine = ++turn;
  if (model && !calm.matches) { model.jump(); model.greet(5); }
  for (const line of LINES) { await say(line, mine); if (mine !== turn) return; }
  hush();
}
for (const id of ['robot', 'speak']) document.getElementById(id).addEventListener('click', welcome);
addEventListener('pagehide', hush);
