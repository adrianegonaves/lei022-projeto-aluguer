import { useOutletContext } from "react-router";
import { PageTitle } from "../components/notice/Notice";
import type { SessionContext } from "../components/layout/AppLayout";

export function AccountPage() {
  const { user } = useOutletContext<SessionContext>();

  return (
    <section>
      <PageTitle>Conta</PageTitle>
      <p className="mt-4 text-slate-600">{user?.email}</p>
      <p className="mt-1 text-sm text-slate-500">Papel: {user?.role}</p>
    </section>
  );
}