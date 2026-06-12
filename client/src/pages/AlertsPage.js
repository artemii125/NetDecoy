import { AlertTriangle, Filter, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import { formatDateTime, formatNumber, truncate } from "../utils/format.js";

const initialFilters = {
  source_ip: "",
  status: "",
  severity: "",
  page: 1,
  limit: 10,
};

export default function AlertsPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState({ items: [], page: 1, limit: 10, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .alerts(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [filters]);

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }));
  }

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            value={filters.source_ip}
            placeholder="Поиск по IP источника"
            onChange={(event) => updateFilter("source_ip", event.target.value)}
          />
        </div>
        <select
          value={filters.status}
          onChange={(event) => updateFilter("status", event.target.value)}
        >
          <option value="">Любой статус</option>
          <option value="open">Открыт</option>
          <option value="acknowledged">Взят в работу</option>
          <option value="closed">Закрыт</option>
        </select>
        <select
          value={filters.severity}
          onChange={(event) => updateFilter("severity", event.target.value)}
        >
          <option value="">Любая критичность</option>
          <option value="low">Низкая</option>
          <option value="medium">Средняя</option>
          <option value="high">Высокая</option>
          <option value="critical">Критическая</option>
        </select>
        <button className="ghost-button" onClick={() => setFilters(initialFilters)}>
          <Filter size={17} />
          <span>Сброс</span>
        </button>
      </section>

      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="panel">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Аналитика</p>
            <h2>Срабатывания правил обнаружения</h2>
          </div>
          <span className="muted-copy">
            {loading ? "Загрузка..." : `${data.total} записей`}
          </span>
        </div>

        {loading ? (
          <p>Загрузка алертов...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Алерты не найдены" text="Попробуйте изменить фильтры." />
        ) : (
          <div className="alert-grid">
            {data.items.map((item) => (
              <Link className="event-card" key={item.id} to={`/alerts/${item.id}`}>
                <div className="card-topline">
                  <StatusBadge value={item.severity} kind="risk" />
                  <StatusBadge value={item.status} kind="alertStatus" />
                </div>
                <h2>{item.source_ip}</h2>
                <p>{truncate(item.summary, 150)}</p>
                <dl className="details-grid">
                  <div>
                    <dt>Правило</dt>
                    <dd>{item.rule_name || "—"}</dd>
                  </div>
                  <div>
                    <dt>Попытки / порты</dt>
                    <dd>
                      {formatNumber(item.attempt_count)} / {item.distinct_ports}
                    </dd>
                  </div>
                  <div>
                    <dt>Порты</dt>
                    <dd>{item.matched_ports?.join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Последнее событие</dt>
                    <dd>{formatDateTime(item.last_seen_at)}</dd>
                  </div>
                </dl>
              </Link>
            ))}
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
