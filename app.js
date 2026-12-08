import { parseNames, shuffle, finishTime, progressAt } from './core.js';

const $ = (id) => document.getElementById(id);
const namesInput = $('names');
const durationInput = $('duration');
const soundInput = $('sound');
const volumeInput = $('volume');
const motionInput = $('reduce-motion');
const validation = $('validation');
const track = $('track');
const results = $('results');
const storageKey = 'bebek-random-settings-v1';
const colors = ['#ffd66f', '#ffbc91', '#f4df87', '#d2eaa7', '#f6c6d2', '#b6e3dc', '#d7c8f2', '#ffdbac'];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let audio;
let race = null;
let ranking = [];
let storageWarning = '';

function showValidation(text = '') {
  validation.textContent = [text, storageWarning].filter(Boolean).join(' ');
}

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (typeof saved.names === 'string') namesInput.value = saved.names;
    if (['10', '20', '30', '60'].includes(saved.duration)) durationInput.value = saved.duration;
    if (typeof saved.sound === 'boolean') soundInput.checked = saved.sound;
    if (Number.isFinite(saved.volume) && saved.volume >= 0 && saved.volume <= 100) volumeInput.value = saved.volume;
    if (typeof saved.reduceMotion === 'boolean') motionInput.checked = saved.reduceMotion;
  } catch {
    storageWarning = 'Pengaturan tersimpan tidak dapat dibaca di browser ini.';
  }
}

function saveSettings() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      names: namesInput.value, duration: durationInput.value, sound: soundInput.checked,
      volume: Number(volumeInput.value), reduceMotion: motionInput.checked
    }));
    storageWarning = '';
  } catch {
    storageWarning = 'Pengaturan tidak dapat disimpan di browser ini.';
  }
  updateCount();
}

function updateCount() {
  const parsed = parseNames(namesInput.value);
  $('count').textContent = `${parsed.names.length} / 50 peserta`;
  showValidation(namesInput.value.trim() ? parsed.error : '');
}

function makeRunner(name, index) {
  const lane = document.createElement('div');
  lane.className = 'lane';
  const runner = document.createElement('div');
  runner.className = 'runner';
  runner.style.setProperty('--duck', colors[index % colors.length]);
  const duck = document.createElement('span');
  duck.className = 'duck';
  duck.setAttribute('aria-hidden', 'true');
  for (const part of ['foot', 'wing', 'eye', 'beak']) {
    const element = document.createElement('span');
    element.className = part;
    duck.append(element);
  }
  const label = document.createElement('span');
  label.className = 'runner-name';
  label.textContent = name;
  label.title = name;
  runner.append(duck, label);
  lane.append(runner);
  track.append(lane);
  return { lane, runner, duck, name, index, previous: 0 };
}

function setRunning(running) {
  for (const control of [namesInput, durationInput, motionInput, $('clear'), $('start')]) control.disabled = running;
  $('skip').hidden = !running;
  $('race-badge').textContent = running ? 'SEDANG BALAPAN' : 'SELESAI';
}

async function prepareAudio() {
  if (!soundInput.checked || Number(volumeInput.value) === 0) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    showValidation('Audio tidak didukung browser ini. Balapan tetap berjalan tanpa suara.');
    return;
  }
  try {
    audio ||= new AudioContext();
    if (audio.state !== 'running') await audio.resume();
  } catch {
    showValidation('Audio tidak dapat diputar. Periksa izin suara browser.');
  }
}

function quack(index, speed) {
  if (!audio || audio.state !== 'running' || !soundInput.checked || !Number(volumeInput.value)) return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  oscillator.type = 'sawtooth';
  const pitch = 210 + (index % 8) * 25 + Math.min(speed, 2) * 35;
  oscillator.frequency.setValueAtTime(pitch, now);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.72, now + 0.12);
  filter.type = 'bandpass';
  filter.frequency.value = 950 + (index % 5) * 100;
  filter.Q.value = 1.5;
  const level = Number(volumeInput.value) / 100 * 0.035;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  oscillator.connect(filter).connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.15);
  oscillator.onended = () => { oscillator.disconnect(); filter.disconnect(); gain.disconnect(); };
}

