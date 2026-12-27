import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ConfirmDialog } from "../components/confirmDialog/ConfirmDialog";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import { ApiError, apiGet, apiPost } from "../services/api";
import type { Paginated, Rental } from "../types/contract";

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("pt-PT");
}

export function RentalsPage() {
    const [rentals, setRentals] = useState<Rental[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reload, setReload] = useState(0);
    const [pendingId, setPendingId] = useState<number | null>(null);
    const [returning, setReturning] = useState(false);
    const [returnError, setReturnError] = useState("");

    useEffect(() => {
        setLoading(true);
        setError(null);

        apiGet<Paginated<Rental>>("/api/rentals?page=1&limit=10")
            .then((response) => setRentals(response.data))
            .catch((err: unknown) => {
                setRentals([]);
                setError(err instanceof ApiError ? err.message : "O pedido falhou.");
            })
            .finally(() => setLoading(false));
    }, [reload]);

    async function confirmReturn() {
        if (pendingId === null) return;

        setReturning(true);
        setReturnError("");
        try {
            await apiPost(`/api/rentals/${pendingId}/return`, {});
            setPendingId(null);
            setReload((current) => current + 1);
        } catch (err) {
            setReturnError(err instanceof ApiError ? err.message : "Não foi possível devolver o veículo.");
        } finally {
            setReturning(false);
        }
    }

    return (
        <section>
            <PageTitle>Os meus alugueres</PageTitle>

            {loading && <Loading />}
            {error && (
                <ErrorNotice message={error} onRetry={() => setReload((current) => current + 1)} />
            )}
            {returnError && <ErrorNotice message={returnError} />}
            {!loading && !error && rentals.length === 0 && (
                <Empty>Ainda não tens alugueres.</Empty>
            )}

            {!loading && !error && rentals.length > 0 && (
                <ul className="mt-6 space-y-3">
                    {rentals.map((rental) => (
                        <li
                            key={rental.id}
                            className="rounded-xl border border-slate-200 bg-white p-4"
                        >
                            <p className="font-medium text-slate-900">
                                <Link to={`/veiculos/${rental.vehicleId}`} className="text-blue-700">
                                    Veículo #{rental.vehicleId}
                                </Link>
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                {formatDate(rental.startDate)} → {formatDate(rental.endDate)}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                {rental.totalPrice.toFixed(2)} € · {rental.status === "ACTIVE" ? "Ativo" : "Concluído"}
                            </p>
                            {rental.status === "ACTIVE" && (
                                <button
                                    type="button"
                                    className="mt-3 h-10 rounded-lg border border-slate-300 px-4 text-sm"
                                    onClick={() => {
                                        setReturnError("");
                                        setPendingId(rental.id);
                                    }}
                                >
                                    Devolver
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={pendingId !== null}
                title="Devolver veículo"
                message="Confirmas a devolução deste aluguer?"
                confirmLabel="Devolver"
                pending={returning}
                onConfirm={confirmReturn}
                onCancel={() => {
                    if (!returning) setPendingId(null);
                }}
            />
        </section>
    );
}