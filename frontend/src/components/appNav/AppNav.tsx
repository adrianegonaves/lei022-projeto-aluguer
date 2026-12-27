import { NavLink } from "react-router";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? "text-sm font-medium text-blue-700"
    : "text-sm text-slate-600 hover:text-slate-900";

export function AppNav() {
  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
      <NavLink to="/" className="text-lg font-semibold text-slate-900">
        Aluguer de carros
      </NavLink>
      <nav className="flex flex-wrap items-center gap-4">
        <NavLink to="/" end className={linkClass}>
          Frota
        </NavLink>
        <NavLink to="/alugueres" className={linkClass}>
          Alugueres
        </NavLink>
        <NavLink to="/admin/frota" className={linkClass}>
          Gerir frota
        </NavLink>
        <NavLink to="/conta" className={linkClass}>
          Conta
        </NavLink>
        <NavLink
          to="/entrar"
          className="inline-flex h-8 items-center rounded-lg bg-blue-600 px-3 text-sm text-white"
        >
          Entrar
        </NavLink>
      </nav>
    </div>
  );
}