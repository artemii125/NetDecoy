import { AlertTriangle, Filter, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import {
  formatDateTime,
  formatBytes,
  serviceTypeLabel,
} from "../utils/format.js";

const initialFilters = {
  source_ip: "",
  destination_port: "",
  service_type: "",
  risk_level: "",
  event_type: "",
  page: 1,
  limit: 12,
};

export default function AttemptsPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState({ items: [], page: 1, limit: 12, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .attempts(filters)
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
        <input
          type="number"
          value={filters.destination_port}
          placeholder="Порт"
          onChange={(event) => updateFilter("destination_port", event.target.value)}
          className="toolbar-input"
        />
        <select
          value={filters.service_type}
          onChange={(event) => updateFilter("service_type", event.target.value)}
        >
          <option value="">Все сервисы</option>
          <option value="ssh">SSH</option>
          <option value="ftp">FTP</option>
          <option value="telnet">Telnet</option>
          <option value="http">HTTP</option>
          <option value="https">HTTPS</option>
          <option value="rdp">RDP</option>
          <option value="smb">SMB</option>
          <option value="custom">Пользовательский</option>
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
          value={filters.event_type}
          onChange={(event) => updateFilter("event_type", event.target.value)}
        >
          <option value="">Любой тип</option>
          <option value="connection">Подключение</option>
          <option value="payload">Запрос</option>
          <option value="closed">Закрытие</option>
          <option value="error">Ошибка</option>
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
            <p className="eyebrow">Журнал попыток</p>
            <h2>Все обращения к приманкам</h2>
          </div>
          <span className="muted-copy">
            {loading ? "Загрузка..." : `${data.total} записей`}
          </span>
        </div>

        {loading ? (
          <p>Загрузка журнала...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Попыток пока нет" text="Сканирование сети еще не обнаружено." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Источник</th>
                  <th>Порт</th>
                  <th>Сервис</th>
                  <th>Тип</th>
                  <th>Риск</th>
                  <th>Данные</th>
                  <th>Время</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/attempts/${item.id}`}>
                        <strong>{item.source_ip}</strong>
                        <small>{item.source_port || "—"}</small>
                      </Link>
                    </td>
                    <td>{item.destination_port}</td>
                    <td>{item.service_name || serviceTypeLabel(item.service_type)}</td>
                    <td>
                      <StatusBadge value={item.event_type} kind="eventType" />
                    </td>
                    <td>
                      <StatusBadge value={item.risk_level} kind="risk" />
                    </td>
                    <td>{formatBytes(item.bytes_received + item.bytes_sent)}</td>
                    <td>{formatDateTime(item.created_at)}</td>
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
