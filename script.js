/* =========================================================
   Musicala · Calentamiento y Estiramiento
   script.js — UI, temporizador, respiración, galería
========================================================= */

/* -----------------------
   Utilidades DOM y tiempo
----------------------- */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const fmt = (sec) => {
  sec = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
};

/* Auto-inicio del temporizador al cambiar de ejercicio */
const AUTO_START_ON_CHANGE = true;

/* -----------------------
   Mapa de imágenes (exactos)
----------------------- */
const IMG = {
  dedos:               "imagenes/dedos-estirados.webp",
  estiramientoDedos:   "imagenes/estiramiento-dedos.webp",
  hombrosArriba:       "imagenes/hombros.webp",
  palmaAbajo:          "imagenes/palma-abajo.webp",
  palmaArriba:         "imagenes/palma-arriba.webp",
  pies:                "imagenes/pies.webp",
  punosArriba:         "imagenes/punos.webp",
  sacudiendo:          "imagenes/sacudir-manos.webp",
  talonGluteo:         "imagenes/talon-gluteo.webp",
  tronco:              "imagenes/tronco.webp"
};

/* -----------------------
   Datos de ejercicios
----------------------- */
const EXERCISES = [
  {
    key: 'pies',
    t: 'Pies: puntas, talones y lados',
    zona: 'tobillos/pies',
    img: IMG.pies,
    dur: 30,
    tips: [
      'Eleva talones → apoya; luego puntas → apoya.',
      'Inclina suavemente a lado externo/interno.',
      'Apóyate en pared si lo necesitas.'
    ]
  },
  {
    key: 'cuadriceps',
    t: 'Cuádriceps: talón a glúteo',
    zona: 'piernas',
    img: IMG.talonGluteo,
    dur: 30,
    tips: [
      'Rodillas juntas, pelvis neutra.',
      'Lado izquierdo 15–20s, cambia de lado.',
      'No fuerces la rodilla; mantén respiración suave.'
    ]
  },
  {
    key: 'tronco',
    t: 'Tronco: giros a cada lado',
    zona: 'columna',
    img: IMG.tronco,
    dur: 30,
    tips: [
      'Pies separados al ancho de caderas.',
      'Gira suave a izq/der sin rebote.',
      'Hombros relajados.'
    ]
  },
  {
    key: 'sacudir',
    t: 'Sacudir manos para soltar tensión',
    zona: 'manos',
    img: IMG.sacudiendo,
    dur: 25,
    tips: [
      'Sacude arriba/abajo como “preocupad@”.',
      'Suave y suelto, sin dolor.',
      'Respira por la nariz, exhala por la boca.'
    ]
  },
  {
    key: 'antebrazo-palmas',
    t: 'Antebrazo y muñeca: palma arriba y palma abajo',
    zona: 'antebrazo',
    img: IMG.palmaArriba, // principal
    dur: 35,
    tips: [
      'Con brazo extendido, dedos hacia ti (palma arriba).',
      'Cambia a palma abajo (usa la otra mano con suavidad).',
      '20–30s por posición.'
    ],
    altImgs: [IMG.palmaAbajo]
  },
  {
    key: 'dedos-cuello',
    t: 'Palmas juntas + cabeza en U (muy suave)',
    zona: 'cuello/antebrazo',
    img: IMG.dedos,
    dur: 25,
    tips: [
      'Junta palmas y estira dedos.',
      'Dibuja una “U” con la barbilla, sin empujar.',
      'Rango corto y cómodo.'
    ]
  },
  {
    key: 'hombros',
    t: 'Hombros: elevaciones y círculos',
    zona: 'hombros/escápulas',
    img: IMG.hombrosArriba,
    dur: 30,
    tips: [
      'Eleva hombros → suelta 3 veces.',
      'Círculos amplios atrás y adelante.',
      'Cuello largo, mirada al frente.'
    ]
  },
  {
    key: 'punos',
    t: 'Puños: arriba y apertura',
    zona: 'manos/antebrazo',
    img: IMG.punosArriba,
    dur: 25,
    tips: [
      'Cierra puños y eleva, abre y baja.',
      '20 repeticiones suaves.',
      'Evita bloquear codos.'
    ]
  }
];

