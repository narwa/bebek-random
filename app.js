import { parseNames, shuffle, finishTime, progressAt, pondY, voiceFor } from './core.js';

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
let audioBuffers;
let audioLoading;
let masterGain;
const playingSounds = new Set();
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
  const runner = document.createElement('div');
  runner.className = 'runner';
  runner.style.setProperty('--duck', colors[(index + Math.floor(index / 8)) % colors.length]);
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
  track.append(runner);
  return { runner, duck, name, index, voice: voiceFor(index), phase: Math.random() * Math.PI * 2, previous: 0 };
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
    if (!masterGain) {
      masterGain = audio.createGain();
      masterGain.connect(audio.destination);
    }
    masterGain.gain.value = soundInput.checked ? Number(volumeInput.value) / 100 : 0;
    if (audio.state !== 'running') await audio.resume();
    if (!audioBuffers) {
      audioLoading ||= Promise.all(['./assets/duck-mari.wav', './assets/duck-mikes.wav'].map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Berkas suara tidak dapat dimuat.');
        return audio.decodeAudioData(await response.arrayBuffer());
      }));
      audioBuffers = await audioLoading;
    }
  } catch {
    audioLoading = null;
    showValidation('Suara bebek tidak dapat dimuat atau diputar. Balapan tetap berjalan.');
  }
}

function quack(voice, speed) {
  if (!audioBuffers || !audio || audio.state !== 'running' || !soundInput.checked || !Number(volumeInput.value) || playingSounds.size >= 2) return;
  const source = audio.createBufferSource();
  source.buffer = audioBuffers[voice.sample];
  source.playbackRate.value = voice.rate * Math.max(0.96, Math.min(1.04, 1 + (speed - 1) * 0.02));
  source.connect(masterGain);
  playingSounds.add(source);
  source.onended = () => { playingSounds.delete(source); source.disconnect(); };
  source.start();
}

function announceWinner() {
  if (!race || race.winnerAnnounced) return;
  race.winnerAnnounced = true;
  const winner = race.runners.find((runner) => runner.name === ranking[0]);
  winner.runner.classList.add('champion');
  $('winner-name').textContent = winner.name;
  $('winner').hidden = false;
}

function updatePositions(elapsed) {
  const width = Math.max(0, track.clientWidth - 75);
  const height = Math.max(0, track.clientHeight - 70);
  for (const item of race.runners) {
    const progress = progressAt(elapsed, item.finish, item.phase);
    const y = pondY(item.index, race.runners.length, elapsed, item.phase) * height;
    item.runner.style.transform = `translate(${progress * width}px, ${y}px)`;
    item.runner.style.zIndex = String(Math.round(y) + 1);
    item.runner.classList.toggle('finished', progress === 1);
    const delta = Math.max(0, progress - item.previous);
    item.duck.style.setProperty('--waddle', `${Math.max(0.15, Math.min(0.5, 0.5 - delta * 8))}s`);
    item.previous = progress;
  }
}

function finishRace() {
  if (!race) return;
  cancelAnimationFrame(race.frame);
  updatePositions(race.duration);
  announceWinner();
  for (const source of playingSounds) source.stop();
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
  if (elapsed >= race.winnerFinish) announceWinner();
  if (elapsed >= race.duration) {
    finishRace();
    return;
  }
  const active = race.runners.filter((item) => elapsed < item.finish);
  if (active.length && now >= race.nextSound) {
    const runner = active[race.soundIndex++ % active.length];
    const speed = Math.max(0.3, (progressAt(Math.min(elapsed + 0.1, runner.finish), runner.finish, runner.phase) - runner.previous) * 10 * race.duration);
    quack(runner.voice, speed);
    race.nextSound = now + Math.max(200, Math.min(900, (race.runners.length > 10 ? 350 : 750) / speed));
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
  track.querySelectorAll('.runner').forEach((runner) => runner.remove());
  $('empty').hidden = true;
  track.hidden = false;
  results.hidden = true;
  $('winner').hidden = true;
  $('winner-name').textContent = '';
  track.classList.toggle('no-motion', motionInput.checked || prefersReducedMotion.matches);
  $('winner').classList.toggle('no-motion', motionInput.checked || prefersReducedMotion.matches);
  $('copy-status').textContent = '';
  const duration = Number(durationInput.value);
  const runners = parsed.names.map((name, index) => {
    const runner = makeRunner(name, index);
    runner.finish = finishTime(ranking.indexOf(name), ranking.length, duration);
    return runner;
  });
  race = { runners, duration, winnerFinish: finishTime(0, ranking.length, duration), winnerAnnounced: false, started: performance.now(), nextSound: 0, soundIndex: 0, frame: 0 };
  setRunning(true);
  $('race-subtitle').textContent = `${runners.length} bebek menuju garis finis`;
  updatePositions(0);
  if (motionInput.checked || prefersReducedMotion.matches) {
    finishRace();
  } else {
    void prepareAudio();
    race.frame = requestAnimationFrame(tick);
  }
}

for (const input of [namesInput, durationInput, soundInput, volumeInput, motionInput]) input.addEventListener('input', saveSettings);
for (const input of [soundInput, volumeInput]) input.addEventListener('input', () => {
  if (masterGain) masterGain.gain.value = soundInput.checked ? Number(volumeInput.value) / 100 : 0;
  if (race && soundInput.checked && Number(volumeInput.value)) void prepareAudio();
});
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
prefersReducedMotion.addEventListener('change', (event) => {
  if (event.matches && race) {
    track.classList.add('no-motion');
    $('winner').classList.add('no-motion');
    finishRace();
  }
});
readSettings();
updateCount();
