import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { CredentialsPage } from "./pages/CredentialsPage";
import { HistoryPage } from "./pages/HistoryPage";
import { HomePage } from "./pages/HomePage";
import { QueuePage } from "./pages/QueuePage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="fila" element={<QueuePage />} />
        <Route path="historico" element={<HistoryPage />} />
        <Route path="credenciais" element={<CredentialsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
