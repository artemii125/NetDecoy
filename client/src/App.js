import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.js";
import ProtectedRoute from "./components/ProtectedRoute.js";
import AuditPage from "./pages/AuditPage.js";
import AttemptDetail from "./pages/AttemptDetail.js";
import AttemptsPage from "./pages/AttemptsPage.js";
import Dashboard from "./pages/Dashboard.js";
import AlertDetail from "./pages/AlertDetail.js";
import AlertsPage from "./pages/AlertsPage.js";
import LoginPage from "./pages/LoginPage.js";
import RegisterPage from "./pages/RegisterPage.js";
import RulesPage from "./pages/RulesPage.js";
import ServiceDetail from "./pages/ServiceDetail.js";
import ServiceForm from "./pages/ServiceForm.js";
import ServicesPage from "./pages/ServicesPage.js";
import UsersPage from "./pages/UsersPage.js";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/new" element={<ServiceForm />} />
        <Route path="services/:id" element={<ServiceDetail />} />
        <Route path="services/:id/edit" element={<ServiceForm />} />
        <Route path="attempts" element={<AttemptsPage />} />
        <Route path="attempts/:id" element={<AttemptDetail />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="alerts/:id" element={<AlertDetail />} />
        <Route path="rules" element={<RulesPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="audit" element={<AuditPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
