import { AlertTriangle, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import FieldError from "../components/FieldError.js";
import { toDateTimeInput } from "../utils/format.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateEvent,
} from "../utils/validation.js";

const blankEvent = {
  title: "",
  category: "",
  venue: "",
  address: "",
  starts_at: "",
  ends_at: "",
  expected_attendance: 100,
  access_type: "internal",
  risk_level: "medium",
  status: "planned",
  description: "",
};

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankEvent);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(Boolean(id));
  const editing = Boolean(id);

  useEffect(() => {
    if (!id) {
      return;
    }

    api
      .event(id)
      .then(({ item }) => {
        setForm({
          ...item,
          starts_at: toDateTimeInput(item.starts_at),
          ends_at: toDateTimeInput(item.ends_at),
        });
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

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
    const nextErrors = validateEvent(form);

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме перед сохранением.");
      return;
    }

    try {
      const result = editing
        ? await api.updateEvent(id, form)
        : await api.createEvent(form);
      navigate(`/events/${result.item.id}`);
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
          <p className="eyebrow">{editing ? "Редактирование" : "Создание"}</p>
          <h2>{editing ? "Карточка мероприятия" : "Новое мероприятие"}</h2>
        </div>
        <Link
          className="ghost-button"
          to={editing ? `/events/${id}` : "/events"}
        >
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
          Категория
          <input
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
            minLength={2}
            maxLength={80}
            required
            {...fieldState("category")}
          />
          <FieldError errors={fieldErrors} name="category" />
        </label>
        <label>
          Площадка
          <input
            value={form.venue}
            onChange={(event) => update("venue", event.target.value)}
            minLength={2}
            maxLength={140}
            required
            {...fieldState("venue")}
          />
          <FieldError errors={fieldErrors} name="venue" />
        </label>
        <label className="wide">
          Адрес
          <input
            value={form.address}
            onChange={(event) => update("address", event.target.value)}
            minLength={5}
            maxLength={220}
            required
            {...fieldState("address")}
          />
          <FieldError errors={fieldErrors} name="address" />
        </label>
        <label>
          Начало
          <input
            type="datetime-local"
            value={form.starts_at}
            onChange={(event) => update("starts_at", event.target.value)}
            required
            {...fieldState("starts_at")}
          />
          <FieldError errors={fieldErrors} name="starts_at" />
        </label>
        <label>
          Завершение
          <input
            type="datetime-local"
            value={form.ends_at}
            onChange={(event) => update("ends_at", event.target.value)}
            required
            {...fieldState("ends_at")}
          />
          <FieldError errors={fieldErrors} name="ends_at" />
        </label>
        <label>
          Участников
          <input
            type="number"
            min="1"
            value={form.expected_attendance}
            onChange={(event) =>
              update("expected_attendance", Number(event.target.value))
            }
            required
            {...fieldState("expected_attendance")}
          />
          <FieldError errors={fieldErrors} name="expected_attendance" />
        </label>
        <label>
          Тип доступа
          <select
            value={form.access_type}
            onChange={(event) => update("access_type", event.target.value)}
            {...fieldState("access_type")}
          >
            <option value="internal">Внутреннее</option>
            <option value="external">Внешнее</option>
          </select>
          <FieldError errors={fieldErrors} name="access_type" />
        </label>
        <label>
          Уровень риска
          <select
            value={form.risk_level}
            onChange={(event) => update("risk_level", event.target.value)}
            {...fieldState("risk_level")}
          >
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
            <option value="critical">Критический</option>
          </select>
          <FieldError errors={fieldErrors} name="risk_level" />
        </label>
        <label>
          Статус
          <select
            value={form.status}
            onChange={(event) => update("status", event.target.value)}
            {...fieldState("status")}
          >
            <option value="planned">План</option>
            <option value="active">Активно</option>
            <option value="completed">Завершено</option>
            <option value="cancelled">Отменено</option>
          </select>
          <FieldError errors={fieldErrors} name="status" />
        </label>
        <label className="wide">
          Описание мер безопасности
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
