import { useState, useEffect, useCallback, useRef } from 'react';
import {
  speakText,
  filterBannedWords,
  cancelSpeech,
  skipSpeech,
  subscribeSpeechState,
} from '../utils/speechHelpers';

const SELECTED_VOICE_KEY = 'selectedVoiceKey';

export const getVoiceKey = (voice) => (voice ? `${voice.provider}:${voice.shortName || voice.name}` : '');

const normalizeBrowserVoice = (voice) => ({
  name: voice.name,
  lang: voice.lang || '',
  gender: '',
  localService: voice.localService,
  voiceURI: voice.voiceURI,
  shortName: voice.name,
  provider: 'browser',
});

const normalizeBackendVoice = (voice) => ({
  name: voice.name || voice.shortName,
  lang: voice.lang || voice.locale || '',
  gender: voice.gender || '',
  localService: false,
  voiceURI: voice.shortName || voice.id || voice.name,
  shortName: voice.shortName || voice.id || voice.name,
  provider: 'edge',
});

const selectDefaultVoice = (availableVoices) => (
  availableVoices.find((voice) => voice.lang.toLowerCase().startsWith('es-mx'))
  || availableVoices.find((voice) => voice.lang.toLowerCase().startsWith('es'))
  || availableVoices[0]
  || null
);

const findSavedVoice = (availableVoices) => {
  const savedKey = window.localStorage.getItem(SELECTED_VOICE_KEY);
  // Compatibilidad con la versión anterior, que guardaba nombre e idioma por separado.
  const legacyName = window.localStorage.getItem('selectedVoiceName');
  const legacyLang = window.localStorage.getItem('selectedVoiceLang');

  return availableVoices.find((voice) => getVoiceKey(voice) === savedKey)
    || availableVoices.find((voice) => (
      (voice.shortName === savedKey || voice.name === legacyName) && (!legacyLang || voice.lang === legacyLang)
    ))
    || null;
};

const loadBackendVoices = async (baseUrl) => {
  const response = await fetch(`${baseUrl}/voices`);

  if (!response.ok) {
    throw new Error(`El backend respondió ${response.status}`);
  }

  const payload = await response.json();
  return Array.isArray(payload.voices) ? payload.voices.map(normalizeBackendVoice) : [];
};

/**
 * Hook para manejar Text-to-Speech
 * @param {boolean} filterEnabled - Si el filtro de palabras baneadas está habilitado
 * @param {string[]} bannedWords - Lista de palabras baneadas
 * @param {string} replacementWord - Palabra de reemplazo
 */
export const useTTS = (filterEnabled = false, bannedWords = [], replacementWord = '*****') => {
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoiceState] = useState(null);
  const [voiceSource, setVoiceSource] = useState('loading');
  const [speechState, setSpeechState] = useState({ speaking: false, queued: 0 });
  const userPickedVoice = useRef(false);

  const applyVoices = useCallback((availableVoices) => {
    setVoices(availableVoices);
    setSelectedVoiceState((current) => {
      // No se reemplaza una voz que el usuario eligió en esta sesión si sigue disponible.
      if (userPickedVoice.current && current
        && availableVoices.some((voice) => getVoiceKey(voice) === getVoiceKey(current))) {
        return current;
      }
      return findSavedVoice(availableVoices) || selectDefaultVoice(availableVoices);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const backendUrl = window.ttsTwitchDesktop?.ttsApiBaseUrl;
    const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

    const loadBrowserVoices = () => {
      if (cancelled || !synth) return;
      const browserVoices = synth.getVoices().map(normalizeBrowserVoice);
      if (browserVoices.length > 0) {
        applyVoices(browserVoices);
        setVoiceSource('browser');
      }
    };

    const startBrowserVoices = () => {
      if (!synth) {
        setVoiceSource('unavailable');
        return () => {};
      }
      loadBrowserVoices();
      // Chrome/Edge cargan las voces de forma asíncrona.
      synth.addEventListener('voiceschanged', loadBrowserVoices);
      return () => synth.removeEventListener('voiceschanged', loadBrowserVoices);
    };

    let cleanup = () => {};

    if (backendUrl) {
      loadBackendVoices(backendUrl)
        .then((backendVoices) => {
          if (cancelled) return;
          if (backendVoices.length === 0) throw new Error('El backend no devolvió voces');
          applyVoices(backendVoices);
          setVoiceSource('edge');
        })
        .catch((error) => {
          console.error('No se pudieron cargar las voces del backend:', error);
          if (!cancelled) cleanup = startBrowserVoices();
        });
    } else {
      cleanup = startBrowserVoices();
    }

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [applyVoices]);

  useEffect(() => subscribeSpeechState(setSpeechState), []);

  const setSelectedVoice = useCallback((voice) => {
    if (!voice) return;
    userPickedVoice.current = true;
    window.localStorage.setItem(SELECTED_VOICE_KEY, getVoiceKey(voice));
    setSelectedVoiceState(voice);
  }, []);

  const filterText = useCallback(
    (text) => filterBannedWords(text, bannedWords, replacementWord, filterEnabled),
    [bannedWords, replacementWord, filterEnabled]
  );

  const speak = useCallback((text) => {
    const filteredText = filterText(text);
    speakText(filteredText, selectedVoice);
    return filteredText;
  }, [filterText, selectedVoice]);

  return {
    voices,
    voiceSource,
    selectedVoice,
    setSelectedVoice,
    speak,
    skip: skipSpeech,
    stop: cancelSpeech,
    speechState,
  };
};
