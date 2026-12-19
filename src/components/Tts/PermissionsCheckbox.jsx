import { Card } from "./Card";

const PERMISSIONS_LIST = [
  // { key: "allowBroadcaster", label: "Streamer" },
  { key: "allowMod", label: "Moderadores" },
  { key: "allowVip", label: "VIP" },
  { key: "allowSub", label: "Suscriptores" },
  { key: "allowEveryone", label: "Todos" },
];

/**
 * Selector de quién puede usar el comando !tts
 */
export const PermissionsCheckbox = ({ permissions, onPermissionChange }) => (
  <Card
    title="Permisos"
    description={permissions.allowEveryone
      ? "Cualquier persona del chat puede usar !tts."
      : "Solo los roles marcados pueden usar !tts."}
    icon={
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    }
  >
    <div className="flex flex-wrap gap-2">
      {PERMISSIONS_LIST.map(({ key, label }) => {
        const checked = Boolean(permissions[key]);
        const disabled = key !== "allowEveryone" && permissions.allowEveryone;

        return (
          <label
            key={key}
            className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition
              has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500/50
              ${checked
                ? "border-brand-500 bg-brand-500/10 text-brand-700 dark:text-brand-200"
                : "border-slate-300 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500"}
              ${disabled ? "opacity-50" : ""}`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={checked}
              onChange={(event) => onPermissionChange(key, event.target.checked)}
            />
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border transition
                ${checked ? "border-brand-600 bg-brand-600 text-white" : "border-slate-400 dark:border-slate-600"}`}
              aria-hidden="true"
            >
              {checked && (
                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
                </svg>
              )}
            </span>
            {label}
          </label>
        );
      })}
    </div>
  </Card>
);
