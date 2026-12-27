import type { Paginated, Rental, Vehicle } from "../types/contract";
import rentalsMock from "./rentals.json";
import vehiclesMock from "./vehicles.json";

const vehicles = vehiclesMock as Paginated<Vehicle>;
const rentals = rentalsMock as Paginated<Rental>;

function notFound(detail: string): never {
  throw Object.assign(new Error(detail), {
    status: 404,
    title: "Not Found",
    detail,
  });
}

export async function mockRequest<T>(method: string, path: string): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 200));

  const url = new URL(path, "http://localhost");
  const pathname = url.pathname;

  if (method === "GET" && pathname === "/api/health") {
    return { status: "ok" } as T;
  }

  if (method === "GET" && pathname === "/api/vehicles") {
    return vehicles as T;
  }

  const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
  if (method === "GET" && vehicleMatch) {
    const vehicle = vehicles.data.find((item) => item.id === Number(vehicleMatch[1]));
    if (!vehicle) notFound("Veículo não encontrado.");
    return vehicle as T;
  }

  if (method === "GET" && pathname === "/api/rentals") {
    return rentals as T;
  }

  notFound("Rota mock não encontrada.");
}