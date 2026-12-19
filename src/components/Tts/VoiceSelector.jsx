import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, buttonClassName, inputClassName } from './Card';
import { getVoiceKey } from '../../hooks/useTTS';

const MAX_VISIBLE_VOICES = 200;

const SOURCE_LABEL = {
  loading: 'Cargando voces…',
  edge: 'Voces neuronales de Microsoft Edge',
  browser: 'Voces del navegador',
  unavailable: 'Este navegador no tiene síntesis de voz',
};

const GENDER_LABEL = { Female: 'Femenina', Male: 'Masculina' };

const languageNames = new Map();

const getLanguageName = (lang) => {
  if (!languageNames.has(lang)) {
    let name = lang;
    try {
      name = new Intl.DisplayNames(['es'], { type: 'language' }).of(lang) || lang;
    } catch {
      // Código de idioma no válido: se muestra tal cual.
    }
    languageNames.set(lang, name);
  }
  return languageNames.get(lang);
};

// Los nombres de Edge son largos ("Microsoft Dalia Online (Natural) - Spanish (Mexico)").
const shortVoiceName = (voice) => voice.name
  .replace(/^Microsoft\s+/i, '')
  .replace(/\s+Online \(Natural\)/i, '')
  .replace(/\s+-\s+.*$/, '');

/**
 * Selector de voces con búsqueda, prueba de voz y controles de la cola.
 */
export const VoiceSelector = ({
  voices,
  voiceSource,
  selectedVoice,
  onVoiceSelect,
  onTest,
  onSkip,
  onStop,
  speechState,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [testText, setTestText] = useState('Hola chat, así suena esta voz.');
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const selectedKey = getVoiceKey(selectedVoice);

  const filteredVoices = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const matches = term
      ? voices.filter((voice) => (
        `${voice.name} ${voice.lang} ${getLanguageName(voice.lang)}`.toLowerCase().includes(term)
      ))
      : voices;
    return matches.slice(0, MAX_VISIBLE_VOICES);
  }, [voices, searchTerm]);

  useEffect(() => {
    if (!isOpen) return undefined;

    searchRef.current?.focus();

    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const handleVoiceSelect = (voice) => {
    onVoiceSelect(voice);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleTest = (event) => {
    event.preventDefault();
    if (testText.trim()) onTest(testText.trim());
  };

  const { speaking, queued } = speechState;

  return (
    <Card
      className={isOpen ? 'z-10' : ''}
      title="Voz"
      description={SOURCE_LABEL[voiceSource]}
      icon={
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <path d="M12 19v3" />
        </svg>
      }
      action={
        <span className="text-xs text-slate-400 dark:text-slate-500">{voices.length} disponibles</span>
      }
    >
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          disabled={voices.length === 0}
          onClick={() => setIsOpen((open) => !open)}
          className={`${inputClassName} flex items-center justify-between gap-3 text-left`}
        >
          {selectedVoice ? (
            <span className="min-w-0">
              <span className="block truncate font-medium">{shortVoiceName(selectedVoice)}</span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                {getLanguageName(selectedVoice.lang)} · {selectedVoice.lang}
                {GENDER_LABEL[selectedVoice.gender] ? ` · ${GENDER_LABEL[selectedVoice.gender]}` : ''}
              </span>
            </span>
          ) : (
            <span className="text-slate-400">{voices.length ? 'Selecciona una voz' : SOURCE_LABEL[voiceSource]}</span>
          )}
          <svg
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl
                          dark:border-slate-700 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-2 dark:border-slate-800">
              <input
                ref={searchRef}
                type="search"
                placeholder="Buscar por nombre o idioma (p. ej. español, es-MX)…"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className={inputClassName}
              />
            </div>

            <ul role="listbox" className="max-h-72 overflow-y-auto py-1">
              {filteredVoices.length > 0 ? (
                filteredVoices.map((voice) => {
                  const key = getVoiceKey(voice);
                  const isSelected = key === selectedKey;
                  return (
                    <li
                      key={key}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleVoiceSelect(voice)}
                      className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm transition
                        ${isSelected
                          ? 'bg-brand-500/10 text-brand-700 dark:text-brand-200'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{shortVoiceName(voice)}</span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                          {getLanguageName(voice.lang)} · {voice.lang}
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        {GENDER_LABEL[voice.gender] && (
                          <span className="rounded bg-slate-500/10 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                            {GENDER_LABEL[voice.gender]}
                          </span>
                        )}
                        <span className={`rounded px-1.5 py-0.5 text-[10px] ${voice.localService
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'}`}
                        >
                          {voice.localService ? 'Local' : 'Online'}
                        </span>
                      </span>
                    </li>
                  );
                })
              ) : (
                <li className="px-3 py-6 text-center text-sm text-slate-500">No se encontraron voces</li>
              )}
            </ul>
          </div>
        )}
      </div>

      <form onSubmit={handleTest} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="test-text" className="sr-only">Texto de prueba</label>
        <input
          id="test-text"
          type="text"
          value={testText}
          onChange={(event) => setTestText(event.target.value)}
          placeholder="Escribe algo para probar la voz"
          className={inputClassName}
        />
        <div className="flex gap-2">
          <button type="submit" disabled={!selectedVoice || !testText.trim()} className={buttonClassName.primary}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            Probar
          </button>
          <button type="button" onClick={onSkip} disabled={!speaking} className={buttonClassName.secondary} title="Saltar el mensaje actual">
            Saltar
          </button>
          <button type="button" onClick={onStop} disabled={!speaking && queued === 0} className={buttonClassName.secondary} title="Detener y vaciar la cola">
            Detener
          </button>
        </div>
      </form>

      <p className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
        <span className={`h-1.5 w-1.5 rounded-full ${speaking ? 'animate-pulse bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
        {speaking ? 'Leyendo mensaje' : 'En espera'}
        {queued > 0 && ` · ${queued} en cola`}
      </p>
    </Card>
  );
};
