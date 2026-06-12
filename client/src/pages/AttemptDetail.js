import { AlertTriangle, ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import {
  alertStatusLabel,
  formatBytes,
  formatDateTime,
  serviceTypeLabel,
} from "../utils/format.js";

export default function AttemptDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [attempt, setAttempt] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .attempt(id)
      .then(({ item, relatedAlerts }) => {
        setAttempt(item);
        setAlerts(relatedAlerts || []);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function removeAttempt() {
    if (!window.confirm("Удалить запись попытки?")) {
      return;
    }

    try {
      await api.deleteAttempt(id);
      navigate("/attempts");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (error && !attempt) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (loading || !attempt) {
    return <div className="panel">Загрузка попытки...</div>;
  }

  return (
    <div className="stack">
      <Link className="ghost-button fit-button" to="/attempts">
        <ArrowLeft size={17} />
        <span>К журналу</span>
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
            <StatusBadge value={attempt.event_type} kind="eventType" />
            <StatusBadge value={attempt.risk_level} kind="risk" />
          </div>
          <h2>{attempt.source_ip}</h2>
          <p>
            {attempt.source_port || "—"} → {attempt.destination_port} ·{" "}
            {serviceTypeLabel(attempt.service_type)}
          </p>
        </div>
        {auth.canDelete && (
          <button className="ghost-button danger" onClick={removeAttempt}>
            <Trash2 size={18} />
            <span>Удалить</span>
          </button>
        )}
      </section>

      <section className="two-column">
        <div className="panel">
          <h2>Детали соединения</h2>
          <dl className="details-grid detail-large">
            <div>
              <dt>Приманка</dt>
              <dd>{attempt.service_name || "—"}</dd>
            </div>
            <div>
              <dt>Тип сервиса</dt>
              <dd>{serviceTypeLabel(attempt.service_type)}</dd>
            </div>
            <div>
              <dt>Протокол</dt>
              <dd>{attempt.protocol.toUpperCase()}</dd>
            </div>
            <div>
              <dt>Получено</dt>
              <dd>{formatBytes(attempt.bytes_received)}</dd>
            </div>
            <div>
              <dt>Отправлено</dt>
              <dd>{formatBytes(attempt.bytes_sent)}</dd>
            </div>
            <div>
              <dt>Время</dt>
              <dd>{formatDateTime(attempt.created_at)}</dd>
            </div>
          </dl>
        </div>

        <div className="panel">
          <h2>Полезная нагрузка</h2>
          <pre className="payload-preview">
            {attempt.payload_preview || "Клиент не отправил данные."}
          </pre>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading compact">
          <h2>Связанные алерты по IP</h2>
        </div>
        <div className="mini-list">
          {alerts.length === 0 ? (
            <EmptyState title="Связанных алертов нет" text="Правила по этому источнику не сработали." />
          ) : (
            alerts.map((alert) => (
              <Link className="mini-item" key={alert.id} to={`/alerts/${alert.id}`}>
                <div>
                  <strong>{alert.summary}</strong>
                  <span>
                    {alert.attempt_count} попыток · {alert.distinct_ports} портов ·{" "}
                    {alertStatusLabel(alert.status)}
                  </span>
                </div>
                <StatusBadge value={alert.severity} kind="risk" />
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
