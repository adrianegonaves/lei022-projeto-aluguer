import { useState } from "react";
import { Outlet } from "react-router";
import { getUser } from "../../services/session";
import type { User } from "../../types/contract";
import { AppNav } from "../appNav/AppNav";
import { AppFooter } from "../appFooter/AppFooter";

export type SessionContext = {
  user: User | null;
  setUser: (user: User | null) => void;
};

export function AppLayout() {
  const [user, setUser] = useState<User | null>(() => getUser());

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <AppNav user={user} onLogout={() => setUser(null)} />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8">
        <Outlet context={{ user, setUser } satisfies SessionContext} />
      </main>
      <AppFooter user={user} />
    </div>
  );
}