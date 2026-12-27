import { subscribeFleetChannel } from "../mocks/fleetChannel";
import type { FleetUpdatedEvent } from "../types/contract";

const useMocks = import.meta.env.VITE_USE_MOCKS === "true";
const wsUrl = import.meta.env.VITE_WS_URL;

function isFleetUpdated(value: unknown): value is FleetUpdatedEvent {
    if (!value || typeof value !== "object") return false;
    const event = value as FleetUpdatedEvent;
    return (
        event.type === "fleet:updated" &&
        typeof event.vehicleId === "number" &&
        (event.status === "AVAILABLE" || event.status === "RENTED" || event.status === "MAINTENANCE")
    );
}

export function connectFleetSocket(onUpdate: (event: FleetUpdatedEvent) => void) {
    if (useMocks) {
        return subscribeFleetChannel(onUpdate);
    }

    let closed = false;
    let socket: WebSocket | null = null;

    try {
        socket = new WebSocket(wsUrl);
    } catch {
        return () => undefined;
    }

    socket.addEventListener("open", () => {
        socket?.send(JSON.stringify({ type: "fleet:subscribe" }));
    });

    socket.addEventListener("message", (message) => {
        try {
            const data = JSON.parse(String(message.data)) as unknown;
            if (isFleetUpdated(data)) onUpdate(data);
        } catch {
            // mensagem inválida: a página continua
        }
    });

    socket.addEventListener("error", () => undefined);
    socket.addEventListener("close", () => {
        if (!closed) socket = null;
    });

    return () => {
        closed = true;
        socket?.close();
    };
}