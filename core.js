export function parseNames(input) {
  const names = input.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
  if (names.length < 2) return { names, error: 'Masukkan setidaknya 2 nama peserta.' };
  if (names.length > 50) return { names, error: 'Maksimal 50 peserta dalam satu balapan.' };
  const seen = new Set();
  for (const name of names) {
    const key = name.normalize('NFC').toLocaleLowerCase('id');
    if (seen.has(key)) return { names, error: `Nama "${name}" muncul lebih dari sekali.` };
    seen.add(key);
  }
  return { names, error: '' };
}

// Rejection sampling avoids modulo bias, including for non-power-of-two bounds.
export function randomBelow(bound, cryptoSource = globalThis.crypto) {
  if (!Number.isInteger(bound) || bound < 1 || bound > 0x100000000) throw new RangeError('Batas acak tidak valid.');
  if (!cryptoSource?.getRandomValues) throw new Error('Pengacakan aman tidak tersedia. Buka situs melalui HTTPS atau localhost.');
  const limit = Math.floor(0x100000000 / bound) * bound;
  const value = new Uint32Array(1);
  do cryptoSource.getRandomValues(value); while (value[0] >= limit);
  return value[0] % bound;
}

export function shuffle(names, cryptoSource = globalThis.crypto) {
  const result = [...names];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1, cryptoSource);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function finishTime(rank, total, duration) {
  return duration * (0.8 + 0.2 * rank / (total - 1));
}

export function progressAt(elapsed, finish, index) {
  const t = Math.min(1, Math.max(0, elapsed / finish));
  if (t === 1) return 1;
  // The oscillation changes speed while retaining forward motion and exact finish order.
  return Math.max(0, Math.min(0.999, t + 0.025 * (Math.sin(t * Math.PI * 4 + index) - Math.sin(index)) * Math.sin(Math.PI * t)));
}
