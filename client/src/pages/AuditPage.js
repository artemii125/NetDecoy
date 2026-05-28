import { AlertTriangle, ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import { formatDateTime } from "../utils/format.js";

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], page: 1, limit: 12, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .audit({ page, limit: 12 })
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [page]);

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
          <h2>
            <ClipboardList size={20} />
            Записи аудита
          </h2>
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
                  <th>Таблица</th>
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
                    <td>{item.table_name}</td>
                    <td>{item.record_id}</td>
                    <td>
                      <span className="audit-action">{item.action}</span>
                    </td>
                    <td>
                      <small className="audit-diff">
                        {item.after_state?.title ||
                          item.after_state?.name ||
                          item.after_state?.full_name ||
                          item.before_state?.title ||
                          item.before_state?.name ||
                          item.before_state?.full_name ||
                          "—"}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Pagination
        page={data.page}
        limit={data.limit}
        total={data.total}
        onPage={setPage}
      />
    </div>
  );
}
