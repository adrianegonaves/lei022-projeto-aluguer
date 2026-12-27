import { useEffect, useState } from "react";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import { ApiError, apiGet } from "../services/api";
import type { Paginated, Vehicle } from "../types/contract";

export function FleetPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<Paginated<Vehicle>>("/api/vehicles")
      .then((response) => setVehicles(response.data))
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "O pedido falhou.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <PageTitle>Frota</PageTitle>
      {loading && <Loading />}
      {error && <ErrorNotice message={error} />}
      {!loading && !error && vehicles.length === 0 && (
        <Empty>Não há veículos para mostrar.</Empty>
      )}
      {!loading && !error && vehicles.length > 0 && (
        <p className="mt-6 text-slate-600">
          {vehicles.length} veículos carregados
          {import.meta.env.VITE_USE_MOCKS === "true" ? " dos mocks." : " da API."}
        </p>
      )}
    </section>
  );
}