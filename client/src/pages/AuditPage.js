import { AlertTriangle, ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime, truncate } from "../utils/format.js";

const tableLabels = {
  users: "Пользователи",
  decoy_services: "Приманки",
  detection_rules: "Правила",
  scan_alerts: "Алерты",
  scan_events: "Попытки",
};

function summarize(item) {
  const state = item.after_state || item.before_state;
  if (!state) {
    return "—";
  }

  if (Array.isArray(state.active_ports)) {
    return `Активные порты: ${state.active_ports.join(", ")}`;
  }

  return truncate(
    state.name ||
      state.username ||
      state.source_ip ||
      state.summary ||
      state.title ||
      JSON.stringify(state),
    120,
  );
}

export default function AuditPage() {
  const auth = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], page: 1, limit: 12, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.canViewAudit) {
      return;
    }

    setLoading(true);
    api
      .audit({ page, limit: 12 })
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [auth.canViewAudit, page]);

  if (!auth.canViewAudit) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="stack">
      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Контроль изменений</p>
            <h2>
              <ClipboardList size={20} />
              Журнал аудита
            </h2>
          </div>
        </div>

        {loading ? (
          <p>Загрузка журнала...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Журнал пока пуст" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Время</th>
                  <th>Пользователь</th>
                  <th>Раздел</th>
                  <th>ID</th>
                  <th>Действие</th>
                  <th>Изменение</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDateTime(item.created_at)}</td>
                    <td>{item.username || "system"}</td>
                    <td>{tableLabels[item.table_name] || item.table_name}</td>
                    <td>{item.record_id || "—"}</td>
                    <td>
                      <span className="audit-action">{item.action}</span>
                    </td>
                    <td>
                      <small className="audit-diff">{summarize(item)}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
    </div>
  );
}
