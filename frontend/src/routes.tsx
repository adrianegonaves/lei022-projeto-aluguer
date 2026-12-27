import { createBrowserRouter } from "react-router";
import { AppLayout } from "./components/layout/AppLayout";
import { AccountPage } from "./pages/AccountPage";
import { AdminFleetPage } from "./pages/AdminFleetPage";
import { FleetPage } from "./pages/FleetPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RentalsPage } from "./pages/RentalsPage";
import { VehiclePage } from "./pages/VehiclePage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <FleetPage /> },
      { path: "veiculos/:id", element: <VehiclePage /> },
      { path: "alugueres", element: <RentalsPage /> },
      { path: "admin/frota", element: <AdminFleetPage /> },
      { path: "entrar", element: <LoginPage /> },
      { path: "conta", element: <AccountPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);