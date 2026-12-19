"use client";
import { useEffect, useState } from "react";
import { Card, Switch, inputClassName } from "./Card";

export const DEFAULT_CHAR_LIMIT = 200;
export const MIN_CHAR_LIMIT = 10;
// El backend de escritorio no acepta más de 1000 caracteres por mensaje.
export const MAX_CHAR_LIMIT = 1000;

const PRESETS = [100, 200, 300, 500];

const clampLimit = (value) => {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return DEFAULT_CHAR_LIMIT;
  return Math.min(MAX_CHAR_LIMIT, Math.max(MIN_CHAR_LIMIT, number));
};

/**
 * Límite de caracteres que se leen por mensaje; lo que pase del límite se corta.
 */
export const MessageLimit = ({ enabled, onToggle, limit, onLimitChange }) => {
  // Valor del campo mientras se escribe; se valida al salir del campo o pulsar Enter.
  const [draft, setDraft] = useState(String(limit));

  useEffect(() => {
    setDraft(String(limit));
  }, [limit]);

  const commit = () => {
    const value = clampLimit(draft);
    setDraft(String(value));
    if (value !== limit) onLimitChange(value);
  };

  return (
    <Card
      title="Límite de caracteres"
      description={enabled
        ? `Se leen como máximo ${limit} caracteres por mensaje; el resto se corta.`
        : "Sin límite: los mensajes se leen completos."}
      icon={
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7V4h16v3" />
          <path d="M9 20h6" />
          <path d="M12 4v16" />
        </svg>
      }
      action={<Switch checked={enabled} onChange={onToggle} label="Activar límite de caracteres" />}
    >
      <fieldset disabled={!enabled} className="space-y-3 transition disabled:opacity-60">
        <div className="flex items-center gap-3">
          <label htmlFor="char-limit-range" className="sr-only">Límite de caracteres</label>
          <input
            id="char-limit-range"
            type="range"
            min={MIN_CHAR_LIMIT}
            max={MAX_CHAR_LIMIT}
            step={10}
            value={limit}
            onChange={(event) => onLimitChange(clampLimit(event.target.value))}
            className="h-2 w-full cursor-pointer accent-brand-600 disabled:cursor-not-allowed"
          />
          <div className="w-24 shrink-0">
            <input
              type="number"
              aria-label="Límite de caracteres"
              min={MIN_CHAR_LIMIT}
              max={MAX_CHAR_LIMIT}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commit}
              onKeyDown={(event) => event.key === "Enter" && commit()}
              className={`${inputClassName} text-center tabular-nums`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onLimitChange(preset)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed
                ${preset === limit
                  ? "border-brand-500 bg-brand-500/10 text-brand-700 dark:text-brand-200"
                  : "border-slate-300 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500"}`}
            >
              {preset}
            </button>
          ))}
        </div>
      </fieldset>
    </Card>
  );
};
