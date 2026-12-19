import { Card, inputClassName } from "./Card";

const STATUS = {
  idle: { label: "Sin canal", dot: "bg-slate-400", text: "text-slate-500 dark:text-slate-400", ring: "bg-slate-500/10" },
  connecting: { label: "Conectando…", dot: "bg-amber-400 animate-pulse", text: "text-amber-700 dark:text-amber-300", ring: "bg-amber-500/10" },
  connected: { label: "Conectado", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300", ring: "bg-emerald-500/10" },
  error: { label: "Desconectado", dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-300", ring: "bg-rose-500/10" },
};

export const ConnectionStatus = ({ status }) => {
  const config = STATUS[status] || STATUS.idle;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.ring} ${config.text}`}>
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

/**
 * Campo para el canal de Twitch con el estado de conexión.
 */
export const ChannelInput = ({ channel, onChannelChange, status }) => (
  <Card
    title="Canal de Twitch"
    description="El bot se conecta en modo lectura, sin necesidad de iniciar sesión."
    icon={
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.3 3 3 6.4v13.8h4.7V23h2.6l2.6-2.8h3.9l5.2-5.2V3H4.3zm15.9 11.2-3 3h-4.7l-2.6 2.6v-2.6H5.9V4.7h14.3v9.5zM17.1 8v5.2h-1.7V8h1.7zm-4.6 0v5.2h-1.7V8h1.7z" />
      </svg>
    }
    action={<ConnectionStatus status={status} />}
  >
    <label htmlFor="channel" className="sr-only">Nombre del canal</label>
    <div className="flex rounded-lg shadow-sm">
      <span className="inline-flex items-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-100 px-3 text-sm text-slate-500
                       dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        twitch.tv/
      </span>
      <input
        id="channel"
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={channel}
        onChange={(event) => onChannelChange(event.target.value)}
        placeholder="nombre_del_canal"
        className={`${inputClassName} rounded-l-none shadow-none`}
      />
    </div>
  </Card>
);
