"use client";
import { useState } from "react";
import { Card, Switch, buttonClassName, inputClassName } from "./Card";

/**
 * Componente para gestionar palabras baneadas
 * @param {Object} props - Propiedades del componente
 * @param {boolean} props.filterEnabled - Si el filtro está habilitado
 * @param {function} props.onFilterToggle - Callback al cambiar el estado del filtro
 * @param {string[]} props.bannedWords - Lista de palabras baneadas
 * @param {function} props.onBannedWordsChange - Callback al cambiar las palabras baneadas
 * @param {string} props.replacementWord - Palabra de reemplazo
 * @param {function} props.onReplacementWordChange - Callback al cambiar la palabra de reemplazo
 */
export const BannedWords = ({
  filterEnabled,
  onFilterToggle,
  bannedWords,
  onBannedWordsChange,
  replacementWord,
  onReplacementWordChange,
}) => {
  const [inputWord, setInputWord] = useState("");

  // Permite pegar varias palabras separadas por comas.
  const handleAddWord = (event) => {
    event.preventDefault();
    const newWords = inputWord
      .split(",")
      .map((word) => word.trim().toLowerCase())
      .filter((word) => word && !bannedWords.includes(word));

    if (newWords.length > 0) {
      onBannedWordsChange([...bannedWords, ...new Set(newWords)]);
    }
    setInputWord("");
  };

  const handleRemoveWord = (wordToRemove) => {
    onBannedWordsChange(bannedWords.filter((word) => word !== wordToRemove));
  };

  return (
    <Card
      title="Filtro de palabras"
      description="Reemplaza palabras antes de leerlas en voz alta."
      icon={
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="m4.9 4.9 14.2 14.2" />
        </svg>
      }
      action={<Switch checked={filterEnabled} onChange={onFilterToggle} label="Activar filtro de palabras" />}
    >
      <fieldset disabled={!filterEnabled} className="space-y-4 transition disabled:opacity-60">
        <div>
          <label htmlFor="replacement-word" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Reemplazar por
          </label>
          <input
            id="replacement-word"
            type="text"
            value={replacementWord}
            onChange={(event) => onReplacementWordChange(event.target.value)}
            placeholder="(silencio)"
            className={inputClassName}
          />
        </div>

        <form onSubmit={handleAddWord}>
          <label htmlFor="banned-word" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Agregar palabras <span className="font-normal text-slate-400">(separa varias con comas)</span>
          </label>
          <div className="flex gap-2">
            <input
              id="banned-word"
              type="text"
              value={inputWord}
              onChange={(event) => setInputWord(event.target.value)}
              placeholder="Escribe una palabra…"
              className={inputClassName}
            />
            <button type="submit" disabled={!inputWord.trim()} className={buttonClassName.primary}>
              Agregar
            </button>
          </div>
        </form>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            Palabras baneadas ({bannedWords.length})
          </p>
          {bannedWords.length > 0 ? (
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {bannedWords.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 py-1 pl-3 pr-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {word}
                  <button
                    type="button"
                    onClick={() => handleRemoveWord(word)}
                    aria-label={`Quitar ${word}`}
                    className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-rose-500/20"
                  >
                    <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M6.3 5 5 6.3 8.7 10 5 13.7 6.3 15l3.7-3.7 3.7 3.7 1.3-1.3-3.7-3.7L15 6.3 13.7 5 10 8.7z" />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 dark:text-slate-500">No hay palabras en la lista.</p>
          )}
        </div>
      </fieldset>
    </Card>
  );
};
