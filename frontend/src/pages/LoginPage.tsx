import { useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { Field } from "../components/field/Field";
import { ErrorNotice, PageTitle } from "../components/notice/Notice";
import type { SessionContext } from "../components/layout/AppLayout";
import { ApiError, apiPost } from "../services/api";
import { saveSession } from "../services/session";
import type { AuthResponse } from "../types/contract";

export function LoginPage() {
    const navigate = useNavigate();
    const { setUser } = useOutletContext<SessionContext>();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        setError("");

        if (password.length < 8 || password.length > 72) {
            setError("A password deve ter entre 8 e 72 caracteres.");
            return;
        }

        setSending(true);
        try {
            const result = await apiPost<AuthResponse>("/api/auth/login", {
                email: email.trim(),
                password,
            });
            saveSession(result.token, result.user);
            setUser(result.user);
            navigate("/");
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Não foi possível entrar.");
        } finally {
            setSending(false);
        }
    }

    return (
        <section className="max-w-md">
            <PageTitle>Entrar</PageTitle>
            <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                <Field id="email" label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                <Field
                    id="password"
                    label="Password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />
                {error && <ErrorNotice message={error} />}
                <button
                    type="submit"
                    disabled={sending}
                    className="h-10 rounded-lg bg-blue-600 px-4 text-sm text-white disabled:opacity-60"
                >
                    {sending ? "A entrar…" : "Entrar"}
                </button>
            </form>
            <p className="mt-4 text-sm text-slate-600">
                Ainda não tens conta?{" "}
                <Link to="/registo" className="font-medium text-blue-700">
                    Criar conta
                </Link>
            </p>
        </section>
    );
}