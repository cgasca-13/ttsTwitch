/**
 * Contenedor visual común para cada sección del panel.
 */
export const Card = ({ title, description, icon, action, children, className = '' }) => (
  <section
    className={`relative rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur
                dark:border-slate-800 dark:bg-slate-900/70 ${className}`}
  >
    {(title || action) && (
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300">
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
            )}
          </div>
        </div>
        {action}
      </header>
    )}
    {children}
  </section>
);

export const inputClassName = `w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900
  placeholder:text-slate-400 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2
  focus:ring-brand-500/30 disabled:cursor-not-allowed disabled:opacity-50
  dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500`;

export const buttonClassName = {
  primary: `inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white
    shadow-sm transition hover:bg-brand-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50
    disabled:cursor-not-allowed disabled:opacity-50`,
  secondary: `inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
    font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2
    focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-50
    dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`,
};

/**
 * Interruptor accesible (role="switch").
 */
export const Switch = ({ checked, onChange, label, id }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition
      focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50
      ${checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700'}`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition
        ${checked ? 'translate-x-5' : 'translate-x-0.5'}`}
    />
  </button>
);
