import { AlertTriangle, ArrowLeft, Edit, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime } from "../utils/format.js";

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .incident(id)
      .then(({ item }) => setIncident(item))
      .catch((requestError) => setError(requestError.message));
  }, [id]);

  async function remove() {
    if (!window.confirm("Удалить инцидент?")) {
      return;
    }

    try {
      await api.deleteIncident(id);
      navigate("/incidents");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (error) {
    return (
      <div className="notice notice-danger">
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  if (!incident) {
    return <div className="panel">Загрузка инцидента...</div>;
  }

  return (
    <div className="stack">
      <Link className="ghost-button fit-button" to="/incidents">
        <ArrowLeft size={17} />
        <span>К списку</span>
      </Link>

      <section className="panel detail-head">
        <div>
          <div className="card-topline">
            <StatusBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
          </div>
          <h2>{incident.title}</h2>
          <p>{incident.incident_type}</p>
        </div>
        <div className="detail-actions">
          <Link
            className="primary-button"
            to={`/incidents/${incident.id}/edit`}
          >
            <Edit size={18} />
            <span>Редактировать</span>
          </Link>
          {auth.canManage && (
            <button className="ghost-button danger" onClick={remove}>
              <Trash2 size={18} />
              <span>Удалить</span>
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <dl className="details-grid detail-large">
          <div>
            <dt>Мероприятие</dt>
            <dd>{incident.event_title}</dd>
          </div>
          <div>
            <dt>Зона</dt>
            <dd>{incident.zone_name || "Без зоны"}</dd>
          </div>
          <div>
            <dt>Время сообщения</dt>
            <dd>{formatDateTime(incident.reported_at)}</dd>
          </div>
          <div>
            <dt>Назначен</dt>
            <dd>{incident.assigned_name || "Не назначен"}</dd>
          </div>
          <div>
            <dt>Создан</dt>
            <dd>{formatDateTime(incident.created_at)}</dd>
          </div>
          <div>
            <dt>Обновлен</dt>
            <dd>{formatDateTime(incident.updated_at)}</dd>
          </div>
        </dl>
      </section>

      <section className="two-column">
        <div className="panel">
          <h2>Описание</h2>
          <p className="detail-text">{incident.description}</p>
        </div>
        <div className="panel">
          <h2>Действия</h2>
          <p className="detail-text">
            {incident.response_summary || "Действия пока не указаны."}
          </p>
        </div>
      </section>
    </div>
  );
}
