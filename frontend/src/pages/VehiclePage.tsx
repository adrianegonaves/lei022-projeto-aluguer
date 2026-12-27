import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import { ApiError, apiGet } from "../services/api";
import type { Vehicle, VehicleCategory, VehicleStatus } from "../types/contract";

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

export function VehiclePage() {
    const { id } = useParams();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [reload, setReload] = useState(0);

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
        </section>
    );
}