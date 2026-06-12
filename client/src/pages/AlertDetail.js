import { AlertTriangle, ArrowLeft, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime, formatNumber, serviceTypeLabel } from "../utils/format.js";

export default function AlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [alert, setAlert] = useState(null);
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState("open");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .alert(id)
      .then(({ item, events: alertEvents }) => {
        setAlert(item);
        setStatus(item.status);
        setEvents(alertEvents || []);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function saveStatus() {
    setSaving(true);
    setError("");

    try {
      const result = await api.updateAlert(id, { status });
      setAlert(result.item);
      setStatus(result.item.status);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeAlert() {
    if (!window.confirm("Удалить алерт?")) {
      return;
    }

    try {
      await api.deleteAlert(id);
      navigate("/alerts");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (error && !alert) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (loading || !alert) {
    return <div className="panel">Загрузка алерта...</div>;
  }

  return (
    <div className="stack">
      <Link className="ghost-button fit-button" to="/alerts">
        <ArrowLeft size={17} />
        <span>К алертам</span>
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
            <StatusBadge value={alert.severity} kind="risk" />
            <StatusBadge value={alert.status} kind="alertStatus" />
          </div>
          <h2>{alert.source_ip}</h2>
          <p>{alert.summary}</p>
        </div>
        {auth.canDelete && (
          <button className="ghost-button danger" onClick={removeAlert}>
            <Trash2 size={18} />
            <span>Удалить</span>
          </button>
        )}
      </section>

      <section className="two-column">
        <div className="panel">
          <h2>Параметры срабатывания</h2>
          <dl className="details-grid detail-large">
            <div>
              <dt>Правило</dt>
              <dd>{alert.rule_name || (alert.rule_id ? `#${alert.rule_id}` : "—")}</dd>
            </div>
            <div>
              <dt>Попытки</dt>
              <dd>{formatNumber(alert.attempt_count)}</dd>
            </div>
            <div>
              <dt>Уникальные порты</dt>
              <dd>{alert.distinct_ports}</dd>
            </div>
            <div>
              <dt>Порты</dt>
              <dd>{alert.matched_ports?.join(", ") || "—"}</dd>
            </div>
            <div>
              <dt>Первое событие</dt>
              <dd>{formatDateTime(alert.first_seen_at)}</dd>
            </div>
            <div>
              <dt>Последнее событие</dt>
              <dd>{formatDateTime(alert.last_seen_at)}</dd>
            </div>
          </dl>
        </div>

        <div className="panel">
          <h2>Обработка</h2>
          {auth.canManage ? (
            <div className="status-form">
              <label>
                Статус
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="open">Открыт</option>
                  <option value="acknowledged">Взят в работу</option>
                  <option value="closed">Закрыт</option>
                </select>
              </label>
              <button className="primary-button" onClick={saveStatus} disabled={saving}>
                <Save size={18} />
                <span>{saving ? "Сохранение..." : "Сохранить статус"}</span>
              </button>
            </div>
          ) : (
            <p className="detail-text">Для изменения статуса нужны права аналитика или администратора.</p>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading compact">
          <h2>Связанные события источника</h2>
        </div>
        {events.length === 0 ? (
          <EmptyState title="Событий нет" text="Для этого источника не найдено записей." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Время</th>
                  <th>Порт</th>
                  <th>Сервис</th>
                  <th>Тип</th>
                  <th>Риск</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{formatDateTime(event.created_at)}</td>
                    <td>{event.destination_port}</td>
                    <td>{event.service_name || serviceTypeLabel(event.service_type)}</td>
                    <td>
                      <StatusBadge value={event.event_type} kind="eventType" />
                    </td>
                    <td>
                      <StatusBadge value={event.risk_level} kind="risk" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
