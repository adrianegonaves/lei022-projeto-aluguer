import type { InputHTMLAttributes } from "react";

const fieldClass = "h-10 w-full rounded-lg border px-3 border-slate-300 bg-white";

export function Field({
  id,
  label,
  error,
  hint,
  ...props
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} className={fieldClass} {...props} />
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
