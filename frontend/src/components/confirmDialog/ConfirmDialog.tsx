
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirmar",
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 px-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded-xl border p-5 bg-white"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-2xl text-stone-900">{title}</h2>
        <p className="mt-3 text-stone-700">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm disabled:opacity-60"
            onClick={onCancel}
            disabled={pending}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white disabled:opacity-60"
            onClick={onConfirm}
            disabled={pending}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
