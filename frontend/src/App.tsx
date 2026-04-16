import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";
import { StoreDetailPage } from "./pages/stores/StoreDetailPage";
import { ImportPage } from "./pages/imports/ImportPage";
import { ImportsListPage } from "./pages/imports/ImportsListPage";
import { ImportDetailPage } from "./pages/imports/ImportDetailPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/stores/:storeId" element={<StoreDetailPage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="/imports/history" element={<ImportsListPage />} />
        <Route path="/imports/:importId" element={<ImportDetailPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
