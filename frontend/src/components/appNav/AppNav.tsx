import { NavLink, useNavigate } from "react-router";
import { apiPost } from "../../services/api";
import { clearSession } from "../../services/session";
import type { User } from "../../types/contract";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? "text-sm font-medium text-blue-700"
    : "text-sm text-slate-600 hover:text-slate-900";

export function AppNav({
  user,
  onLogout,
}: {
  user: User | null;
  onLogout: () => void;
}) {
  const navigate = useNavigate();

  async function logout() {
    try {
      await apiPost("/api/auth/logout", {});
    } catch {
    } finally {
      clearSession();
      onLogout();
      navigate("/entrar");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
      <NavLink to="/" className="text-lg font-semibold text-slate-900">
        Aluguer de carros
      </NavLink>
      <nav className="flex flex-wrap items-center gap-4">
        <NavLink to="/" end className={linkClass}>
          Frota
        </NavLink>
        {user && (
          <NavLink to="/alugueres" className={linkClass}>
            Alugueres
          </NavLink>
        )}
        {user?.role === "ADMIN" && (
          <NavLink to="/admin/frota" className={linkClass}>
            Gerir frota
          </NavLink>
        )}
        {user && (
          <NavLink to="/conta" className={linkClass}>
            Conta
          </NavLink>
        )}
        {user ? (
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-lg border border-slate-300 px-3 text-sm"
            onClick={logout}
          >
            Sair
          </button>
        ) : (
          <NavLink
            to="/entrar"
            className="inline-flex h-8 items-center rounded-lg bg-blue-600 px-3 text-sm text-white"
          >
            Iniciar sessão
          </NavLink>
        )}
      </nav>
    </div>
  );
}