import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Field } from "../components/field/Field";
import { ConfirmDialog } from "../components/confirmDialog/ConfirmDialog";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import { ApiError, apiDelete, apiGet, apiPost, apiPut, apiUpload } from "../services/api";
import type { Paginated, Vehicle, VehicleCategory, VehicleStatus } from "../types/contract";
import { useFleetUpdates } from "../hooks/useFleetUpdates";

const LIMIT = 10;
const selectClass = "h-10 w-full rounded-lg border px-3 border-slate-300 bg-white";

const categoryLabel: Record<VehicleCategory, string> = {
    ECONOMY: "Económico",
    COMPACT: "Compacto",
    SUV: "SUV",
    VAN: "Carrinha",
};

const statusLabel: Record<VehicleStatus, string> = {
    AVAILABLE: "Disponível",
    RENTED: "Alugado",
    MAINTENANCE: "Manutenção",
};

const emptyForm = {
    brand: "",
    model: "",
    plate: "",
    year: "",
    category: "ECONOMY" as VehicleCategory,
    dailyRate: "",
    status: "AVAILABLE" as VehicleStatus,
};

type VehicleForm = typeof emptyForm;

function validateForm(form: VehicleForm) {
    const year = Number(form.year);
    const dailyRate = Number(form.dailyRate);
    const maxYear = new Date().getFullYear() + 1;

    if (!form.brand.trim() || !form.model.trim() || !form.plate.trim()) {
        return "Marca, modelo e matrícula são obrigatórios.";
    }
    if (!Number.isInteger(year) || year < 1990 || year > maxYear) {
        return `O ano tem de estar entre 1990 e ${maxYear}.`;
    }
    if (!(dailyRate > 0)) {
        return "O preço por dia tem de ser maior do que 0.";
    }
    return "";
}

function toPayload(form: VehicleForm) {
    return {
        brand: form.brand.trim(),
        model: form.model.trim(),
        plate: form.plate.trim(),
        year: Number(form.year),
        category: form.category,
        dailyRate: Number(form.dailyRate),
        status: form.status,
    };
}

function VehicleFields({
    prefix,
    form,
    onChange,
}: {
    prefix: string;
    form: VehicleForm;
    onChange: (next: VehicleForm) => void;
}) {
    return (
        <>
            <Field
                id={`${prefix}-brand`}
                label="Marca"
                value={form.brand}
                onChange={(event) => onChange({ ...form, brand: event.target.value })}
            />
            <Field
                id={`${prefix}-model`}
                label="Modelo"
                value={form.model}
                onChange={(event) => onChange({ ...form, model: event.target.value })}
            />
            <Field
                id={`${prefix}-plate`}
                label="Matrícula"
                value={form.plate}
                onChange={(event) => onChange({ ...form, plate: event.target.value })}
            />
            <Field
                id={`${prefix}-year`}
                label="Ano"
                inputMode="numeric"
                value={form.year}
                onChange={(event) => onChange({ ...form, year: event.target.value })}
            />
            <Field
                id={`${prefix}-dailyRate`}
                label="Preço por dia"
                inputMode="decimal"
                value={form.dailyRate}
                onChange={(event) => onChange({ ...form, dailyRate: event.target.value })}
            />
            <div className="flex flex-col gap-1">
                <label htmlFor={`${prefix}-category`}>Categoria</label>
                <select
                    id={`${prefix}-category`}
                    value={form.category}
                    onChange={(event) => onChange({ ...form, category: event.target.value as VehicleCategory })}
                    className={selectClass}
                >
                    <option value="ECONOMY">Económico</option>
                    <option value="COMPACT">Compacto</option>
                    <option value="SUV">SUV</option>
                    <option value="VAN">Carrinha</option>
                </select>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor={`${prefix}-status`}>Estado</label>
                <select
                    id={`${prefix}-status`}
                    value={form.status}
                    onChange={(event) => onChange({ ...form, status: event.target.value as VehicleStatus })}
                    className={selectClass}
                >
                    <option value="AVAILABLE">Disponível</option>
                    <option value="RENTED">Alugado</option>
                    <option value="MAINTENANCE">Manutenção</option>
                </select>
            </div>
        </>
    );
}

