/* ============================================
   FUENTES DE VOLTAJE – LÓGICA DEL JUEGO
   ============================================ */

let placements = {};
let attempts   = 0;
let dragValue  = null;

/* ─── INICIALIZACIÓN ─── */
document.addEventListener('DOMContentLoaded', () => {
  updateScoreboard(0, 0);
  initDragDrop();
  animateCards();
});

/* ─── ANIMACIÓN DE ENTRADA ─── */
function animateCards() {
  document.querySelectorAll('.source-card').forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = `opacity 0.4s ease ${i * 0.09}s, transform 0.4s ease ${i * 0.09}s`;
    requestAnimationFrame(() => {
      setTimeout(() => {
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, 60);
    });
  });
}

/* ─── DRAG & DROP ─── */
function initDragDrop() {
  /* ----- CHIPS (arrastrables) ----- */
  document.querySelectorAll('.label-chip').forEach(chip => {

    /* Escritorio */
    chip.addEventListener('dragstart', e => {
      if (chip.classList.contains('used')) { e.preventDefault(); return; }
      dragValue = chip.dataset.value;
      e.dataTransfer.setData('text/plain', dragValue);
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => chip.classList.add('dragging'), 0);
    });

    chip.addEventListener('dragend', () => {
      chip.classList.remove('dragging');
    });

    /* Táctil */
    chip.addEventListener('touchstart', e => {
      if (chip.classList.contains('used')) return;
      touchStartHandler(e, chip);
    }, { passive: true });

    chip.addEventListener('touchmove', e => {
      touchMoveHandler(e);
    }, { passive: false });

    chip.addEventListener('touchend', e => {
      touchEndHandler(e);
    });
  });

  /* ----- TARJETAS (zonas de drop) ----- */
  document.querySelectorAll('.source-card').forEach(card => {

    card.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      card.classList.add('over');
    });

    card.addEventListener('dragleave', e => {
      /* Solo quitar 'over' si el puntero sale realmente de la tarjeta */
      if (!card.contains(e.relatedTarget)) {
        card.classList.remove('over');
      }
    });

    card.addEventListener('drop', e => {
      e.preventDefault();
      card.classList.remove('over');
      const value = e.dataTransfer.getData('text/plain') || dragValue;
      if (value) placeChip(card, value);
      dragValue = null;
    });
  });
}

/* ─── TOUCH ─── */
let touchChip  = null;
let touchClone = null;

function touchStartHandler(e, chip) {
  touchChip  = chip;
  dragValue  = chip.dataset.value;

  touchClone = chip.cloneNode(true);
  Object.assign(touchClone.style, {
    position: 'fixed', zIndex: '9999', pointerEvents: 'none',
    opacity: '0.88', transform: 'scale(1.1) rotate(2deg)',
    transition: 'none', margin: '0'
  });
  moveClone(e.touches[0]);
  document.body.appendChild(touchClone);
}

function touchMoveHandler(e) {
  e.preventDefault();
  if (!touchClone) return;
  const t = e.touches[0];
  moveClone(t);

  document.querySelectorAll('.source-card').forEach(c => c.classList.remove('over'));
  const el   = document.elementFromPoint(t.clientX, t.clientY);
  const card = el && el.closest('.source-card');
  if (card) card.classList.add('over');
}

function touchEndHandler(e) {
  if (touchClone) { touchClone.remove(); touchClone = null; }

  const t    = e.changedTouches[0];
  const el   = document.elementFromPoint(t.clientX, t.clientY);
  const card = el && el.closest('.source-card');

  document.querySelectorAll('.source-card').forEach(c => c.classList.remove('over'));

  if (card && touchChip) {
    placeChip(card, touchChip.dataset.value);
  }
  touchChip = null;
  dragValue = null;
}

function moveClone(touch) {
  if (!touchClone) return;
  touchClone.style.left = (touch.clientX - 32) + 'px';
  touchClone.style.top  = (touch.clientY - 22) + 'px';
}

/* ─── COLOCAR ETIQUETA ─── */
function placeChip(card, value) {
  const answer = card.dataset.answer;
  const dz     = card.querySelector('.drop-zone');

  /* Devolver etiqueta anterior si había una */
  const prev = placements[answer];
  if (prev) {
    const prevChip = document.querySelector(`.label-chip[data-value="${prev}"]`);
    if (prevChip) prevChip.classList.remove('used');
  }

  /* Marcar chip como usado */
  const chip = document.querySelector(`.label-chip[data-value="${value}"]`);
  if (chip) chip.classList.add('used');

  placements[answer] = value;

  dz.textContent = value;
  dz.classList.add('has-label');

  card.classList.remove('correct', 'incorrect');
  card.querySelector('.result-icon').textContent = '';

  hideFeedback();
}

/* ─── COMPROBAR ─── */
function check() {
  const cards = document.querySelectorAll('.source-card');
  let correct = 0, placed = 0;

  cards.forEach(card => {
    const answer = card.dataset.answer;
    const val    = placements[answer];
    const icon   = card.querySelector('.result-icon');

    card.classList.remove('correct', 'incorrect');
    icon.textContent = '';

    if (!val) return;
    placed++;

    if (val === answer) {
      card.classList.add('correct');
      icon.textContent = '✅';
      correct++;
    } else {
      card.classList.add('incorrect');
      icon.textContent = '❌';
    }

    card.classList.add('pop');
    card.addEventListener('animationend', () => card.classList.remove('pop'), { once: true });
  });

  attempts++;
  updateScoreboard(correct, 4 - correct);
  showFeedback(correct, placed);
}

/* ─── FEEDBACK ─── */
function showFeedback(correct, placed) {
  const fb = document.getElementById('feedback');
  fb.style.display = 'block';

  if (placed === 0) {
    fb.className = 'feedback error';
    fb.innerHTML = `<p class="feedback-score">⚠️ Sin respuestas colocadas</p>
      Arrastra al menos una etiqueta antes de comprobar.`;
    return;
  }

  if (correct === 4) {
    fb.className = 'feedback success';
    fb.innerHTML = `<p class="feedback-score">🎉 ¡Excelente! ${correct} / 4 correctas</p>
      Has identificado correctamente el voltaje de cada fuente. Recuerda que el voltaje es la
      energía que impulsa el movimiento de los electrones en un circuito.`;
  } else {
    fb.className = 'feedback error';
    fb.innerHTML = `<p class="feedback-score">⚡ ${correct} / 4 correctas</p>
      Revisa las fuentes marcadas en rojo y observa las características de cada una
      antes de volver a intentarlo. ¡Tú puedes!`;
  }

  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideFeedback() {
  document.getElementById('feedback').style.display = 'none';
}

/* ─── MARCADOR ─── */
function updateScoreboard(correct, wrong) {
  document.getElementById('score-correct').textContent  = correct;
  document.getElementById('score-wrong').textContent    = wrong;
  document.getElementById('score-attempts').textContent = attempts;
}

/* ─── REINICIAR ─── */
function resetGame() {
  placements = {};

  document.querySelectorAll('.source-card').forEach(card => {
    card.classList.remove('correct', 'incorrect', 'over');
    const dz = card.querySelector('.drop-zone');
    dz.textContent = 'Soltar aquí';
    dz.classList.remove('has-label');
    card.querySelector('.result-icon').textContent = '';
  });

  document.querySelectorAll('.label-chip').forEach(c => c.classList.remove('used', 'dragging'));

  hideFeedback();
}
