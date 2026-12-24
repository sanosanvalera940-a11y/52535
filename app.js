const DAYS = ['', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const STORAGE_KEY = 'school-schedule-v2';

let lessons = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let currentWeek = 0;
let editingId = null;

/* ---------- УТИЛИТЫ ---------- */
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => (s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function mondayOf(offset) {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + offset * 7);
  d.setHours(0, 0, 0, 0);
  return d;
}
const fmtDate = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

function todayDayIndex() {
  const i = new Date().getDay();
  return i === 0 ? 7 : i;
}

const toMin = t => {
  const [h, m] = (t || '00:00').split(':').map(Number);
  return h * 60 + m;
};

/* ---------- СОСТОЯНИЕ "СЕЙЧАС" ---------- */
function getNowState() {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const day = todayDayIndex();

  if (day > 6) {
    return { current: null, next: null, secondsLeft: 0, today: [], isBreak: false };
  }

  const today = lessons.filter(l => l.day === day).sort((a, b) => a.num - b.num);
  let current = null, next = null;

  for (const l of today) {
    const s = toMin(l.startTime), e = toMin(l.endTime);
    if (nowMin >= s && nowMin < e) current = l;
    if (s > nowMin && !next) next = l;
  }

  let secondsLeft = 0;
  if (current) {
    secondsLeft = (toMin(current.endTime) - nowMin) * 60 - now.getSeconds();
  } else if (next) {
    secondsLeft = (toMin(next.startTime) - nowMin) * 60 - now.getSeconds();
  }

  return { current, next, secondsLeft: Math.max(0, secondsLeft), today };
}

/* ---------- РЕНДЕР ВИДЖЕТА ---------- */
function renderWidget() {
  const { current, next, secondsLeft, today } = getNowState();

  const wRoom = document.getElementById('wRoom');
  const wLessonNum = document.getElementById('wLessonNum');
  const wSubject = document.getElementById('wSubject');
  const wNext = document.getElementById('wNext');
  const wTimer = document.getElementById('wTimer');
  const wRing = document.getElementById('wRing');
  const wList = document.getElementById('wList');

  const focus = current || next || today[0] || null;

  if (focus) {
    wRoom.textContent = 'каб. ' + (focus.room || '—');
    wLessonNum.textContent = 'УРОК ' + focus.num;
    wSubject.textContent = focus.subject || '—';
  } else {
    wRoom.textContent = 'каб. —';
    wLessonNum.textContent = 'УРОК —';
    wSubject.textContent = 'Нет урока';
  }

  const nextLesson = current ? next : next;
  if (nextLesson) {
    wNext.textContent = `${nextLesson.subject} (${nextLesson.room || '—'})`;
  } else if (current) {
    wNext.textContent = 'Домой 🎉';
  } else {
    wNext.textContent = '—';
  }

  // Таймер
  const totalForRing = current ? 45 * 60 : 45 * 60;
  const pct = Math.min(100, (secondsLeft / totalForRing) * 100);
  wRing.style.setProperty('--p', pct.toFixed(1) + '%');

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  wTimer.textContent = secondsLeft > 3600
    ? Math.floor(secondsLeft / 60)
    : (mins > 0 ? mins : secs);
  wTimer.style.fontSize = secondsLeft > 3600 ? '13px' : '14px';

  // Список уроков справа
  wList.innerHTML = '';
  today.forEach((l, i) => {
    const li = document.createElement('li');
    const isActive = current && l.id === current.id;
    if (isActive) li.classList.add('active');
    li.textContent = `${i + 1}. ${l.subject} (${l.room || '—'})`;
    wList.appendChild(li);
  });

  if (!today.length) {
    const li = document.createElement('li');
    li.textContent = 'Сегодня уроков нет';
    li.style.color = 'var(--muted)';
    wList.appendChild(li);
  }
}

/* ---------- РЕНДЕР РАСПИСАНИЯ ---------- */
function render() {
  renderWidget();

  const monday = mondayOf(currentWeek);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  document.getElementById('weekLabel').textContent =
    `${fmtDate(monday)} – ${fmtDate(sunday)}`;

  const byDay = {};
  lessons.forEach(l => (byDay[l.day] ||= []).push(l));

  const scheduleEl = document.getElementById('schedule');
  scheduleEl.innerHTML = '';
  let hasAny = false;

  const nowState = getNowState();
  const todayIdx = todayDayIndex();
  const isThisWeek = currentWeek === 0;

  for (let d = 1; d <= 6; d++) {
    const dayDate = new Date(monday);
    dayDate.setDate(monday.getDate() + (d - 1));

    const dayLessons = (byDay[d] || []).sort((a, b) => a.num - b.num);
    if (!dayLessons.length) continue;
    hasAny = true;

    const card = document.createElement('div');
    card.className = 'day-card';
    card.innerHTML = `
      <div class="day-title">
        <span>${DAYS[d]}</span>
        <span class="date">${fmtDate(dayDate)}</span>
      </div>`;

    dayLessons.forEach(l => {
      const isCurrent = isThisWeek && d === todayIdx && nowState.current && l.id === nowState.current.id;
      const el = document.createElement('div');
      el.className = 'lesson' + (isCurrent ? ' current' : '');
      el.innerHTML = `
        <span class="num">${l.num}</span>
        <div class="info">
          <div class="subject">${esc(l.subject)}</div>
          <div class="meta">
            ${l.startTime || ''}–${l.endTime || ''}
            ${l.room ? ' · каб. ' + esc(l.room) : ''}
            ${l.teacher ? ' · ' + esc(l.teacher) : ''}
          </div>
        </div>
        <button class="del" title="Удалить">✕</button>`;

      el.querySelector('.del').onclick = e => {
        e.stopPropagation();
        if (confirm('Удалить урок?')) {
          lessons = lessons.filter(x => x.id !== l.id);
          save(); render();
        }
      };
      el.onclick = () => openModal(l);
      card.appendChild(el);
    });

    scheduleEl.appendChild(card);
  }

  document.getElementById('emptyState').hidden = hasAny;
}

/* ---------- МОДАЛКА ---------- */
const modal = document.getElementById('modal');
const form = document.getElementById('lessonForm');

function openModal(lesson = null) {
  editingId = lesson?.id || null;
  document.getElementById('modalTitle').textContent = lesson ? 'Редактировать' : 'Новый урок';
  document.getElementById('daySelect').value = lesson?.day || 1;
  document.getElementById('lessonNum').value = lesson?.num || 1;
  document.getElementById('subject').value = lesson?.subject || '';
  document.getElementById('room').value = lesson?.room || '';
  document.getElementById('teacher').value = lesson?.teacher || '';
  document.getElementById('startTime').value = lesson?.startTime || '08:30';
  document.getElementById('endTime').value = lesson?.endTime || '09:15';
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  editingId = null;
}

form.onsubmit = e => {
  e.preventDefault();
  const data = {
    day: +document.getElementById('daySelect').value,
    num: +document.getElementById('lessonNum').value,
    subject: document.getElementById('subject').value.trim(),
    room: document.getElementById('room').value.trim(),
    teacher: document.getElementById('teacher').value.trim(),
    startTime: document.getElementById('startTime').value,
    endTime: document.getElementById('endTime').value,
  };

  if (editingId) {
    const idx = lessons.findIndex(l => l.id === editingId);
    lessons[idx] = { ...lessons[idx], ...data };
  } else {
    lessons.push({ id: uid(), ...data });
  }
  save(); closeModal(); render();
};

document.getElementById('cancelBtn').onclick = closeModal;
modal.onclick = e => { if (e.target === modal) closeModal(); };
document.getElementById('addLesson').onclick = () => openModal();

/* ---------- НАВИГАЦИЯ ---------- */
document.getElementById('prevWeek').onclick = () => { currentWeek--; render(); };
document.getElementById('nextWeek').onclick = () => { currentWeek++; render(); };
document.getElementById('weekLabel').onclick = () => { currentWeek = 0; render(); };

/* ---------- PWA ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(console.error);
  });
}

/* ---------- ЖИВОЙ ТАЙМЕР ---------- */
setInterval(renderWidget, 1000);

/* ---------- СТАРТ ---------- */
render();
