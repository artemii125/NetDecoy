import {
  AlertTriangle,
  Edit,
  Plus,
  Save,
  Trash2,
  UserRoundPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import FieldError from "../components/FieldError.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import { formatDateTime, toDateTimeInput } from "../utils/format.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validatePersonnel,
} from "../utils/validation.js";

const blankPerson = {
  event_id: "",
  full_name: "",
  role: "",
  unit: "",
  phone: "",
  shift_start: "",
  shift_end: "",
  status: "scheduled",
};

export default function PersonnelPage() {
  const auth = useAuth();
  const [events, setEvents] = useState([]);
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState(blankPerson);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formMode, setFormMode] = useState("hidden");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    Promise.all([api.events({ limit: 50 }), api.personnel({ limit: 100 })])
      .then(([eventsResult, peopleResult]) => {
        setEvents(eventsResult.items);
        setPeople(peopleResult.items);
        setSelectedPerson((current) => {
          if (!current) {
            return null;
          }

          return (
            peopleResult.items.find((person) => person.id === current.id) ||
            null
          );
        });
        setForm((current) => ({
          ...current,
          event_id: current.event_id || String(eventsResult.items[0]?.id || ""),
        }));
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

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

  function startCreate() {
    setEditingId(null);
    setSelectedPerson(null);
    setFieldErrors({});
    setError("");
    setForm({ ...blankPerson, event_id: String(events[0]?.id || "") });
    setFormMode("create");
  }

  function edit(person) {
    setSelectedPerson(person);
    setEditingId(person.id);
    setFormMode("edit");
    setForm({
      event_id: String(person.event_id),
      full_name: person.full_name,
      role: person.role,
      unit: person.unit,
      phone: person.phone,
      shift_start: toDateTimeInput(person.shift_start),
      shift_end: toDateTimeInput(person.shift_end),
      status: person.status,
    });
  }

  function cancel() {
    setEditingId(null);
    setFieldErrors({});
    setError("");
    setForm({ ...blankPerson, event_id: String(events[0]?.id || "") });
    setFormMode("hidden");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const nextErrors = validatePersonnel(form);

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме перед сохранением.");
      return;
    }

    const payload = {
      ...form,
      event_id: Number(form.event_id),
    };

    try {
      if (editingId) {
        await api.updatePerson(editingId, payload);
      } else {
        await api.createPerson(payload);
      }
      cancel();
      load();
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

  async function remove(id) {
    if (!window.confirm("Удалить сотрудника из плана?")) {
      return;
    }

    try {
      await api.deletePerson(id);
      setSelectedPerson(null);
      load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="stack">
      {error && (
        <div className="notice notice-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {selectedPerson && (
        <section className="panel detail-head">
          <div>
            <div className="card-topline">
              <StatusBadge value={selectedPerson.status} />
            </div>
            <h2>{selectedPerson.full_name}</h2>
            <p>
              {selectedPerson.role} · {selectedPerson.unit}
            </p>
            <dl className="details-grid">
              <div>
                <dt>Мероприятие</dt>
                <dd>{selectedPerson.event_title}</dd>
              </div>
              <div>
                <dt>Телефон</dt>
                <dd>{selectedPerson.phone}</dd>
              </div>
              <div>
                <dt>Смена</dt>
                <dd>
                  {formatDateTime(selectedPerson.shift_start)} -{" "}
                  {formatDateTime(selectedPerson.shift_end)}
                </dd>
              </div>
            </dl>
          </div>
          <div className="detail-actions">
            {auth.canManage && (
              <button
                className="primary-button"
                onClick={() => edit(selectedPerson)}
              >
                <Edit size={18} />
                <span>Редактировать</span>
              </button>
            )}
            {auth.canDelete && (
              <button
                className="ghost-button danger"
                onClick={() => remove(selectedPerson.id)}
              >
                <Trash2 size={18} />
                <span>Удалить</span>
              </button>
            )}
          </div>
        </section>
      )}

      {auth.canManage && formMode !== "hidden" && (
        <form className="panel form-panel" onSubmit={submit} noValidate>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Смены и ответственные</p>
              <h2>
                {editingId
                  ? "Редактирование сотрудника"
                  : "Добавить сотрудника"}
              </h2>
            </div>
            {formMode !== "hidden" && (
              <button type="button" className="ghost-button" onClick={cancel}>
                <X size={17} />
                <span>Отмена</span>
              </button>
            )}
          </div>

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
              ФИО
              <input
                value={form.full_name}
                onChange={(event) => update("full_name", event.target.value)}
                minLength={3}
                maxLength={120}
                required
                {...fieldState("full_name")}
              />
              <FieldError errors={fieldErrors} name="full_name" />
            </label>
            <label>
              Роль
              <input
                value={form.role}
                onChange={(event) => update("role", event.target.value)}
                minLength={2}
                maxLength={80}
                required
                {...fieldState("role")}
              />
              <FieldError errors={fieldErrors} name="role" />
            </label>
            <label>
              Подразделение
              <input
                value={form.unit}
                onChange={(event) => update("unit", event.target.value)}
                minLength={2}
                maxLength={100}
                required
                {...fieldState("unit")}
              />
              <FieldError errors={fieldErrors} name="unit" />
            </label>
            <label>
              Телефон
              <input
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder="+7 999 000-00-00"
                minLength={5}
                maxLength={40}
                required
                {...fieldState("phone")}
              />
              <FieldError errors={fieldErrors} name="phone" />
            </label>
            <label>
              Начало смены
              <input
                type="datetime-local"
                value={form.shift_start}
                onChange={(event) => update("shift_start", event.target.value)}
                required
                {...fieldState("shift_start")}
              />
              <FieldError errors={fieldErrors} name="shift_start" />
            </label>
            <label>
              Конец смены
              <input
                type="datetime-local"
                value={form.shift_end}
                onChange={(event) => update("shift_end", event.target.value)}
                required
                {...fieldState("shift_end")}
              />
              <FieldError errors={fieldErrors} name="shift_end" />
            </label>
            <label>
              Статус
              <select
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                {...fieldState("status")}
              >
                <option value="scheduled">Запланирован</option>
                <option value="on_shift">На смене</option>
                <option value="standby">Резерв</option>
                <option value="off_shift">Смена завершена</option>
              </select>
              <FieldError errors={fieldErrors} name="status" />
            </label>
          </div>

          <div className="form-actions">
            <button className="primary-button">
              <Save size={18} />
              <span>Сохранить</span>
            </button>
          </div>
        </form>
      )}

      <section className="panel">
        <div className="panel-heading">
          <h2>
            <UserRoundPlus size={20} />
            Состав смен
          </h2>
          {auth.canManage && (
            <button className="primary-button" onClick={startCreate}>
              <Plus size={18} />
              <span>Добавить</span>
            </button>
          )}
        </div>
        {loading ? (
          <p>Загрузка персонала...</p>
        ) : people.length === 0 ? (
          <EmptyState title="Сотрудники не найдены" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Сотрудник</th>
                  <th>Мероприятие</th>
                  <th>Подразделение</th>
                  <th>Смена</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => (
                  <tr
                    key={person.id}
                    className="clickable-row"
                    tabIndex={0}
                    role="button"
                    onClick={() => setSelectedPerson(person)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedPerson(person);
                      }
                    }}
                  >
                    <td>
                      <strong>{person.full_name}</strong>
                      <small>
                        {person.role} · {person.phone}
                      </small>
                    </td>
                    <td>{person.event_title}</td>
                    <td>{person.unit}</td>
                    <td>
                      {formatDateTime(person.shift_start)}
                      <br />
                      {formatDateTime(person.shift_end)}
                    </td>
                    <td>
                      <StatusBadge value={person.status} />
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
