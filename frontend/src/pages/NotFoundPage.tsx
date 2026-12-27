import { Empty, PageTitle } from "@/components/notice/Notice";

export function NotFoundPage() {
    return (
        <section>
            <PageTitle>Página não encontrada</PageTitle>
            <Empty actionLabel="Voltar à frota" actionTo="/">
                Este endereço não existe.
            </Empty>
        </section>
    );

}
