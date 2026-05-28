import {
  AlertTriangle,
  Edit,
  MapPinned,
  Plus,
  Siren,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime } from "../utils/format.js";

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .event(id)
      .then(setData)
      .catch((requestError) => setError(requestError.message));
  }, [id]);

  async function remove() {
    if (!window.confirm("Удалить мероприятие и связанные записи?")) {
      return;
    }

    try {
      await api.deleteEvent(id);
      navigate("/events");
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

  if (!data) {
    return <div className="panel">Загрузка мероприятия...</div>;
  }

  const { item, zones, incidents, personnel } = data;

  return (
    <div className="stack">
      <section className="panel detail-head">
        <div>
          <div className="card-topline">
            <StatusBadge value={item.access_type} />
            <StatusBadge value={item.risk_level} />
            <StatusBadge value={item.status} />
          </div>
          <h2>{item.title}</h2>
          <p>{item.description}</p>
        </div>
        <div className="detail-actions">
          {auth.canManage && (
            <Link className="primary-button" to={`/events/${item.id}/edit`}>
              <Edit size={18} />
              <span>Редактировать</span>
            </Link>
          )}
          {auth.canDelete && (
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
            <dt>Категория</dt>
            <dd>{item.category}</dd>
          </div>
          <div>
            <dt>Площадка</dt>
            <dd>{item.venue}</dd>
          </div>
          <div>
            <dt>Адрес</dt>
            <dd>{item.address}</dd>
          </div>
          <div>
            <dt>Период</dt>
            <dd>
              {formatDateTime(item.starts_at)} - {formatDateTime(item.ends_at)}
            </dd>
          </div>
          <div>
            <dt>Ожидаемая посещаемость</dt>
            <dd>{item.expected_attendance.toLocaleString("ru-RU")}</dd>
          </div>
          <div>
            <dt>Ответственный</dt>
            <dd>{item.owner_name || "Не указан"}</dd>
          </div>
        </dl>
      </section>

      <section className="three-column">
        <div className="panel">
          <div className="panel-heading compact">
            <h2>
              <MapPinned size={18} />
              Зоны
            </h2>
            <Link className="ghost-button" to="/zones">
              <Plus size={16} />
            </Link>
          </div>
          <div className="mini-list">
            {zones.map((zone) => (
              <div key={zone.id} className="mini-item">
                <strong>{zone.name}</strong>
                <span>{zone.responsible_unit}</span>
                <StatusBadge value={zone.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading compact">
            <h2>
              <Siren size={18} />
              Инциденты
            </h2>
            <Link className="ghost-button" to="/incidents/new">
              <Plus size={16} />
            </Link>
          </div>
          <div className="mini-list">
            {incidents.map((incident) => (
              <Link
                className="mini-item"
                key={incident.id}
                to={`/incidents/${incident.id}`}
              >
                <strong>{incident.title}</strong>
                <span>{incident.zone_name || "Без зоны"}</span>
                <StatusBadge value={incident.severity} />
              </Link>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading compact">
            <h2>
              <UsersRound size={18} />
              Персонал
            </h2>
            <Link className="ghost-button" to="/personnel">
              <Plus size={16} />
            </Link>
          </div>
          <div className="mini-list">
            {personnel.map((person) => (
              <div key={person.id} className="mini-item">
                <strong>{person.full_name}</strong>
                <span>{person.role}</span>
                <StatusBadge value={person.status} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
