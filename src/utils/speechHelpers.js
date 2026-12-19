/**
 * Motor de reproducción de TTS.
 *
 * Los mensajes se ponen en una cola y se leen de uno en uno, tanto con el backend
 * de escritorio (Edge TTS) como con la Speech Synthesis del navegador, para que un
 * mensaje nuevo no corte al que se está leyendo.
 */

const MAX_QUEUE_LENGTH = 50;

const queue = [];
const listeners = new Set();
let isProcessing = false;
let currentAudio = null;
let currentObjectUrl = null;
let finishCurrent = null;

const isBrowser = () => typeof window !== 'undefined';
const hasSpeechSynthesis = () => isBrowser() && 'speechSynthesis' in window;

const getDesktopTtsApiBaseUrl = () => (isBrowser() ? window.ttsTwitchDesktop?.ttsApiBaseUrl || null : null);

export const isDesktopBackendAvailable = () => Boolean(getDesktopTtsApiBaseUrl());

const emitState = () => {
  const state = { speaking: isProcessing, queued: queue.length };
  listeners.forEach((listener) => listener(state));
};

/**
 * Se suscribe a los cambios de estado de la cola.
 * @param {(state: {speaking: boolean, queued: number}) => void} listener
 * @returns {() => void} función para cancelar la suscripción
 */
export const subscribeSpeechState = (listener) => {
  listeners.add(listener);
  listener({ speaking: isProcessing, queued: queue.length });
  return () => listeners.delete(listener);
};

const releaseDesktopAudio = () => {
  if (currentAudio) {
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio = null;
  }

  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
};

const resolveBrowserVoice = (voice) => {
  if (!hasSpeechSynthesis()) return null;

  const availableVoices = window.speechSynthesis.getVoices();

  if (voice) {
    const candidateKey = voice.voiceURI || voice.shortName || voice.name || '';
    const match = availableVoices.find((availableVoice) => (
      availableVoice.voiceURI === candidateKey ||
      (availableVoice.name === voice.name && (!voice.lang || availableVoice.lang === voice.lang))
    ));

    if (match) return match;
  }

  // Si la voz elegida es de Edge (escritorio) y el backend falla, se usa una voz del mismo idioma.
  const language = (voice?.lang || 'es').slice(0, 2).toLowerCase();
  return availableVoices.find((availableVoice) => availableVoice.lang.toLowerCase().startsWith(language))
    || availableVoices[0]
    || null;
};

const speakWithBrowser = (text, voice) => new Promise((resolve) => {
  if (!hasSpeechSynthesis()) {
    resolve();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  const voiceToUse = resolveBrowserVoice(voice);

  if (voiceToUse) {
    utterance.voice = voiceToUse;
    utterance.lang = voiceToUse.lang;
  }

  utterance.rate = 0.95;
  utterance.pitch = 1;
  utterance.volume = 1;

  const done = () => {
    finishCurrent = null;
    resolve();
  };

  utterance.onend = done;
  utterance.onerror = (event) => {
    if (event.error !== 'interrupted' && event.error !== 'canceled') {
      console.error('Error en TTS del navegador:', event.error);
    }
    done();
  };

  finishCurrent = () => {
    window.speechSynthesis.cancel();
    done();
  };

  window.speechSynthesis.speak(utterance);
});

const speakWithDesktopBackend = async (text, voice) => {
  const backendBaseUrl = getDesktopTtsApiBaseUrl();

  const response = await fetch(`${backendBaseUrl}/speak`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      voice: voice?.provider === 'edge' ? voice.shortName : undefined,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `El backend TTS respondió ${response.status}`);
  }

  const audioBlob = await response.blob();

  await new Promise((resolve, reject) => {
    releaseDesktopAudio();
    currentObjectUrl = URL.createObjectURL(audioBlob);
    currentAudio = new Audio(currentObjectUrl);

    const done = () => {
      finishCurrent = null;
      releaseDesktopAudio();
      resolve();
    };

    currentAudio.onended = done;
    currentAudio.onerror = () => {
      finishCurrent = null;
      releaseDesktopAudio();
      reject(new Error('No se pudo reproducir el audio generado'));
    };
    finishCurrent = done;

    currentAudio.play().catch((error) => {
      finishCurrent = null;
      releaseDesktopAudio();
      reject(error);
    });
  });
};

