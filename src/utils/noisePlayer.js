// Generatore procedurale PCM WAV 16-bit in memoria per Scudo Acustico iOS/Android/Desktop
// Usa HTML5 <audio loop playsInline> con Blob URL (bypassa l'interruttore Silenzioso iOS).

const SAMPLE_RATE = 24000;
const DURATION_SEC = 6;
const NUM_SAMPLES = SAMPLE_RATE * DURATION_SEC; // 144.000 campioni
const CROSSFADE_SAMPLES = Math.floor(SAMPLE_RATE * 0.5); // 0.5s crossfade cosinusoidale

export const NOISE_TIMBRES = Object.freeze([
  { id: 'deep', label: 'Velluto Profondo' },
  { id: 'rain', label: 'Pioggia Calma' },
]);

export const NOISE_LEVELS = Object.freeze([
  { id: 'low', label: 'Sottofondo', amplitude: 0.28 },
  { id: 'medium', label: 'Medio', amplitude: 0.58 },
  { id: 'high', label: 'Avvolgente', amplitude: 0.9 },
]);

// Cache in memoria dei buffer normalizzati (float32) e dei Blob URL (audio/wav)
const baseBufferCache = new Map();
const blobUrlCache = new Map();

/**
 * Filtro IIR del primo ordine (highpass / lowpass) per modellare la banda
 * con corpo pieno udibile anche sugli speaker integrati dell'iPhone.
 */
function applyOnePoleLowpass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < samples.length; i += 1) {
    y += alpha * (samples[i] - y);
    samples[i] = y;
  }
}

function applyOnePoleHighpass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = rc / (rc + dt);
  let y = 0;
  let prevX = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const x = samples[i];
    y = alpha * (y + x - prevX);
    prevX = x;
    samples[i] = y;
  }
}

/**
 * Genera una traccia mono continua di 6s + 0.5s extra per il crossfade cosinusoidale,
 * rimuove l'offset DC e normalizza il picco esattamente a 0.85.
 */
function generateBaseTrack(timbreId) {
  if (baseBufferCache.has(timbreId)) {
    return baseBufferCache.get(timbreId);
  }

  const totalGen = NUM_SAMPLES + CROSSFADE_SAMPLES;
  const raw = new Float32Array(totalGen);

  // Stato Paul Kellet Pink Noise + integratore Brown
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let brown = 0;

  for (let i = 0; i < totalGen; i += 1) {
    const white = Math.random() * 2 - 1;

    // Pink noise (Paul Kellet)
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;

    // Brown noise morbido
    brown = (brown + 0.025 * white) / 1.025;

    if (timbreId === 'rain') {
      raw[i] = pink;
    } else {
      // 'deep': miscela vellutata Brown + Pink con corpo medio-basso pieno
      raw[i] = brown * 0.58 + pink * 0.42;
    }
  }

  // Modellazione banda passa-banda morbida (2 passate per pendenza vellutata)
  if (timbreId === 'rain') {
    // Pioggia Calma: 200 Hz - 1800 Hz
    applyOnePoleHighpass(raw, 200);
    applyOnePoleLowpass(raw, 1800);
    applyOnePoleLowpass(raw, 1800);
  } else {
    // Velluto Profondo: 150 Hz - 950 Hz
    applyOnePoleHighpass(raw, 150);
    applyOnePoleLowpass(raw, 950);
    applyOnePoleLowpass(raw, 950);
  }

  // Crossfade cosinusoidale di 0.5s tra coda (NUM_SAMPLES..NUM_SAMPLES+CROSSFADE) e testa (0..CROSSFADE)
  // garantisce loop 100% continuo senza click né scatti di ampiezza
  const looped = new Float32Array(NUM_SAMPLES);
  for (let i = 0; i < NUM_SAMPLES; i += 1) {
    looped[i] = raw[i];
  }
  for (let i = 0; i < CROSSFADE_SAMPLES; i += 1) {
    const t = i / CROSSFADE_SAMPLES;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);
    looped[i] = raw[i] * fadeIn + raw[NUM_SAMPLES + i] * fadeOut;
  }

  // Rimozione offset DC
  let sum = 0;
  for (let i = 0; i < NUM_SAMPLES; i += 1) {
    sum += looped[i];
  }
  const mean = sum / NUM_SAMPLES;

  let peak = 0;
  for (let i = 0; i < NUM_SAMPLES; i += 1) {
    const centered = looped[i] - mean;
    looped[i] = centered;
    const abs = Math.abs(centered);
    if (abs > peak) peak = abs;
  }

  // Normalizzazione a picco 0.85 prima della scala volume
  const normScale = peak > 1e-6 ? 0.85 / peak : 1;
  for (let i = 0; i < NUM_SAMPLES; i += 1) {
    looped[i] *= normScale;
  }

  baseBufferCache.set(timbreId, looped);
  return looped;
}

/**
 * Codifica un Float32Array mono in un buffer WAV PCM 16-bit valido.
 */
function encodePcmWav(floatSamples, amplitude) {
  const numSamples = floatSamples.length;
  const dataByteLength = numSamples * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, 1, true); // NumChannels = 1 (Mono)
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const scaled = Math.max(-0.98, Math.min(0.98, floatSamples[i] * amplitude));
    view.setInt16(offset, Math.round(scaled * 32767), true);
    offset += 2;
  }

  return arrayBuffer;
}

/**
 * Restituisce un Blob URL (audio/wav) cachato per la coppia (timbreId, levelId).
 */
export function getNoiseWavUrl(timbreId = 'deep', levelId = 'medium') {
  const timbre =
    NOISE_TIMBRES.find((t) => t.id === timbreId)?.id || 'deep';
  const level =
    NOISE_LEVELS.find((l) => l.id === levelId) || NOISE_LEVELS[1];

  const cacheKey = `${timbre}:${level.id}`;
  if (blobUrlCache.has(cacheKey)) {
    return blobUrlCache.get(cacheKey);
  }

  const baseTrack = generateBaseTrack(timbre);
  const wavBuffer = encodePcmWav(baseTrack, level.amplitude);

  if (typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return null;
  }

  const blob = new Blob([wavBuffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(cacheKey, url);
  return url;
}

/**
 * Utility di test per verificare la struttura WAV in ambiente Node/test.
 */
export function buildNoiseWavArrayBuffer(timbreId = 'deep', levelId = 'medium') {
  const timbre =
    NOISE_TIMBRES.find((t) => t.id === timbreId)?.id || 'deep';
  const level =
    NOISE_LEVELS.find((l) => l.id === levelId) || NOISE_LEVELS[1];
  const baseTrack = generateBaseTrack(timbre);
  return encodePcmWav(baseTrack, level.amplitude);
}