/* -----------------------
   Rutinas por duración
----------------------- */
const ROUTINES = {
  5:  [EXERCISES[0], EXERCISES[3], EXERCISES[4], EXERCISES[6]],
  10: [EXERCISES[0], EXERCISES[1], EXERCISES[2], EXERCISES[3], EXERCISES[4], EXERCISES[6]],
  15: [...EXERCISES]
};

/* -----------------------
   Estado global
----------------------- */
const State = {
  routineKey: localStorage.getItem('musicala-routine') || '5',
  routine: [],
  idx: 0,
  secondsPerEx: Number(localStorage.getItem('musicala-seconds')) || 30,
  sound: localStorage.getItem('musicala-sound') !== 'off',
  timerId: null,
  remaining: 30,
  running: false,
  waContext: null   // Web Audio
};

/* -----------------------
   Elementos
----------------------- */
const listEl   = $('#list');
const timeEl   = $('#time');
const secEl    = $('#seconds');
const startBtn = $('#start');
const resetBtn = $('#reset');
const soundChk = $('#sound-toggle');
const progressEl = $('#progress');
const stepCount = $('#step-count');
const prevBtn = $('#prev');
const nextBtn = $('#next');
const classMode = $('#classmode');
const classImg = $('#class-img');
const classCaption = $('#class-caption');
const classNotes = $('#class-notes');
const ringFg = $('#ring-fg');

// Respiración
const orb = $('#orb');
const breathToggle = $('#breath-toggle');
const phrase = $('#phrase');
const patternSel = $('#pattern');
const patternHint = $('#pattern-hint');

/* -----------------------
   Inicialización
----------------------- */
function init() {
  // Rutina inicial
  const saved = localStorage.getItem('musicala-routine');
  setRoutine(saved && ROUTINES[saved] ? saved : '5');

  // Segundos
  setSeconds(State.secondsPerEx);

  // Sonido
  soundChk.checked = State.sound;
  soundChk.addEventListener('change', () => {
    State.sound = soundChk.checked;
    localStorage.setItem('musicala-sound', State.sound ? 'on' : 'off');
  });

  // Botones de rutina
  $$('.js-pick-routine').forEach(btn => {
    btn.addEventListener('click', () => {
      setRoutine(btn.dataset.routine);
      $('#routine').scrollIntoView();
      startBtn.focus({ preventScroll: true });
    });
  });

  // Timer
  startBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);
  secEl.addEventListener('change', () => setSeconds(Number(secEl.value)));

  // Navegación pasos
  prevBtn.addEventListener('click', () => jumpIndex(State.idx - 1));
  nextBtn.addEventListener('click', () => jumpIndex(State.idx + 1));

  // Galería
  renderGallery();

  // Reto del día
  setupReto();

  // Atajos
  setupShortcuts();

  // Respiración
  setupBreathing();

  // Accesibilidad / estado UI
  updateProgress();
  updateStepperButtons();
}
document.addEventListener('DOMContentLoaded', init);

/* -----------------------
   Rutina: set, render, progreso
----------------------- */
function setRoutine(key) {
  State.routineKey = key;
  State.routine = key === 'all' ? [...EXERCISES] : [...ROUTINES[key]];
  State.idx = 0;

  $$('.js-pick-routine').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.routine === key));
  });

  localStorage.setItem('musicala-routine', key);

  // Render lista y activar modo clase (visible si hay elementos)
  renderRoutine(State.routine);
  classMode.hidden = State.routine.length === 0;
  if (!classMode.hidden) renderClassView(State.routine[0]);

  updateProgress();
  updateStepperButtons();

  // Reinicia timer a los segundos configurados (pero NO auto-arranca aquí)
  resetTimer();
  updateRoutineDuration();
}

