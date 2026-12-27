import { useEffect } from "react";
import { connectFleetSocket } from "../services/fleetSocket";
import type { FleetUpdatedEvent } from "../types/contract";

export function useFleetUpdates(onUpdate: (event: FleetUpdatedEvent) => void) {
  useEffect(() => {
    return connectFleetSocket(onUpdate);
  }, [onUpdate]);
}