import type { FleetUpdatedEvent, VehicleStatus } from "../types/contract";

const CHANNEL = "rentacar.fleet";
const listeners = new Set<(event: FleetUpdatedEvent) => void>();
const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);

channel?.addEventListener("message", (message: MessageEvent<FleetUpdatedEvent>) => {
    if (message.data?.type === "fleet:updated") {
        listeners.forEach((listener) => listener(message.data));
    }
});

export function emitFleetUpdated(vehicleId: number, status: VehicleStatus) {
    const event: FleetUpdatedEvent = {
        type: "fleet:updated",
        vehicleId,
        status,
        at: new Date().toISOString(),
    };
    listeners.forEach((listener) => listener(event));
    channel?.postMessage(event);
}

export function subscribeFleetChannel(listener: (event: FleetUpdatedEvent) => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}