function renderRoutine(items) {
  listEl.innerHTML = '';
  items.forEach((it, idx) => {
    const row = document.createElement('div');
    row.className = 'exo';
    row.innerHTML = `
      <img class="thumb" src="${it.img}" alt="Ejercicio ${idx + 1}: ${it.t}" loading="lazy"
           onerror="this.style.display='none'">
      <div>
        <h4>${idx + 1}. ${it.t}</h4>
        <small>ZONA: ${it.zona.toUpperCase()} · SUG.: ${it.dur}s</small>
      </div>
      <label class="chip">✔️ Hecho <input type="checkbox" aria-label="Marcar ejercicio ${idx + 1} como hecho"></label>
    `;
    listEl.appendChild(row);
  });
}

function renderClassView(item) {
  classImg.src = item.img;
  classImg.alt = `${item.t} — Zona: ${item.zona}`;
  classCaption.textContent = item.t;
  classNotes.innerHTML = `
    <div class="chip" aria-hidden="true">ZONA: ${item.zona.toUpperCase()}</div>
    <ul>${item.tips.map(t => `<li>${t}</li>`).join('')}</ul>
  `;
}

function updateProgress() {
  const total = State.routine.length || 0;
  const current = clamp(State.idx + 1, 0, Math.max(1, total));
  stepCount.textContent = `${Math.min(current, total)} / ${total}`;
  const pct = total ? (current / total) * 100 : 0;
  progressEl.style.width = `${pct}%`;
}

function updateStepperButtons() {
  const total = State.routine.length;
  prevBtn.disabled = State.idx <= 0;
  nextBtn.disabled = State.idx >= total - 1;
}

/* -----------------------
   Timer con anillo SVG
----------------------- */
const RING_LEN = 339.292; // 2π * 54 (r)
function updateRoutineDuration() {
  const total = State.routine.length * State.secondsPerEx;
  $('#routine-duration').textContent = `${State.routine.length} ejercicios · ${fmt(total)} de movimiento`;
}

function setSeconds(s) {
  State.secondsPerEx = clamp(Math.floor(s || 30), 5, 999);
  secEl.value = State.secondsPerEx;
  setRemaining(State.secondsPerEx);
  localStorage.setItem('musicala-seconds', State.secondsPerEx);
  updateRoutineDuration();
}

function setRemaining(s) {
  State.remaining = clamp(Math.floor(s), 0, 3600);
  timeEl.textContent = fmt(State.remaining);
  const ratio = State.secondsPerEx ? State.remaining / State.secondsPerEx : 1;
  updateRing(ratio);
}

function updateRing(ratio) {
  const offset = RING_LEN * (1 - clamp(ratio, 0, 1));
  ringFg.style.strokeDashoffset = String(offset);
}

function toggleTimer() {
  if (State.running) {
    pauseTimer();
    return;
  }
  startTimer();
}

function startTimer() {
  if (State.running) return;
  if (State.remaining === 0) setRemaining(State.secondsPerEx);
  State.running = true;
  startBtn.textContent = '⏸️ Pausa';
  startBtn.setAttribute('aria-pressed', 'true');

  // Asegurar WAContext solo cuando se usa
  if (!State.waContext && window.AudioContext) {
    try { State.waContext = new AudioContext(); } catch {}
  }

  const tick = () => {
    setRemaining(State.remaining - 1);
    if (State.remaining <= 0) {
      beep();
      stopInterval();

      // marcar como detenido antes de saltar
      State.running = false;

      if (State.idx < State.routine.length - 1) {
        // saltar al siguiente; jumpIndex reinicia y arranca si AUTO_START_ON_CHANGE
        jumpIndex(State.idx + 1);
      } else {
        // Fin de rutina
        startBtn.textContent = '▶️ Iniciar';
        startBtn.setAttribute('aria-pressed', 'false');
      }
      return;
    }
  };
  State.timerId = setInterval(tick, 1000);
}