const speakOne = async ({ text, voice }) => {
  // Las voces de Edge solo existen en el backend de escritorio; las demás son del navegador.
  if (isDesktopBackendAvailable() && voice?.provider === 'edge') {
    try {
      await speakWithDesktopBackend(text, voice);
      return;
    } catch (error) {
      // Un fallo puntual (red, servicio caído) no desactiva el backend: solo este mensaje
      // se lee con la voz del navegador.
      console.error('Error en TTS de escritorio, usando la voz del navegador:', error);
    }
  }

  await speakWithBrowser(text, voice);
};

const processQueue = async () => {
  if (isProcessing) return;
  isProcessing = true;
  emitState();

  while (queue.length > 0) {
    const item = queue.shift();
    emitState();

    try {
      await speakOne(item);
    } catch (error) {
      console.error('Error al leer el mensaje:', error);
    }
  }

  isProcessing = false;
  emitState();
};

/**
 * Añade un texto a la cola de lectura.
 * @param {string} text - Texto a reproducir
 * @param {object} voice - Voz seleccionada (normalizada por useTTS)
 */
export const speakText = (text, voice) => {
  if (!isBrowser() || !text) return;

  if (queue.length >= MAX_QUEUE_LENGTH) {
    queue.shift();
  }

  queue.push({ text, voice });
  emitState();
  processQueue();
};

/**
 * Salta el mensaje que se está leyendo y continúa con la cola.
 */
export const skipSpeech = () => {
  if (finishCurrent) {
    finishCurrent();
  }
};

/**
 * Detiene la lectura actual y vacía la cola.
 */
export const cancelSpeech = () => {
  queue.length = 0;
  skipSpeech();
  if (hasSpeechSynthesis()) {
    window.speechSynthesis.cancel();
  }
  emitState();
};

/**
 * Recorta un texto a un máximo de caracteres, sin partir palabras cuando es posible.
 * @param {string} text - Texto a recortar
 * @param {number} maxChars - Máximo de caracteres (0 o menos = sin límite)
 * @returns {{text: string, truncated: boolean}}
 */
export const truncateText = (text, maxChars) => {
  const characters = Array.from(text); // cuenta emojis y acentos como un solo carácter

  if (!maxChars || maxChars <= 0 || characters.length <= maxChars) {
    return { text, truncated: false };
  }

  let cut = characters.slice(0, maxChars).join('');
  const nextCharacter = characters[maxChars];

  // Si el corte cae a mitad de palabra, retrocede al último espacio (si no se pierde demasiado).
  if (nextCharacter && !/\s/.test(nextCharacter)) {
    const lastSpace = cut.search(/\s\S*$/);
    if (lastSpace > maxChars * 0.6) {
      cut = cut.slice(0, lastSpace);
    }
  }

  return { text: cut.trimEnd(), truncated: true };
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Filtra y reemplaza palabras baneadas en el texto (sin distinguir mayúsculas).
 * Funciona con acentos y ñ, y admite palabras con símbolos (por ejemplo "c++").
 * @param {string} text - Texto a filtrar
 * @param {string[]} bannedWords - Lista de palabras baneadas
 * @param {string} replacementWord - Palabra de reemplazo
 * @param {boolean} filterEnabled - Si el filtro está habilitado
 * @returns {string} - Texto filtrado
 */
export const filterBannedWords = (text, bannedWords = [], replacementWord = '*****', filterEnabled = false) => {
  if (!filterEnabled || !text || bannedWords.length === 0) {
    return text;
  }

  return bannedWords.reduce((filteredText, bannedWord) => {
    const word = bannedWord.trim();
    if (!word) return filteredText;

    // \b no reconoce letras acentuadas; se usan límites Unicode.
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(word)}(?![\\p{L}\\p{N}_])`, 'giu');
    return filteredText.replace(regex, () => replacementWord);
  }, text);
};
