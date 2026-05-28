import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.js";
import ProtectedRoute from "./components/ProtectedRoute.js";
import AuditPage from "./pages/AuditPage.js";
import Dashboard from "./pages/Dashboard.js";
import EventDetail from "./pages/EventDetail.js";
import EventForm from "./pages/EventForm.js";
import EventsPage from "./pages/EventsPage.js";
import IncidentDetail from "./pages/IncidentDetail.js";
import IncidentForm from "./pages/IncidentForm.js";
import IncidentsPage from "./pages/IncidentsPage.js";
import LoginPage from "./pages/LoginPage.js";
import PersonnelPage from "./pages/PersonnelPage.js";
import RegisterPage from "./pages/RegisterPage.js";
import ZonesPage from "./pages/ZonesPage.js";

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
        <Route path="events" element={<EventsPage />} />
        <Route path="events/new" element={<EventForm />} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="events/:id/edit" element={<EventForm />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="incidents/new" element={<IncidentForm />} />
        <Route path="incidents/:id" element={<IncidentDetail />} />
        <Route path="incidents/:id/edit" element={<IncidentForm />} />
        <Route path="zones" element={<ZonesPage />} />
        <Route path="personnel" element={<PersonnelPage />} />
        <Route path="audit" element={<AuditPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
