import { Outlet } from "react-router";
import { AppNav } from "../appNav/AppNav";

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <AppNav />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}