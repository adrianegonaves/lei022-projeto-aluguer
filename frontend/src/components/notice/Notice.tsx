import type { ReactNode } from "react";
import { Link } from "react-router";

export function Loading({ children = "A carregar…" }: { children?: string }) {
  return <p className="mt-8 text-slate-600">{children}</p>;
}

export function Empty({
  children,
  actionLabel,
  actionTo,
}: {
  children: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <div className="mt-10 flex max-w-md flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
      <p className="text-slate-600">{children}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm text-white"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm text-red-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          className="mt-3 h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm"
          onClick={onRetry}
        >
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-2xl font-semibold text-slate-900">{children}</h1>;
}