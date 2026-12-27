import { readFile, writeFile } from "node:fs/promises";

const apiUrl = process.env.API_URL;
const graphqlUrl = process.env.GRAPHQL_URL;
const sessionFile = new URL("../.session.json", import.meta.url);

export class CliError extends Error {
  constructor(message) {
    super(message);
    this.name = "CliError";
  }
}

async function readSession() {
  try {
    return JSON.parse(await readFile(sessionFile, "utf8"));
  } catch {
    return null;
  }
}

export async function saveSession(token, user) {
  await writeFile(sessionFile, JSON.stringify({ token, user }, null, 2));
}

async function request(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    throw new CliError("Não foi possível ligar à API.");
  }
}

async function readBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function failFromResponse(response, body) {
  if (response.status === 401) {
    throw new CliError(body?.detail ?? "Sessão inválida ou credenciais erradas.");
  }
  if (response.status === 409) {
    throw new CliError(body?.detail ?? "O pedido entrou em conflito.");
  }
  throw new CliError(body?.detail ?? `O pedido falhou (${response.status}).`);
}

export async function login(email, password) {
  const response = await request(`${apiUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await readBody(response);
  if (!response.ok) failFromResponse(response, body);
  await saveSession(body.token, body.user);
  return body.user;
}

export async function listVehicles() {
  const response = await request(graphqlUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query {
        vehicles {
          id brand model plate dailyRate status
        }
      }`,
    }),
  });
  const body = await readBody(response);
  if (!response.ok) failFromResponse(response, body);
  if (body?.errors?.length) {
    throw new CliError(body.errors[0].message ?? "O GraphQL falhou.");
  }
  return body?.data?.vehicles ?? [];
}

export async function rentVehicle(vehicleId, startDate, endDate) {
  const session = await readSession();
  if (!session?.token) {
    throw new CliError("Faz login antes de alugar.");
  }

  const response = await request(`${apiUrl}/api/vehicles/${vehicleId}/rentals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({
      startDate: new Date(`${startDate}T10:00:00.000Z`).toISOString(),
      endDate: new Date(`${endDate}T10:00:00.000Z`).toISOString(),
    }),
  });
  const body = await readBody(response);
  if (!response.ok) failFromResponse(response, body);
  return body;
}