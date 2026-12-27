import rentalsMock from "./rentals.json";
import vehiclesMock from "./vehicles.json";
import { getToken, getUser } from "../services/session";
import type { Paginated, Rental, Role, User, Vehicle } from "../types/contract";

const vehicles = structuredClone(vehiclesMock) as Paginated<Vehicle>;
const rentals = structuredClone(rentalsMock) as Paginated<Rental>;
const users: Array<User & { password: string }> = [
    { id: 1, email: "admin@rentacar.pt", password: "Admin123!", role: "ADMIN", createdAt: "2026-12-26T10:00:00.000Z" },
    { id: 2, email: "alice@rentacar.pt", password: "UserA123!", role: "USER", createdAt: "2026-12-26T10:00:00.000Z" },
    { id: 3, email: "bruno@rentacar.pt", password: "UserB123!", role: "USER", createdAt: "2026-12-26T10:00:00.000Z" },
];

function fail(status: number, title: string, detail: string): never {
    throw Object.assign(new Error(detail), { status, title, detail });
}

function publicUser(user: User & { password: string }): User {
    return { id: user.id, email: user.email, role: user.role, createdAt: user.createdAt };
}


function notFound(detail: string): never {
    throw Object.assign(new Error(detail), {
        status: 404,
        title: "Not Found",
        detail,
    });
}

function requireUser() {
    const user = getUser();
    if (!getToken() || !user) fail(401, "Unauthorized", "Sessão inválida.");
    return user;
}

export async function mockRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, 200));

    const url = new URL(path, "http://localhost");
    const pathname = url.pathname;

    if (method === "GET" && pathname === "/api/health") {
        return { status: "ok" } as T;
    }

    if (method === "GET" && pathname === "/api/vehicles") {
        const brand = url.searchParams.get("brand")?.trim().toLowerCase() ?? "";
        const model = url.searchParams.get("model")?.trim().toLowerCase() ?? "";
        const category = url.searchParams.get("category")?.trim() ?? "";
        const status = url.searchParams.get("status")?.trim() ?? "";
        const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "10") || 10));

        const filtered = vehicles.data.filter((item) => {
            if (brand && !item.brand.toLowerCase().includes(brand)) return false;
            if (model && !item.model.toLowerCase().includes(model)) return false;
            if (category && item.category !== category) return false;
            if (status && item.status !== status) return false;
            return true;
        });

        const total = filtered.length;
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        const start = (page - 1) * limit;

        return {
            data: filtered.slice(start, start + limit),
            meta: { total, page, limit, totalPages },
        } as T;
    }

    const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
    if (method === "GET" && vehicleMatch) {
        const vehicle = vehicles.data.find((item) => item.id === Number(vehicleMatch[1]));
        if (!vehicle) notFound("Veículo não encontrado.");
        return vehicle as T;
    }

    if (method === "GET" && pathname === "/api/rentals") {
        const user = requireUser();
        const status = url.searchParams.get("status")?.trim() ?? "";
        const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "10") || 10));

        const filtered = rentals.data.filter((item) => {
            if (user.role !== "ADMIN" && item.userId !== user.id) return false;
            if (status && item.status !== status) return false;
            return true;
        });

        const total = filtered.length;
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        const start = (page - 1) * limit;

        return {
            data: filtered.slice(start, start + limit),
            meta: { total, page, limit, totalPages },
        } as T;
    }

    const rentMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/rentals$/);
    if (method === "POST" && rentMatch) {
        const user = requireUser();
        const vehicle = vehicles.data.find((item) => item.id === Number(rentMatch[1]));
        if (!vehicle) notFound("Veículo não encontrado.");

        const payload = body as { startDate?: string; endDate?: string };
        const startDate = payload.startDate ?? "";
        const endDate = payload.endDate ?? "";
        const start = new Date(startDate).getTime();
        const end = new Date(endDate).getTime();

        if (!startDate || !endDate || Number.isNaN(start) || Number.isNaN(end) || end <= start) {
            fail(400, "Bad Request", "A data de fim tem de ser posterior à data de início.");
        }
        if (vehicle.status !== "AVAILABLE" || rentals.data.some((item) => item.vehicleId === vehicle.id && item.status === "ACTIVE")) {
            fail(409, "Conflict", "Este veículo já tem um aluguer ativo.");
        }

        const days = Math.max(1, Math.ceil((end - start) / 86_400_000));
        const rental: Rental = {
            id: Math.max(0, ...rentals.data.map((item) => item.id)) + 1,
            vehicleId: vehicle.id,
            userId: user.id,
            startDate,
            endDate,
            returnedAt: null,
            totalPrice: days * vehicle.dailyRate,
            status: "ACTIVE",
            createdAt: new Date().toISOString(),
        };

        rentals.data.push(rental);
        vehicle.status = "RENTED";
        return rental as T;
    }

    const returnMatch = pathname.match(/^\/api\/rentals\/(\d+)\/return$/);
    if (method === "POST" && returnMatch) {
        const user = requireUser();
        const rental = rentals.data.find((item) => item.id === Number(returnMatch[1]));
        if (!rental) notFound("Aluguer não encontrado.");
        if (user.role !== "ADMIN" && rental.userId !== user.id) notFound("Aluguer não encontrado.");
        if (rental.status === "COMPLETED") fail(409, "Conflict", "Este aluguer já foi devolvido.");

        rental.status = "COMPLETED";
        rental.returnedAt = new Date().toISOString();

        const vehicle = vehicles.data.find((item) => item.id === rental.vehicleId);
        if (vehicle && vehicle.status !== "MAINTENANCE") vehicle.status = "AVAILABLE";

        return rental as T;
    }
    if (method === "POST" && pathname === "/api/auth/login") {
        const payload = body as { email?: string; password?: string };
        const user = users.find((item) => item.email === payload.email && item.password === payload.password);
        if (!user) fail(401, "Unauthorized", "Credenciais inválidas.");
        return { token: `mock-${user.id}`, user: publicUser(user) } as T;
    }
    if (method === "POST" && pathname === "/api/auth/register") {
        const payload = body as { email?: string; password?: string };
        const email = payload.email?.trim() ?? "";
        const password = payload.password ?? "";
        if (!email || password.length < 8 || password.length > 72) {
            fail(400, "Bad Request", "Email e password (8-72 caracteres) são obrigatórios.");
        }
        if (users.some((item) => item.email === email)) {
            fail(409, "Conflict", "Este email já está registado.");
        }
        const user = {
            id: users.length + 1,
            email,
            password,
            role: "USER" as Role,
            createdAt: new Date().toISOString(),
        };
        users.push(user);
        return { token: `mock-${user.id}`, user: publicUser(user) } as T;
    }
    if (method === "GET" && pathname === "/api/auth/me") {
        const user = getUser();
        if (!getToken() || !user) fail(401, "Unauthorized", "Sessão inválida.");
        return user as T;
    }
    if (method === "POST" && pathname === "/api/auth/logout") {
        return { message: "Sessão terminada." } as T;
    }
    notFound("Rota mock não encontrada.");
}

