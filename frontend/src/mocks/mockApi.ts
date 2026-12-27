import rentalsMock from "./rentals.json";
import vehiclesMock from "./vehicles.json";
import { getToken, getUser } from "../services/session";
import type { Paginated, Rental, Role, User, Vehicle } from "../types/contract";

const vehicles = vehiclesMock as Paginated<Vehicle>;
const rentals = rentalsMock as Paginated<Rental>;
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
        return rentals as T;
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