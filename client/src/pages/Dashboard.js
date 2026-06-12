import {
  Activity,
  AlertTriangle,
  BellRing,
  Radar,
  ServerCog,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import StatusBadge from "../components/StatusBadge.js";
import {
  formatDateTime,
  formatNumber,
  serviceTypeLabel,
  truncate,
} from "../utils/format.js";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((requestError) => setError(requestError.message));
  }, []);

  const cards = useMemo(() => {
    if (!data) {
      return [];
    }

    return [
      { label: "Приманки", value: data.metrics.total_services, icon: ServerCog, tone: "teal" },
      { label: "Активные порты", value: data.metrics.active_services, icon: Activity, tone: "indigo" },
      { label: "Попытки за 24 часа", value: data.metrics.events_24h, icon: Radar, tone: "amber" },
      { label: "Открытые алерты", value: data.metrics.open_alerts, icon: BellRing, tone: "red" },
    ];
  }, [data]);

  if (error) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (!data) {
    return <div className="panel">Загрузка панели...</div>;
  }

  const maxPorts = Math.max(...data.topPorts.map((row) => row.count), 1);

  return (
    <div className="stack">
      <section className="metric-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article className={`metric-card metric-${card.tone}`} key={card.label}>
              <Icon size={22} />
              <span>{card.label}</span>
              <strong>{formatNumber(card.value)}</strong>
            </article>
          );
        })}
      </section>

      <section className="two-column">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Слушатель</p>
              <h2>Состояние приманок</h2>
            </div>
            <Link className="ghost-button" to="/services">
              Все приманки
            </Link>
          </div>

          <div className="mini-list">
            {data.listener.length === 0 ? (
              <EmptyState title="Слушатели не запущены" text="Проверьте включенные приманки." />
            ) : (
              data.listener.map((item) => (
                <div className="mini-item" key={item.service_id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      Порт {item.listen_port} · {serviceTypeLabel(item.service_type)}
                    </span>
                    <small>{item.message}</small>
                  </div>
                  <StatusBadge value={item.state} kind="listenerState" />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Топ источников</p>
              <h2>Кто стучится чаще всего</h2>
            </div>
            <Link className="ghost-button" to="/attempts">
              Все попытки
            </Link>
          </div>

          <div className="mini-list">
            {data.topSources.length === 0 ? (
              <EmptyState title="Пока тихо" text="Система еще не получила попыток соединения." />
            ) : (
              data.topSources.map((row) => (
                <div className="mini-item" key={row.source_ip}>
                  <div>
                    <strong>{row.source_ip}</strong>
                    <span>
                      {formatNumber(row.attempts)} попыток · {row.ports} портов
                    </span>
                  </div>
                  <StatusBadge value={row.attempts > 8 ? "high" : "medium"} kind="risk" />
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="two-column">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Горячие порты</p>
              <h2>Что сканируют чаще всего</h2>
            </div>
          </div>
          <div className="bar-list">
            {data.topPorts.length === 0 ? (
              <EmptyState title="Нет статистики" text="Появится после первых подключений." />
            ) : (
              data.topPorts.map((row) => (
                <div className="bar-row" key={`${row.destination_port}-${row.service_type}`}>
                  <div className="bar-row-label">
                    <strong>{row.destination_port}</strong>
                    <span>{serviceTypeLabel(row.service_type)}</span>
                  </div>
                  <div className="bar-row-track">
                    <i style={{ width: `${(row.count / maxPorts) * 100}%` }} />
                  </div>
                  <strong>{row.count}</strong>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Алерты</p>
              <h2>Последние срабатывания</h2>
            </div>
            <Link className="ghost-button" to="/alerts">
              Все алерты
            </Link>
          </div>

          <div className="mini-list">
            {data.recentAlerts.length === 0 ? (
              <EmptyState title="Алертов нет" text="Правила еще не сработали." />
            ) : (
              data.recentAlerts.map((alert) => (
                <Link className="mini-item" key={alert.id} to={`/alerts/${alert.id}`}>
                  <div>
                    <strong>{alert.source_ip}</strong>
                    <span>{truncate(alert.summary, 88)}</span>
                    <small>{formatDateTime(alert.last_seen_at)}</small>
                  </div>
                  <div className="mini-stack">
                    <StatusBadge value={alert.severity} kind="risk" />
                    <StatusBadge value={alert.status} kind="alertStatus" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">События</p>
            <h2>Последние попытки подключения</h2>
          </div>
          <Link className="ghost-button" to="/attempts">
            Журнал попыток
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Источник</th>
                <th>Порт</th>
                <th>Сервис</th>
                <th>Тип</th>
                <th>Риск</th>
                <th>Время</th>
              </tr>
            </thead>
            <tbody>
              {data.recentEvents.map((event) => (
                <tr key={event.id}>
                  <td>{event.source_ip}</td>
                  <td>{event.destination_port}</td>
                  <td>{event.service_name}</td>
                  <td>
                    <StatusBadge value={event.event_type} kind="eventType" />
                  </td>
                  <td>
                    <StatusBadge value={event.risk_level} kind="risk" />
                  </td>
                  <td>{formatDateTime(event.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
