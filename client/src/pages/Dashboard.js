import {
  AlertTriangle,
  CalendarCheck,
  ShieldAlert,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import StatusBadge from "../components/StatusBadge.js";
import { formatDateTime } from "../utils/format.js";

const riskLabels = {
  critical: "Критический",
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((requestError) => setError(requestError.message));
  }, []);

  if (error) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (!data) {
    return <div className="panel">Загрузка сводки...</div>;
  }

  const cards = [
    {
      label: "Всего мероприятий",
      value: data.summary.events,
      icon: CalendarCheck,
      tone: "teal",
    },
    {
      label: "Активные мероприятия",
      value: data.summary.activeEvents,
      icon: ShieldAlert,
      tone: "amber",
    },
    {
      label: "Открытые инциденты",
      value: data.summary.openIncidents,
      icon: AlertTriangle,
      tone: "red",
    },
    {
      label: "На смене и в резерве",
      value: data.summary.personnelOnShift,
      icon: UsersRound,
      tone: "indigo",
    },
  ];
  const maxRisk = Math.max(...data.riskDistribution.map((row) => row.count), 1);

  return (
    <div className="stack">
      <section className="metric-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              className={`metric-card metric-${card.tone}`}
              key={card.label}
            >
              <Icon size={22} />
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </article>
          );
        })}
      </section>

      <section className="two-column">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Риск-профиль</p>
              <h2>Мероприятия по уровню риска</h2>
            </div>
          </div>
          <div className="risk-bars">
            {data.riskDistribution.map((row) => (
              <div className="risk-bar" key={row.risk_level}>
                <span>{riskLabels[row.risk_level]}</span>
                <div>
                  <i style={{ width: `${(row.count / maxRisk) * 100}%` }} />
                </div>
                <strong>{row.count}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Оперативная лента</p>
              <h2>Последние инциденты</h2>
            </div>
            <Link className="ghost-button" to="/incidents">
              Все
            </Link>
          </div>
          <div className="incident-feed">
            {data.latestIncidents.map((incident) => (
              <Link
                className="feed-item"
                key={incident.id}
                to={`/incidents/${incident.id}/edit`}
              >
                <div>
                  <strong>{incident.title}</strong>
                  <span>{incident.event_title}</span>
                  <small>
                    {incident.zone_name || "Зона не указана"} ·{" "}
                    {formatDateTime(incident.reported_at)}
                  </small>
                </div>
                <StatusBadge value={incident.severity} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