function step() {
  if (!audio || audio.state !== 'running' || !soundInput.checked || !Number(volumeInput.value)) return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(190, now);
  oscillator.frequency.exponentialRampToValueAtTime(65, now + 0.06);
  gain.gain.setValueAtTime(Number(volumeInput.value) / 100 * 0.035, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.08);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}

function updatePositions(elapsed) {
  const width = Math.max(0, track.querySelector('.lane').clientWidth - 74);
  for (const item of race.runners) {
    const progress = progressAt(elapsed, item.finish, item.index);
    item.runner.style.transform = `translateX(${progress * width}px)`;
    item.lane.classList.toggle('finished', progress === 1);
    const delta = Math.max(0, progress - item.previous);
    item.duck.style.setProperty('--waddle', `${Math.max(0.15, Math.min(0.5, 0.5 - delta * 8))}s`);
    item.previous = progress;
  }
}

function finishRace() {
  if (!race) return;
  cancelAnimationFrame(race.frame);
  updatePositions(race.duration);
  race = null;
  setRunning(false);
  $('race-subtitle').textContent = 'Semua bebek sudah sampai!';
  const list = $('ranking');
  list.replaceChildren();
  ranking.forEach((name, index) => {
    const item = document.createElement('li');
    const number = document.createElement('span');
    number.className = 'rank-number';
    number.textContent = index === 0 ? '🏆' : `${index + 1}.`;
    const text = document.createElement('span');
    text.textContent = name;
    item.append(number, text);
    list.append(item);
  });
  results.hidden = false;
}

function tick(now) {
  if (!race) return;
  const elapsed = Math.min((now - race.started) / 1000, race.duration);
  updatePositions(elapsed);
  if (elapsed >= race.duration) {
    finishRace();
    return;
  }
  const active = race.runners.filter((item) => elapsed < item.finish);
  if (active.length && now >= race.nextSound) {
    const runner = active[race.soundIndex++ % active.length];
    const speed = Math.max(0.3, (progressAt(Math.min(elapsed + 0.1, runner.finish), runner.finish, runner.index) - runner.previous) * 10 * race.duration);
    step();
    if (now >= race.nextQuack) {
      quack(runner.index, speed);
      race.nextQuack = now + 1800;
    }
    race.nextSound = now + Math.max(160, Math.min(800, 450 / speed));
  }
  race.frame = requestAnimationFrame(tick);
}

function startRace() {
  const parsed = parseNames(namesInput.value);
  if (parsed.error) { showValidation(parsed.error); namesInput.focus(); return; }
  try {
    ranking = shuffle(parsed.names);
  } catch (error) {
    showValidation(error.message);
    return;
  }
  saveSettings();
  track.replaceChildren();
  $('empty').hidden = true;
  track.hidden = false;
  results.hidden = true;
  $('copy-status').textContent = '';
  const duration = Number(durationInput.value);
  const runners = parsed.names.map((name, index) => {
    const runner = makeRunner(name, index);
    runner.finish = finishTime(ranking.indexOf(name), ranking.length, duration);
    return runner;
  });
  race = { runners, duration, started: performance.now(), nextSound: 0, nextQuack: 0, soundIndex: 0, frame: 0 };
  setRunning(true);
  $('race-subtitle').textContent = `${runners.length} bebek menuju garis finis`;
  if (motionInput.checked || prefersReducedMotion.matches) {
    finishRace();
  } else {
    void prepareAudio();
    race.frame = requestAnimationFrame(tick);
  }
}

for (const input of [namesInput, durationInput, soundInput, volumeInput, motionInput]) input.addEventListener('input', saveSettings);
for (const input of [soundInput, volumeInput]) input.addEventListener('input', () => { if (race) void prepareAudio(); });
$('clear').addEventListener('click', () => { namesInput.value = ''; saveSettings(); namesInput.focus(); });
$('start').addEventListener('click', startRace);
$('skip').addEventListener('click', finishRace);
$('copy').addEventListener('click', async () => {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard tidak tersedia.');
    await navigator.clipboard.writeText(ranking.map((name, index) => `${index + 1}. ${name}`).join('\n'));
    $('copy-status').textContent = 'Hasil berhasil disalin.';
  } catch {
    $('copy-status').textContent = 'Gagal menyalin. Pilih dan salin hasil secara manual.';
  }
});
prefersReducedMotion.addEventListener('change', (event) => { if (event.matches && race) finishRace(); });
readSettings();
updateCount();
