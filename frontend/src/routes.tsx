import { createBrowserRouter } from "react-router";
import { RequireAuth } from "./components/auth/RequireAuth";
import { AppLayout } from "./components/layout/AppLayout";
import { AccountPage } from "./pages/AccountPage";
import { AdminFleetPage } from "./pages/AdminFleetPage";
import { FleetPage } from "./pages/FleetPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RentalsPage } from "./pages/RentalsPage";
import { VehiclePage } from "./pages/VehiclePage";
import { RegisterPage } from "./pages/RegisterPage";

export const router = createBrowserRouter([
    {
        path: "/",
        element: <AppLayout />,
        children: [
            { index: true, element: <FleetPage /> },
            { path: "veiculos/:id", element: <VehiclePage /> },
            { path: "entrar", element: <LoginPage /> },
            {
                element: <RequireAuth />,
                children: [
                    { path: "alugueres", element: <RentalsPage /> },
                    { path: "conta", element: <AccountPage /> },
                ],
            },
            {
                element: <RequireAuth role="ADMIN" />,
                children: [{ path: "admin/frota", element: <AdminFleetPage /> }],
            },
            { path: "registo", element: <RegisterPage /> },
            { path: "*", element: <NotFoundPage /> }

        ],
    },
]);