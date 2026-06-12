import {
  AlertTriangle,
  ArrowLeft,
  Edit,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import {
  formatDateTime,
  formatNumber,
  truncate,
} from "../utils/format.js";

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [service, setService] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .service(id)
      .then(({ item, recentEvents }) => {
        setService(item);
        setEvents(recentEvents || []);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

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

  async function removeService() {
    if (!window.confirm("Удалить приманку?")) {
      return;
    }

    try {
      await api.deleteService(id);
      navigate("/services");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (error && !service) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (loading || !service) {
    return <div className="panel">Загрузка приманки...</div>;
  }

  return (
    <div className="stack">
      <Link className="ghost-button fit-button" to="/services">
        <ArrowLeft size={17} />
        <span>К списку</span>
      </Link>

      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="panel detail-head">
        <div>
          <div className="card-topline">
            <StatusBadge value={service.service_type} kind="serviceType" />
            <StatusBadge value={service.risk_level} kind="risk" />
            <StatusBadge
              value={service.enabled ? "enabled" : "disabled"}
              kind="enabled"
            />
          </div>
          <h2>{service.name}</h2>
          <p>
            Порт {service.listen_port} · {service.protocol.toUpperCase()}
          </p>
        </div>
        <div className="detail-actions">
          {auth.canManage && (
            <button className="ghost-button" onClick={reloadListeners} disabled={reloading}>
              <RefreshCw size={18} />
              <span>{reloading ? "Обновление..." : "Перезапуск"}</span>
            </button>
          )}
          {auth.canManage && (
            <Link className="primary-button" to={`/services/${service.id}/edit`}>
              <Edit size={18} />
              <span>Редактировать</span>
            </Link>
          )}
          {auth.canDelete && (
            <button className="ghost-button danger" onClick={removeService}>
              <Trash2 size={18} />
              <span>Удалить</span>
            </button>
          )}
        </div>
      </section>

      <section className="two-column">
        <div className="panel">
          <h2>Параметры слушателя</h2>
          <dl className="details-grid detail-large">
            <div>
              <dt>Описание</dt>
              <dd>{service.notes || "—"}</dd>
            </div>
            <div>
              <dt>Баннер</dt>
              <dd>{service.banner ? truncate(service.banner, 100) : "—"}</dd>
            </div>
            <div>
              <dt>Задержка ответа</dt>
              <dd>{formatNumber(service.response_delay_ms)} мс</dd>
            </div>
            <div>
              <dt>Создан</dt>
              <dd>{formatDateTime(service.created_at)}</dd>
            </div>
            <div>
              <dt>Последний старт</dt>
              <dd>{formatDateTime(service.last_started_at)}</dd>
            </div>
            <div>
              <dt>Последняя ошибка</dt>
              <dd>{service.last_error || "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="panel">
          <h2>Недавние подключения</h2>
          <div className="mini-list">
            {events.length === 0 ? (
              <EmptyState title="Подключений пока нет" text="После попыток доступа они появятся здесь." />
            ) : (
              events.map((event) => (
                <Link className="mini-item" key={event.id} to={`/attempts/${event.id}`}>
                  <div>
                    <strong>{event.source_ip}</strong>
                    <span>
                      {event.source_port || "—"} → {event.destination_port}
                    </span>
                    <small>{formatDateTime(event.created_at)}</small>
                  </div>
                  <div className="mini-stack">
                    <StatusBadge value={event.event_type} kind="eventType" />
                    <StatusBadge value={event.risk_level} kind="risk" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
