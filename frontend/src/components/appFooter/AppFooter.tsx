import { Link } from "react-router";
import type { User } from "../../types/contract";

export function AppFooter({ user }: { user: User | null }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <Link to="/" className="text-lg font-semibold text-slate-900">
            Aluguer de carros
          </Link>
          <p className="mt-2 text-sm text-slate-600">
            Consulta a frota, aluga um carro e acompanha os teus alugueres.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
          <Link to="/" className="hover:text-blue-700">
            Frota
          </Link>
          {user && (
            <Link to="/alugueres" className="hover:text-blue-700">
              Alugueres
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Link to="/admin/frota" className="hover:text-blue-700">
              Gerir frota
            </Link>
          )}
          <Link to={user ? "/conta" : "/entrar"} className="hover:text-blue-700">
            {user ? "Conta" : "Entrar"}
          </Link>
        </nav>
      </div>
    </footer>
  );
}