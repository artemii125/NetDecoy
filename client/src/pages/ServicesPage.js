import { AlertTriangle, Filter, Plus, RefreshCw, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import {
  formatDateTime,
  riskLabel,
  serviceTypeLabel,
  truncate,
} from "../utils/format.js";

const initialFilters = {
  search: "",
  service_type: "",
  enabled: "",
  risk_level: "",
  page: 1,
  limit: 10,
};

export default function ServicesPage() {
  const auth = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [data, setData] = useState({ items: [], page: 1, limit: 10, total: 0 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .services(filters)
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [filters]);

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value, page: 1 }));
  }

  async function reloadListeners() {
    setReloading(true);
    setError("");

    try {
      await api.reloadListener();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setReloading(false);
    }
  }

  async function removeService(id) {
    if (!window.confirm("Удалить приманку?")) {
      return;
    }

    try {
      await api.deleteService(id);
      setFilters((current) => ({ ...current, page: 1 }));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            value={filters.search}
            placeholder="Поиск по названию, типу или заметке"
            onChange={(event) => updateFilter("search", event.target.value)}
          />
        </div>
        <select
          value={filters.service_type}
          onChange={(event) => updateFilter("service_type", event.target.value)}
        >
          <option value="">Все типы</option>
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
          value={filters.enabled}
          onChange={(event) => updateFilter("enabled", event.target.value)}
        >
          <option value="">Все состояния</option>
          <option value="true">Включенные</option>
          <option value="false">Отключенные</option>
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
        <button className="ghost-button" onClick={() => setFilters(initialFilters)}>
          <Filter size={17} />
          <span>Сброс</span>
        </button>
        {auth.canManage && (
          <button className="ghost-button" onClick={reloadListeners} disabled={reloading}>
            <RefreshCw size={17} />
            <span>{reloading ? "Обновление..." : "Перезапуск"}</span>
          </button>
        )}
        {auth.canManage && (
          <Link className="primary-button" to="/services/new">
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

      <section className="panel">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Реестр приманок</p>
            <h2>Список слушателей портов</h2>
          </div>
          <span className="muted-copy">
            {loading ? "Загрузка..." : `${data.total} записей`}
          </span>
        </div>

        {loading ? (
          <p>Загрузка приманок...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Приманки не найдены" text="Добавьте хотя бы один слушатель." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Порт</th>
                  <th>Тип</th>
                  <th>Риск</th>
                  <th>Статус</th>
                  <th>Запуск</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/services/${item.id}`}>
                        <strong>{item.name}</strong>
                        <small>{truncate(item.notes, 80)}</small>
                      </Link>
                    </td>
                    <td>{item.listen_port}</td>
                    <td>
                      <StatusBadge value={item.service_type} kind="serviceType" />
                    </td>
                    <td>
                      <StatusBadge value={item.risk_level} kind="risk" />
                    </td>
                    <td>
                      <StatusBadge
                        value={item.enabled ? "enabled" : "disabled"}
                        kind="enabled"
                      />
                    </td>
                    <td>{formatDateTime(item.last_started_at)}</td>
                    <td className="row-actions">
                      <Link className="ghost-button" to={`/services/${item.id}`}>
                        Открыть
                      </Link>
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
        onPage={(page) => setFilters((current) => ({ ...current, page }))}
      />
    </div>
  );
}