function pauseTimer() {
  if (!State.running) return;
  stopInterval();
  State.running = false;
  startBtn.textContent = '▶️ Reanudar';
  startBtn.setAttribute('aria-pressed', 'false');
}

function resetTimer() {
  stopInterval();
  State.running = false;
  startBtn.textContent = '▶️ Iniciar';
  startBtn.setAttribute('aria-pressed', 'false');
  setRemaining(State.secondsPerEx);
}

function stopInterval() {
  if (State.timerId) {
    clearInterval(State.timerId);
    State.timerId = null;
  }
}

/* -----------------------
   Navegación de ejercicios
----------------------- */
function jumpIndex(newIdx) {
  const total = State.routine.length;
  if (total === 0) return;

  const clamped = clamp(newIdx, 0, total - 1);
  if (clamped === State.idx) return;

  State.idx = clamped;

  // (opcional) usar duración sugerida por ejercicio:
  // setSeconds(State.routine[State.idx].dur);

  renderClassView(State.routine[State.idx]);
  updateProgress();
  updateStepperButtons();

  // Reset del tiempo del ejercicio actual
  setRemaining(State.secondsPerEx);

  if (AUTO_START_ON_CHANGE) {
    // Reinicio limpio del intervalo y arranca
    stopInterval();
    State.running = false;
    startTimer();
  }
}

/* -----------------------
   Sonido (beep) Web Audio
----------------------- */
function beep() {
  if (!State.sound || !State.waContext) return;
  const ctx = State.waContext;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 880; // A5
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.26);
  } catch {}
}

/* -----------------------
   Galería de imágenes
----------------------- */
function renderGallery() {
  const GALLERY = [
    { src: IMG.dedos,             alt: 'Palmas juntas y dedos estirados' },
    { src: IMG.estiramientoDedos, alt: 'Estiramiento de dedos' },
    { src: IMG.hombrosArriba,     alt: 'Hombros hacia arriba' },
    { src: IMG.palmaAbajo,        alt: 'Antebrazo palma abajo' },
    { src: IMG.palmaArriba,       alt: 'Antebrazo palma arriba' },
    { src: IMG.punosArriba,       alt: 'Puños hacia arriba' },
    { src: IMG.pies,              alt: 'Pies: puntas, talones y lados' },
    { src: IMG.talonGluteo,       alt: 'Cuádriceps: talón a glúteo' },
    { src: IMG.tronco,            alt: 'Tronco: giros a cada lado' },
    { src: IMG.sacudiendo,        alt: 'Sacudir manos para soltar tensión' }
  ];

  const gal = $('#gallery');
  gal.innerHTML = GALLERY.map(g => `
    <figure class="ph" role="listitem">
      <a href="${g.src}" target="_blank" rel="noopener" aria-label="Ampliar: ${g.alt} (abre otra pestaña)">
        <img src="${g.src}" alt="" loading="lazy" decoding="async">
      </a>
      <figcaption>${g.alt}</figcaption>
    </figure>
  `).join('');
}

/* -----------------------
   Reto del día
----------------------- */
function setupReto() {
  const RETOS = [
    'Muñecas: 20 círculos por lado + 20 flex-ext (suave).',
    'Hombros: 30" de círculos amplios atrás.',
    'Isquios: 30" por pierna sin rebote.',
    'Cuello: 20" por lado, sin empujar con la mano.',
    'Respiración 4–6 durante 1 minuto.',
    'Tobillos: 20 círculos por lado, sostén pared.',
    'Pectoral: 30" por lado en marco de puerta.'
  ];
  $('#reto').addEventListener('click', () => {
    const pick = RETOS[Math.floor(Math.random() * RETOS.length)];
    $('#reto-text').textContent = pick;
  });
}