export function AdminFleetPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState("");
    const [listError, setListError] = useState("");
    const [reload, setReload] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [creating, setCreating] = useState(false);
    const [savingCreate, setSavingCreate] = useState(false);
    const [pendingDelete, setPendingDelete] = useState<Vehicle | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState(emptyForm);
    const [editError, setEditError] = useState("");
    const [savingEdit, setSavingEdit] = useState(false);

    const onFleetUpdated = useCallback((event: { vehicleId: number; status: Vehicle["status"] }) => {
        setVehicles((current) =>
            current.map((vehicle) =>
                vehicle.id === event.vehicleId ? { ...vehicle, status: event.status } : vehicle,
            ),
        );
    }, []);

    useFleetUpdates(onFleetUpdated);

    useEffect(() => {
        setLoading(true);
        setError(null);

        apiGet<Paginated<Vehicle>>(`/api/vehicles?page=${page}&limit=${LIMIT}`)
            .then((response) => {
                setVehicles(response.data);
                setTotalPages(response.meta.totalPages);
            })
            .catch((err: unknown) => {
                setVehicles([]);
                setTotalPages(0);
                setError(err instanceof ApiError ? err.message : "O pedido falhou.");
            })
            .finally(() => setLoading(false));
    }, [page, reload]);

    useEffect(() => {
        if (!creating && editingId === null) return;

        function onKey(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            if (creating && !savingCreate) cancelCreate();
            if (editingId !== null && !savingEdit) cancelEdit();
        }

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [creating, editingId, savingCreate, savingEdit]);

    function startCreate() {
        setForm(emptyForm);
        setFormError("");
        setCreating(true);
    }

    function cancelCreate() {
        if (savingCreate) return;
        setCreating(false);
        setForm(emptyForm);
        setFormError("");
    }

    function startEdit(vehicle: Vehicle) {
        setEditingId(vehicle.id);
        setEditError("");
        setEditForm({
            brand: vehicle.brand,
            model: vehicle.model,
            plate: vehicle.plate,
            year: String(vehicle.year),
            category: vehicle.category,
            dailyRate: String(vehicle.dailyRate),
            status: vehicle.status,
        });
    }

    function cancelEdit() {
        if (savingEdit) return;
        setEditingId(null);
        setEditForm(emptyForm);
        setEditError("");
    }

    async function onCreate(event: FormEvent) {
        event.preventDefault();
        const message = validateForm(form);
        if (message) {
            setFormError(message);
            return;
        }

        setFormError("");
        setSavingCreate(true);
        try {
            await apiPost("/api/vehicles", toPayload(form));
            setCreating(false);
            setForm(emptyForm);
            setReload((current) => current + 1);
        } catch (err) {
            setFormError(err instanceof ApiError ? err.message : "Não foi possível guardar o veículo.");
        } finally {
            setSavingCreate(false);
        }
    }

    async function onEdit(event: FormEvent) {
        event.preventDefault();
        if (editingId === null) return;

        const message = validateForm(editForm);
        if (message) {
            setEditError(message);
            return;
        }

        setEditError("");
        setSavingEdit(true);
        try {
            await apiPut(`/api/vehicles/${editingId}`, toPayload(editForm));
            setEditingId(null);
            setEditForm(emptyForm);
            setReload((current) => current + 1);
        } catch (err) {
            setEditError(err instanceof ApiError ? err.message : "Não foi possível guardar o veículo.");
        } finally {
            setSavingEdit(false);
        }
    }

    async function onPhoto(vehicleId: number, file: File) {
        setListError("");
        const data = new FormData();
        data.append("photo", file);
        try {
            await apiUpload(`/api/vehicles/${vehicleId}/photo`, data);
            setReload((current) => current + 1);
        } catch (err) {
            setListError(err instanceof ApiError ? err.message : "Não foi possível carregar a foto.");
        }
    }

    async function confirmDelete() {
        if (!pendingDelete) return;

        setDeleting(true);
        setListError("");
        try {
            await apiDelete(`/api/vehicles/${pendingDelete.id}`);
            setPendingDelete(null);
            if (vehicles.length === 1 && page > 1) {
                setPage(page - 1);
            } else {
                setReload((current) => current + 1);
            }
        } catch (err) {
            setListError(err instanceof ApiError ? err.message : "Não foi possível apagar o veículo.");
            setPendingDelete(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <section>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <PageTitle>Gerir frota</PageTitle>
                <button
                    type="button"
                    className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white"
                    onClick={startCreate}
                >
                    Criar
                </button>
            </div>

            {loading && <Loading />}
            {error && <ErrorNotice message={error} onRetry={() => setReload((current) => current + 1)} />}
            {listError && <ErrorNotice message={listError} />}
            {!loading && !error && vehicles.length === 0 && <Empty>Não há veículos para gerir.</Empty>}

            {!loading && !error && vehicles.length > 0 && (
                <ul className="mt-6 space-y-3">
                    {vehicles.map((vehicle) => (
                        <li key={vehicle.id} className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="font-medium text-slate-900">
                                {vehicle.brand} {vehicle.model}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                {vehicle.plate} · {categoryLabel[vehicle.category]} · {statusLabel[vehicle.status]}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">{vehicle.dailyRate.toFixed(2)} € / dia</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    className="h-10 rounded-lg border border-slate-300 px-4 text-sm"
                                    onClick={() => startEdit(vehicle)}
                                >
                                    Editar
                                </button>
                                <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-slate-300 px-4 text-sm">
                                    Foto
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(event) => {
                                            const file = event.target.files?.[0];
                                            if (file) onPhoto(vehicle.id, file);
                                            event.target.value = "";
                                        }}
                                    />
                                </label>
                                <button
                                    type="button"
                                    className="h-10 rounded-lg border border-slate-300 px-4 text-sm"
                                    onClick={() => setPendingDelete(vehicle)}
                                >
                                    Apagar
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {!loading && !error && vehicles.length > 0 && (
                <nav className="mt-8 flex flex-wrap items-center justify-center gap-4" aria-label="Paginação">
                    <button
                        type="button"
                        className="h-10 rounded-lg border border-slate-300 px-4 text-sm disabled:opacity-50"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Anterior
                    </button>
                    <span className="text-sm text-slate-600">
                        Página {page} de {Math.max(1, totalPages)}
                    </span>
                    <button
                        type="button"
                        className="h-10 rounded-lg border border-slate-300 px-4 text-sm disabled:opacity-50"
                        disabled={page >= totalPages}
                        onClick={() => setPage(page + 1)}
                    >
                        Seguinte
                    </button>
                </nav>
            )}

            {creating && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 px-4"
                    onClick={cancelCreate}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-vehicle-title"
                        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2 id="create-vehicle-title" className="text-2xl text-stone-900">
                            Criar veículo
                        </h2>
                        <form onSubmit={onCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
                            <VehicleFields prefix="create" form={form} onChange={setForm} />
                            {formError && (
                                <div className="sm:col-span-2">
                                    <ErrorNotice message={formError} />
                                </div>
                            )}
                            <div className="flex justify-end gap-2 sm:col-span-2">
                                <button
                                    type="button"
                                    className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm disabled:opacity-60"
                                    onClick={cancelCreate}
                                    disabled={savingCreate}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white disabled:opacity-60"
                                    disabled={savingCreate}
                                >
                                    Criar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {editingId !== null && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 px-4"
                    onClick={cancelEdit}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-vehicle-title"
                        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h2 id="edit-vehicle-title" className="text-2xl text-stone-900">
                            Editar veículo
                        </h2>
                        <form onSubmit={onEdit} className="mt-4 grid gap-3 sm:grid-cols-2">
                            <VehicleFields prefix="edit" form={editForm} onChange={setEditForm} />
                            {editError && (
                                <div className="sm:col-span-2">
                                    <ErrorNotice message={editError} />
                                </div>
                            )}
                            <div className="flex justify-end gap-2 sm:col-span-2">
                                <button
                                    type="button"
                                    className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm disabled:opacity-60"
                                    onClick={cancelEdit}
                                    disabled={savingEdit}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white disabled:opacity-60"
                                    disabled={savingEdit}
                                >
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Apagar veículo"
                message={`Confirmas que queres apagar ${pendingDelete?.brand ?? ""} ${pendingDelete?.model ?? ""}?`}
                confirmLabel="Apagar"
                pending={deleting}
                onConfirm={confirmDelete}
                onCancel={() => {
                    if (!deleting) setPendingDelete(null);
                }}
            />
        </section>
    );
}