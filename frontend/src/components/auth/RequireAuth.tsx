import { Navigate, Outlet, useOutletContext } from "react-router";
import { getUser } from "../../services/session";
import type { SessionContext } from "../layout/AppLayout";
import type { Role } from "../../types/contract";

export function RequireAuth({ role }: { role?: Role }) {
  const context = useOutletContext<SessionContext>();
  const user = context?.user ?? getUser();

  if (!user) return <Navigate to="/entrar" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return <Outlet context={context} />;
}