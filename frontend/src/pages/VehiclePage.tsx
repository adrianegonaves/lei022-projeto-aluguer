import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { Field } from "../components/field/Field";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import type { SessionContext } from "../components/layout/AppLayout";
import { ApiError, apiGet, apiPost } from "../services/api";
import type { Rental, Vehicle, VehicleCategory, VehicleStatus } from "../types/contract";
import { useFleetUpdates } from "../hooks/useFleetUpdates";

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

function toIsoDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function addDays(isoDate: string, days: number) {
    const [year, month, day] = isoDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() + days);
    return toIsoDate(date);
}

const today = () => toIsoDate(new Date());

export function VehiclePage() {
    const { id } = useParams();
    const { user } = useOutletContext<SessionContext>();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [reload, setReload] = useState(0);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [rentError, setRentError] = useState("");
    const [rentSuccess, setRentSuccess] = useState("");
    const [sending, setSending] = useState(false);

    const onFleetUpdated = useCallback((event: { vehicleId: number; status: Vehicle["status"] }) => {
        setVehicle((current) =>
            current && current.id === event.vehicleId ? { ...current, status: event.status } : current,
        );
    }, []);

    useFleetUpdates(onFleetUpdated);

    useEffect(() => {
        if (!id) return;

        setLoading(true);
        setError(null);
        setNotFound(false);

        apiGet<Vehicle>(`/api/vehicles/${id}`)
            .then((data) => setVehicle(data))
            .catch((err: unknown) => {
                setVehicle(null);
                if (err instanceof ApiError && err.status === 404) {
                    setNotFound(true);
                    setError("Veículo não encontrado.");
                    return;
                }
                setError(err instanceof ApiError ? err.message : "O pedido falhou.");
            })
            .finally(() => setLoading(false));
    }, [id, reload]);

    async function onRent(event: FormEvent) {
        event.preventDefault();
        if (!vehicle) return;

        setRentError("");
        setRentSuccess("");

        if (!startDate || !endDate) {
            setRentError("Indica a data de início e a data de fim.");
            return;
        }
        if (startDate < today()) {
            setRentError("A data de início tem de ser hoje ou um dia seguinte.");
            return;
        }
        if (endDate <= startDate) {
            setRentError("A data de fim tem de ser posterior à data de início.");
            return;
        }

        setSending(true);
        try {
            await apiPost<Rental>(`/api/vehicles/${vehicle.id}/rentals`, {
                startDate: new Date(`${startDate}T10:00:00.000Z`).toISOString(),
                endDate: new Date(`${endDate}T10:00:00.000Z`).toISOString(),
            });
            setRentSuccess("Aluguer criado.");
            setReload((current) => current + 1);
        } catch (err) {
            setRentError(err instanceof ApiError ? err.message : "Não foi possível criar o aluguer.");
        } finally {
            setSending(false);
        }
    }

    if (loading) {
        return (
            <section>
                <PageTitle>Detalhe do veículo</PageTitle>
                <Loading />
            </section>
        );
    }

    if (notFound) {
        return (
            <section>
                <PageTitle>Veículo não encontrado</PageTitle>
                <Empty actionLabel="Voltar à frota" actionTo="/">
                    Veículo não encontrado.
                </Empty>
            </section>
        );
    }

    if (error || !vehicle) {
        return (
            <section>
                <PageTitle>Detalhe do veículo</PageTitle>
                <ErrorNotice
                    message={error ?? "O pedido falhou."}
                    onRetry={() => setReload((current) => current + 1)}
                />
                <p className="mt-6">
                    <Link to="/" className="text-sm font-medium text-blue-700">
                        Voltar à frota
                    </Link>
                </p>
            </section>
        );
    }

    return (
        <section>
            <Link to="/" className="text-sm font-medium text-blue-700">
                Voltar à frota
            </Link>

            <div className="mt-4">
                <PageTitle>
                    {vehicle.brand} {vehicle.model}
                </PageTitle>
            </div>

            {vehicle.photoUrl ? (
                <img
                    src={vehicle.photoUrl}
                    alt={`${vehicle.brand} ${vehicle.model}`}
                    className="mt-6 h-56 w-full max-w-xl rounded-xl object-cover"
                />
            ) : (
                <div className="mt-6 flex h-56 w-full max-w-xl items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
                    Sem foto
                </div>
            )}

            <dl className="mt-6 grid max-w-xl gap-3 sm:grid-cols-2">
                <div>
                    <dt className="text-sm text-slate-500">Matrícula</dt>
                    <dd className="font-medium text-slate-900">{vehicle.plate}</dd>
                </div>
                <div>
                    <dt className="text-sm text-slate-500">Ano</dt>
                    <dd className="font-medium text-slate-900">{vehicle.year}</dd>
                </div>
                <div>
                    <dt className="text-sm text-slate-500">Categoria</dt>
                    <dd className="font-medium text-slate-900">{categoryLabel[vehicle.category]}</dd>
                </div>
                <div>
                    <dt className="text-sm text-slate-500">Estado</dt>
                    <dd className="font-medium text-slate-900">{statusLabel[vehicle.status]}</dd>
                </div>
                <div>
                    <dt className="text-sm text-slate-500">Preço por dia</dt>
                    <dd className="font-medium text-slate-900">{vehicle.dailyRate.toFixed(2)} € / dia</dd>
                </div>
            </dl>

            <div className="mt-8 max-w-md">
                {!user && (
                    <p className="text-slate-600">
                        Entra para alugar este veículo.{" "}
                        <Link to="/entrar" className="font-medium text-blue-700">
                            Entrar
                        </Link>
                    </p>
                )}

                {user && vehicle.status !== "AVAILABLE" && !rentSuccess && (
                    <p className="text-slate-600">Este veículo não está disponível para aluguer.</p>
                )}

                {user && vehicle.status === "AVAILABLE" && (
                    <form onSubmit={onRent} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                        <h2 className="text-lg font-semibold text-slate-900">Alugar</h2>
                        <Field
                            id="startDate"
                            label="Data de início"
                            type="date"
                            min={today()}
                            value={startDate}
                            onChange={(event) => {
                                const nextStart = event.target.value;
                                setStartDate(nextStart);
                                if (endDate && endDate <= nextStart) setEndDate("");
                            }}
                        />
                        <Field
                            id="endDate"
                            label="Data de fim"
                            type="date"
                            min={startDate ? addDays(startDate, 1) : addDays(today(), 1)}
                            value={endDate}
                            onChange={(event) => setEndDate(event.target.value)}
                        />
                        {rentError && <ErrorNotice message={rentError} />}
                        <button
                            type="submit"
                            disabled={sending}
                            className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white disabled:opacity-60"
                        >
                            {sending ? "A alugar…" : "Alugar"}
                        </button>
                    </form>
                )}

                {rentSuccess && (
                    <p className="mt-4 text-slate-600">
                        {rentSuccess}{" "}
                        <Link to="/alugueres" className="font-medium text-blue-700">
                            Ver os meus alugueres
                        </Link>
                    </p>
                )}
                {rentError && vehicle.status !== "AVAILABLE" && <ErrorNotice message={rentError} />}
            </div>
        </section>
    );
}