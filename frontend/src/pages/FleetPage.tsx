import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Field } from "../components/field/Field";
import { Empty, ErrorNotice, Loading, PageTitle } from "../components/notice/Notice";
import { ApiError, apiGet } from "../services/api";
import type {
  Paginated,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
} from "../types/contract";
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

type Filters = {
  brand: string;
  model: string;
  category: string;
  status: string;
};

const emptyFilters: Filters = {
  brand: "",
  model: "",
  category: "",
  status: "",
};

function filtersFromParams(params: URLSearchParams): Filters {
  return {
    brand: params.get("brand") ?? "",
    model: params.get("model") ?? "",
    category: params.get("category") ?? "",
    status: params.get("status") ?? "",
  };
}

export function FleetPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = filtersFromParams(searchParams);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [draft, setDraft] = useState<Filters>(applied);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const onFleetUpdated = useCallback((event: { vehicleId: number; status: Vehicle["status"] }) => {
    setVehicles((current) =>
      current.map((vehicle) =>
        vehicle.id === event.vehicleId ? { ...vehicle, status: event.status } : vehicle,
      ),
    );
  }, []);

  useFleetUpdates(onFleetUpdated);


  useEffect(() => {
    setDraft(filtersFromParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (applied.brand.trim()) params.set("brand", applied.brand.trim());
    if (applied.model.trim()) params.set("model", applied.model.trim());
    if (applied.category) params.set("category", applied.category);
    if (applied.status) params.set("status", applied.status);
    params.set("page", String(page));
    params.set("limit", String(LIMIT));

    setLoading(true);
    setError(null);

    apiGet<Paginated<Vehicle>>(`/api/vehicles?${params}`)
      .then((response) => {
        setVehicles(response.data);
        setTotal(response.meta.total);
        setTotalPages(response.meta.totalPages);
      })
      .catch((err: unknown) => {
        setVehicles([]);
        setTotal(0);
        setTotalPages(0);
        setError(err instanceof ApiError ? err.message : "O pedido falhou.");
      })
      .finally(() => setLoading(false));
  }, [applied.brand, applied.model, applied.category, applied.status, page, reload]);

  function writeParams(next: Filters, nextPage: number) {
    const params = new URLSearchParams();
    if (next.brand.trim()) params.set("brand", next.brand.trim());
    if (next.model.trim()) params.set("model", next.model.trim());
    if (next.category) params.set("category", next.category);
    if (next.status) params.set("status", next.status);
    if (nextPage > 1) params.set("page", String(nextPage));
    setSearchParams(params);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    writeParams(draft, 1);
  }

  function clearFilters() {
    setDraft(emptyFilters);
    writeParams(emptyFilters, 1);
  }

  return (
    <section>
      <PageTitle>Frota</PageTitle>

      <form
        onSubmit={onSearch}
        className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Field
          id="brand"
          label="Marca"
          value={draft.brand}
          onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
        />
        <Field
          id="model"
          label="Modelo"
          value={draft.model}
          onChange={(event) => setDraft({ ...draft, model: event.target.value })}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="category">Categoria</label>
          <select
            id="category"
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            className={selectClass}
          >
            <option value="">Todas</option>
            <option value="ECONOMY">Económico</option>
            <option value="COMPACT">Compacto</option>
            <option value="SUV">SUV</option>
            <option value="VAN">Carrinha</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="status">Estado</label>
          <select
            id="status"
            value={draft.status}
            onChange={(event) => setDraft({ ...draft, status: event.target.value })}
            className={selectClass}
          >
            <option value="">Todos</option>
            <option value="AVAILABLE">Disponível</option>
            <option value="RENTED">Alugado</option>
            <option value="MAINTENANCE">Manutenção</option>
          </select>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white"
          >
            Buscar
          </button>
          <button
            type="button"
            className="h-10 rounded-lg border border-slate-300 px-4 text-sm"
            onClick={clearFilters}
          >
            Limpar
          </button>
        </div>
      </form>

      {loading && <Loading />}
      {error && (
        <ErrorNotice message={error} onRetry={() => setReload((current) => current + 1)} />
      )}
      {!loading && !error && vehicles.length === 0 && (
        <Empty>Não há veículos para mostrar.</Empty>
      )}

      {!loading && !error && vehicles.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle) => (
            <article
              key={vehicle.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              {vehicle.photoUrl ? (
                <img
                  src={vehicle.photoUrl}
                  alt={`${vehicle.brand} ${vehicle.model}`}
                  className="mb-3 h-36 w-full rounded-lg object-cover"
                />
              ) : (
                <div className="mb-3 flex h-36 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">
                  Sem foto
                </div>
              )}
              <h2 className="text-lg font-semibold text-slate-900">
                {vehicle.brand} {vehicle.model}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{vehicle.plate}</p>
              <p className="mt-1 text-sm text-slate-600">
                {categoryLabel[vehicle.category]} · {statusLabel[vehicle.status]}
              </p>
              <p className="mt-2 text-sm font-medium text-slate-900">
                {vehicle.dailyRate.toFixed(2)} € / dia
              </p>
              <Link
                to={`/veiculos/${vehicle.id}`}
                className="mt-4 inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm text-white"
              >
                Ver detalhe
              </Link>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && total > 0 && (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-4" aria-label="Paginação">
          <button
            type="button"
            className="h-10 rounded-lg border border-slate-300 px-4 text-sm disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => writeParams(applied, page - 1)}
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
            onClick={() => writeParams(applied, page + 1)}
          >
            Seguinte
          </button>
        </nav>
      )}
    </section>
  );
}