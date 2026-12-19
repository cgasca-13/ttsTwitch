import { Card } from "./Card";

const ROLE_BADGE = {
  broadcaster: { label: "Streamer", className: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  mod: { label: "Mod", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  vip: { label: "VIP", className: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300" },
  sub: { label: "Sub", className: "bg-brand-500/10 text-brand-700 dark:text-brand-300" },
  viewer: { label: "Viewer", className: "bg-slate-500/10 text-slate-600 dark:text-slate-300" },
};

const formatTime = (date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * Lista de los últimos mensajes leídos por el TTS.
 */
export const ActivityLog = ({ entries, onClear }) => (
  <Card
    title="Actividad reciente"
    description="Últimos mensajes leídos en esta sesión."
    icon={
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    }
    action={entries.length > 0 && (
      <button
        type="button"
        onClick={onClear}
        className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
      >
        Limpiar
      </button>
    )}
  >
    {entries.length === 0 ? (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
        <p className="text-sm text-slate-500 dark:text-slate-400">Aún no hay mensajes.</p>
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          Escribe <span className="font-mono">!tts hola</span> en el chat para probarlo.
        </p>
      </div>
    ) : (
      <ul className="-mx-1 max-h-80 space-y-1 overflow-y-auto px-1">
        {entries.map((entry) => {
          const badge = ROLE_BADGE[entry.role] || ROLE_BADGE.viewer;
          return (
            <li key={entry.id} className="rounded-lg px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{entry.user}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${badge.className}`}>{badge.label}</span>
                {entry.filtered && (
                  <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                    Filtrado
                  </span>
                )}
                {entry.truncated && (
                  <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
                    Recortado
                  </span>
                )}
                <span className="ml-auto text-slate-400 dark:text-slate-500">{formatTime(entry.time)}</span>
              </div>
              <p className="mt-0.5 break-words text-sm text-slate-600 dark:text-slate-300">{entry.text}{entry.truncated && "…"}</p>
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);
