import { AlertTriangle, Filter, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime } from "../utils/format.js";

const initialFilters = {
  search: "",
  access_type: "",
  risk_level: "",
  status: "",
  page: 1,
  limit: 8,
};

function filtersFromSearch(searchParams) {
  return {
    ...initialFilters,
    search: searchParams.get("search") || "",
    access_type: searchParams.get("access_type") || "",
    risk_level: searchParams.get("risk_level") || "",
    status: searchParams.get("status") || "",
  };
}

export default function EventsPage() {
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => filtersFromSearch(searchParams));
  const [data, setData] = useState({ items: [], page: 1, limit: 8, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api
      .events(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [filters]);

  useEffect(() => {
    setFilters(filtersFromSearch(searchParams));
  }, [searchParams]);

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }));
  }

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            value={filters.search}
            placeholder="Поиск по названию, площадке или описанию"
            onChange={(event) => updateFilter("search", event.target.value)}
          />
        </div>
        <select
          value={filters.access_type}
          onChange={(event) => updateFilter("access_type", event.target.value)}
        >
          <option value="">Все типы</option>
          <option value="internal">Внутренние</option>
          <option value="external">Внешние</option>
        </select>
        <select
          value={filters.risk_level}
          onChange={(event) => updateFilter("risk_level", event.target.value)}
        >
          <option value="">Любой риск</option>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
          <option value="critical">Критический</option>
        </select>
        <select
          value={filters.status}
          onChange={(event) => updateFilter("status", event.target.value)}
        >
          <option value="">Любой статус</option>
          <option value="planned">План</option>
          <option value="active">Активно</option>
          <option value="completed">Завершено</option>
          <option value="cancelled">Отменено</option>
        </select>
        <button
          className="ghost-button"
          onClick={() => setFilters(initialFilters)}
        >
          <Filter size={17} />
          <span>Сброс</span>
        </button>
        {auth.canManage && (
          <Link className="primary-button" to="/events/new">
            <Plus size={18} />
            <span>Добавить</span>
          </Link>
        )}
      </section>

      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="panel">Загрузка мероприятий...</div>
      ) : data.items.length === 0 ? (
        <EmptyState title="Мероприятия не найдены" />
      ) : (
        <section className="event-grid">
          {data.items.map((event) => (
            <Link
              className="event-card"
              key={event.id}
              to={`/events/${event.id}`}
            >
              <div className="card-topline">
                <StatusBadge value={event.access_type} />
                <StatusBadge value={event.risk_level} />
                <StatusBadge value={event.status} />
              </div>
              <h2>{event.title}</h2>
              <p>{event.description}</p>
              <dl className="details-grid">
                <div>
                  <dt>Площадка</dt>
                  <dd>{event.venue}</dd>
                </div>
                <div>
                  <dt>Начало</dt>
                  <dd>{formatDateTime(event.starts_at)}</dd>
                </div>
                <div>
                  <dt>Участники</dt>
                  <dd>{event.expected_attendance.toLocaleString("ru-RU")}</dd>
                </div>
                <div>
                  <dt>Инциденты / зоны</dt>
                  <dd>
                    {event.incidents_count} / {event.zones_count}
                  </dd>
                </div>
              </dl>
            </Link>
          ))}
        </section>
      )}

      <Pagination
        page={data.page}
        limit={data.limit}
        total={data.total}
        onPage={(page) => setFilters((current) => ({ ...current, page }))}
      />
    </div>
  );
}
