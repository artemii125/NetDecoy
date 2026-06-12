import { AlertTriangle, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime, roleName } from "../utils/format.js";

export default function UsersPage() {
  const auth = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], page: 1, limit: 10, total: 0 });
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  function load() {
    setLoading(true);
    api
      .users({ page, limit: 10 })
      .then((result) => {
        setData(result);
        setDrafts(
          Object.fromEntries(
            result.items.map((item) => [
              item.id,
              { role: item.role, is_active: Boolean(item.is_active) },
            ]),
          ),
        );
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (!auth.canAdmin) {
      return;
    }

    load();
  }, [auth.canAdmin, page]);

  if (!auth.canAdmin) {
    return <Navigate to="/" replace />;
  }

  function updateDraft(id, field, value) {
    setDrafts((current) => ({
      ...current,
      [id]: {
        ...current[id],
        [field]: value,
      },
    }));
  }

  async function saveUser(id) {
    setSavingId(id);
    setError("");

    try {
      await api.updateUser(id, drafts[id]);
      load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId(null);
    }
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
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Администрирование</p>
            <h2>Учетные записи и роли</h2>
          </div>
        </div>

        {loading ? (
          <p>Загрузка пользователей...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Пользователей нет" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Пользователь</th>
                  <th>Email</th>
                  <th>Роль</th>
                  <th>Состояние</th>
                  <th>Создан</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.username}</strong>
                      <small>#{item.id}</small>
                    </td>
                    <td>{item.email}</td>
                    <td>
                      <select
                        value={drafts[item.id]?.role || item.role}
                        onChange={(event) => updateDraft(item.id, "role", event.target.value)}
                      >
                        <option value="admin">{roleName("admin")}</option>
                        <option value="coordinator">{roleName("coordinator")}</option>
                        <option value="operator">{roleName("operator")}</option>
                      </select>
                    </td>
                    <td>
                      <select
                        value={String(drafts[item.id]?.is_active ?? item.is_active)}
                        onChange={(event) =>
                          updateDraft(item.id, "is_active", event.target.value === "true")
                        }
                      >
                        <option value="true">Активен</option>
                        <option value="false">Отключен</option>
                      </select>
                    </td>
                    <td>{formatDateTime(item.created_at)}</td>
                    <td className="row-actions">
                      <button
                        className="primary-button"
                        onClick={() => saveUser(item.id)}
                        disabled={savingId === item.id}
                      >
                        <Save size={17} />
                        <span>{savingId === item.id ? "Сохранение..." : "Сохранить"}</span>
                      </button>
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
