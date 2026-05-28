import { AlertTriangle, Filter, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import { formatDateTime } from "../utils/format.js";

const initialFilters = {
  severity: "",
  status: "",
  page: 1,
  limit: 10,
};

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState({ items: [], page: 1, limit: 10, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api
      .incidents(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [filters]);

  function update(field, value) {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }));
  }

  function openIncident(id) {
    navigate(`/incidents/${id}`);
  }

  return (
    <div className="stack">
      <section className="toolbar">
        <select
          value={filters.severity}
          onChange={(event) => update("severity", event.target.value)}
        >
          <option value="">Любая критичность</option>
          <option value="low">Низкая</option>
          <option value="medium">Средняя</option>
          <option value="high">Высокая</option>
          <option value="critical">Критическая</option>
        </select>
        <select
          value={filters.status}
          onChange={(event) => update("status", event.target.value)}
        >
          <option value="">Любой статус</option>
          <option value="new">Новый</option>
          <option value="in_progress">В работе</option>
          <option value="resolved">Решен</option>
          <option value="false_alarm">Ложный</option>
        </select>
        <button
          className="ghost-button"
          onClick={() => setFilters(initialFilters)}
        >
          <Filter size={17} />
          <span>Сброс</span>
        </button>
        <Link className="primary-button" to="/incidents/new">
          <Plus size={18} />
          <span>Добавить</span>
        </Link>
      </section>

      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="panel">
        {loading ? (
          <p>Загрузка инцидентов...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Инциденты не найдены" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Инцидент</th>
                  <th>Мероприятие</th>
                  <th>Зона</th>
                  <th>Критичность</th>
                  <th>Статус</th>
                  <th>Время</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((incident) => (
                  <tr
                    key={incident.id}
                    className="clickable-row"
                    tabIndex={0}
                    role="link"
                    onClick={() => openIncident(incident.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openIncident(incident.id);
                      }
                    }}
                  >
                    <td>
                      <strong>{incident.title}</strong>
                      <small>{incident.incident_type}</small>
                    </td>
                    <td>{incident.event_title}</td>
                    <td>{incident.zone_name || "—"}</td>
                    <td>
                      <StatusBadge value={incident.severity} />
                    </td>
                    <td>
                      <StatusBadge value={incident.status} />
                    </td>
                    <td>{formatDateTime(incident.reported_at)}</td>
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
        onPage={(page) => setFilters((current) => ({ ...current, page }))}
      />
    </div>
  );
}