/* -----------------------
   Atajos de teclado
----------------------- */
function setupShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target.closest('input, textarea, select, button, a, audio, summary, [contenteditable]')) return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleTimer();
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      jumpIndex(State.idx + 1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      jumpIndex(State.idx - 1);
    }
    if (e.key === '1') setRoutine('5');
    if (e.key === '2') setRoutine('10');
    if (e.key === '3') setRoutine('15');
  });
}

/* -----------------------
   Respiración (Web Animations)
----------------------- */
let breathing = {
  running: false,
  anim: null,
  timeoutId: null,
  stepIdx: 0,
  pattern: '4-6',
  steps: []
};

function setupBreathing() {
  updatePattern('4-6');

  patternSel.addEventListener('change', () => {
    updatePattern(patternSel.value);
  });

  breathToggle.addEventListener('click', () => {
    breathing.running ? stopBreathing() : startBreathing();
  });

}

function updatePattern(value) {
  breathing.pattern = value;
  if (value === '4-6') {
    breathing.steps = [
      { label: 'Inhala…', scaleTo: 1.06, ms: 4000, ease: 'ease-in' },
      { label: 'Exhala…', scaleTo: 0.88, ms: 6000, ease: 'ease-out' }
    ];
    patternHint.textContent = 'Pauta: 4s inhalar · 6s exhalar';
  } else if (value === '4-7-8') {
    breathing.steps = [
      { label: 'Inhala…', scaleTo: 1.06, ms: 4000, ease: 'ease-in' },
      { label: 'Sostén…', scaleTo: 1.06, ms: 7000, ease: 'linear' },
      { label: 'Exhala…', scaleTo: 0.88, ms: 8000, ease: 'ease-out' }
    ];
    patternHint.textContent = 'Pauta: 4s inhalar · 7s sostener · 8s exhalar';
  } else { // box 4-4-4-4
    breathing.steps = [
      { label: 'Inhala…', scaleTo: 1.06, ms: 4000, ease: 'ease-in' },
      { label: 'Sostén…', scaleTo: 1.06, ms: 4000, ease: 'linear' },
      { label: 'Exhala…', scaleTo: 0.88, ms: 4000, ease: 'ease-out' },
      { label: 'Sostén…', scaleTo: 0.88, ms: 4000, ease: 'linear' }
    ];
    patternHint.textContent = 'Pauta: 4s inhalar · 4s sostener · 4s exhalar · 4s sostener';
  }

  // Si está corriendo, reiniciar con el nuevo patrón
  if (breathing.running) {
    stopBreathing();
    startBreathing();
  }
}

function startBreathing() {
  breathing.running = true;
  breathToggle.textContent = 'Detener';
  breathToggle.setAttribute('aria-pressed', 'true');
  breathing.stepIdx = 0;
  loopBreathing();
}

function stopBreathing() {
  breathing.running = false;
  breathToggle.textContent = 'Empezar';
  breathToggle.setAttribute('aria-pressed', 'false');
  phrase.textContent = 'Inhala…';
  clearTimeout(breathing.timeoutId);
  if (breathing.anim) breathing.anim.cancel();
  orb.style.transform = 'scale(0.9)';
}

function loopBreathing() {
  if (!breathing.running) return;
  const step = breathing.steps[breathing.stepIdx];
  phrase.textContent = step.label;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentTransform = getComputedStyle(orb).transform;
  breathing.anim?.cancel();

  if (!reduceMotion) {
    breathing.anim = orb.animate(
      [{ transform: currentTransform }, { transform: `scale(${step.scaleTo})` }],
      { duration: step.ms, easing: step.ease, fill: 'forwards' }
    );
  }

  breathing.timeoutId = setTimeout(() => {
    breathing.stepIdx = (breathing.stepIdx + 1) % breathing.steps.length;
    loopBreathing();
  }, step.ms);
}

/* =========================================================
   Fin del script
========================================================= */
