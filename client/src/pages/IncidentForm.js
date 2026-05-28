import { AlertTriangle, Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import FieldError from "../components/FieldError.js";
import { toDateTimeInput } from "../utils/format.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateIncident,
} from "../utils/validation.js";

const blankIncident = {
  event_id: "",
  zone_id: "",
  title: "",
  incident_type: "access_violation",
  severity: "medium",
  status: "new",
  reported_at: new Date().toISOString().slice(0, 16),
  description: "",
  response_summary: "",
  assigned_to: "",
};

export default function IncidentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankIncident);
  const [events, setEvents] = useState([]);
  const [zones, setZones] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const editing = Boolean(id);

  useEffect(() => {
    Promise.all([
      api.events({ limit: 50 }),
      api.zones({ limit: 100 }),
      api.personnel({ limit: 100 }),
    ])
      .then(async ([eventsResult, zonesResult, personnelResult]) => {
        setEvents(eventsResult.items);
        setZones(zonesResult.items);
        setPersonnel(personnelResult.items);

        if (id) {
          const { item } = await api.incident(id);
          setForm({
            ...item,
            event_id: String(item.event_id),
            zone_id: item.zone_id ? String(item.zone_id) : "",
            assigned_to: item.assigned_to ? String(item.assigned_to) : "",
            reported_at: toDateTimeInput(item.reported_at),
          });
        } else if (eventsResult.items[0]) {
          setForm((current) => ({
            ...current,
            event_id: String(eventsResult.items[0].id),
          }));
        }
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  const filteredZones = useMemo(
    () =>
      zones.filter((zone) => String(zone.event_id) === String(form.event_id)),
    [zones, form.event_id],
  );
  const filteredPersonnel = useMemo(
    () =>
      personnel.filter(
        (person) => String(person.event_id) === String(form.event_id),
      ),
    [personnel, form.event_id],
  );

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const nextErrors = validateIncident(form);

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме перед сохранением.");
      return;
    }

    const payload = {
      ...form,
      event_id: Number(form.event_id),
      zone_id: form.zone_id ? Number(form.zone_id) : null,
      assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
    };

    try {
      await (editing
        ? api.updateIncident(id, payload)
        : api.createIncident(payload));
      navigate("/incidents");
    } catch (requestError) {
      setFieldErrors(serverDetailsToFieldErrors(requestError.details));
      setError(requestError.message);
    }
  }

  function fieldState(name) {
    return {
      className: fieldErrors[name] ? "input-invalid" : undefined,
      "aria-invalid": Boolean(fieldErrors[name]),
    };
  }

  if (loading) {
    return <div className="panel">Загрузка формы...</div>;
  }

  return (
    <form className="panel form-panel" onSubmit={handleSubmit} noValidate>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">
            {editing ? "Редактирование" : "Регистрация"}
          </p>
          <h2>{editing ? "Карточка инцидента" : "Новый инцидент"}</h2>
        </div>
        <Link className="ghost-button" to="/incidents">
          Отмена
        </Link>
      </div>

      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="form-grid">
        <label>
          Мероприятие
          <select
            value={form.event_id}
            onChange={(event) => update("event_id", event.target.value)}
            required
            {...fieldState("event_id")}
          >
            {events.map((eventItem) => (
              <option key={eventItem.id} value={eventItem.id}>
                {eventItem.title}
              </option>
            ))}
          </select>
          <FieldError errors={fieldErrors} name="event_id" />
        </label>
        <label>
          Зона
          <select
            value={form.zone_id}
            onChange={(event) => update("zone_id", event.target.value)}
            {...fieldState("zone_id")}
          >
            <option value="">Без зоны</option>
            {filteredZones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
          <FieldError errors={fieldErrors} name="zone_id" />
        </label>
        <label className="wide">
          Название
          <input
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            minLength={3}
            maxLength={160}
            required
            {...fieldState("title")}
          />
          <FieldError errors={fieldErrors} name="title" />
        </label>
        <label>
          Тип
          <select
            value={form.incident_type}
            onChange={(event) => update("incident_type", event.target.value)}
            {...fieldState("incident_type")}
          >
            <option value="access_violation">Нарушение доступа</option>
            <option value="crowd_density">Скопление людей</option>
            <option value="medical">Медицинский случай</option>
            <option value="perimeter_gap">Нарушение периметра</option>
            <option value="suspicious_item">Подозрительный предмет</option>
          </select>
          <FieldError errors={fieldErrors} name="incident_type" />
        </label>
        <label>
          Критичность
          <select
            value={form.severity}
            onChange={(event) => update("severity", event.target.value)}
            {...fieldState("severity")}
          >
            <option value="low">Низкая</option>
            <option value="medium">Средняя</option>
            <option value="high">Высокая</option>
            <option value="critical">Критическая</option>
          </select>
          <FieldError errors={fieldErrors} name="severity" />
        </label>
        <label>
          Статус
          <select
            value={form.status}
            onChange={(event) => update("status", event.target.value)}
            {...fieldState("status")}
          >
            <option value="new">Новый</option>
            <option value="in_progress">В работе</option>
            <option value="resolved">Решен</option>
            <option value="false_alarm">Ложный</option>
          </select>
          <FieldError errors={fieldErrors} name="status" />
        </label>
        <label>
          Время сообщения
          <input
            type="datetime-local"
            value={form.reported_at}
            onChange={(event) => update("reported_at", event.target.value)}
            required
            {...fieldState("reported_at")}
          />
          <FieldError errors={fieldErrors} name="reported_at" />
        </label>
        <label>
          Ответственный
          <select
            value={form.assigned_to}
            onChange={(event) => update("assigned_to", event.target.value)}
            {...fieldState("assigned_to")}
          >
            <option value="">Не назначен</option>
            {filteredPersonnel.map((person) => (
              <option key={person.id} value={person.id}>
                {person.full_name}
              </option>
            ))}
          </select>
          <FieldError errors={fieldErrors} name="assigned_to" />
        </label>
        <label className="wide">
          Описание
          <textarea
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            minLength={10}
            maxLength={2000}
            required
            {...fieldState("description")}
          />
          <FieldError errors={fieldErrors} name="description" />
        </label>
        <label className="wide">
          Реагирование
          <textarea
            value={form.response_summary || ""}
            onChange={(event) => update("response_summary", event.target.value)}
            maxLength={1000}
            {...fieldState("response_summary")}
          />
          <FieldError errors={fieldErrors} name="response_summary" />
        </label>
      </div>

      <div className="form-actions">
        <button className="primary-button">
          <Save size={18} />
          <span>Сохранить</span>
        </button>
      </div>
    </form>
  );
}
