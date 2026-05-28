import {
  AlertTriangle,
  Edit,
  MapPinned,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import FieldError from "../components/FieldError.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateZone,
} from "../utils/validation.js";

const blankZone = {
  event_id: "",
  name: "",
  zone_type: "entry",
  capacity: 0,
  responsible_unit: "",
  status: "ready",
  notes: "",
};

export default function ZonesPage() {
  const auth = useAuth();
  const [events, setEvents] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(blankZone);
  const [selectedZone, setSelectedZone] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formMode, setFormMode] = useState("hidden");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    Promise.all([api.events({ limit: 50 }), api.zones({ limit: 100 })])
      .then(([eventsResult, zonesResult]) => {
        setEvents(eventsResult.items);
        setZones(zonesResult.items);
        setSelectedZone((current) => {
          if (!current) {
            return null;
          }

          return (
            zonesResult.items.find((zone) => zone.id === current.id) || null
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
    setSelectedZone(null);
    setFieldErrors({});
    setError("");
    setForm({ ...blankZone, event_id: String(events[0]?.id || "") });
    setFormMode("create");
  }

  function edit(zone) {
    setSelectedZone(zone);
    setEditingId(zone.id);
    setFormMode("edit");
    setForm({
      event_id: String(zone.event_id),
      name: zone.name,
      zone_type: zone.zone_type,
      capacity: zone.capacity,
      responsible_unit: zone.responsible_unit,
      status: zone.status,
      notes: zone.notes || "",
    });
  }

  function cancel() {
    setEditingId(null);
    setFieldErrors({});
    setError("");
    setForm({ ...blankZone, event_id: String(events[0]?.id || "") });
    setFormMode("hidden");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const nextErrors = validateZone(form);

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме перед сохранением.");
      return;
    }

    const payload = {
      ...form,
      event_id: Number(form.event_id),
      capacity: Number(form.capacity),
    };

    try {
      if (editingId) {
        await api.updateZone(editingId, payload);
      } else {
        await api.createZone(payload);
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
    if (!window.confirm("Удалить зону безопасности?")) {
      return;
    }

    try {
      await api.deleteZone(id);
      setSelectedZone(null);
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

      {selectedZone && (
        <section className="panel detail-head">
          <div>
            <div className="card-topline">
              <StatusBadge value={selectedZone.zone_type} />
              <StatusBadge value={selectedZone.status} />
            </div>
            <h2>{selectedZone.name}</h2>
            <p>{selectedZone.notes || "Примечание не указано."}</p>
            <dl className="details-grid">
              <div>
                <dt>Мероприятие</dt>
                <dd>{selectedZone.event_title}</dd>
              </div>
              <div>
                <dt>Вместимость</dt>
                <dd>{selectedZone.capacity.toLocaleString("ru-RU")}</dd>
              </div>
              <div>
                <dt>Ответственный</dt>
                <dd>{selectedZone.responsible_unit}</dd>
              </div>
            </dl>
          </div>
          <div className="detail-actions">
            {auth.canManage && (
              <button
                className="primary-button"
                onClick={() => edit(selectedZone)}
              >
                <Edit size={18} />
                <span>Редактировать</span>
              </button>
            )}
            {auth.canDelete && (
              <button
                className="ghost-button danger"
                onClick={() => remove(selectedZone.id)}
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
              <p className="eyebrow">Контроль территории</p>
              <h2>
                {editingId ? "Редактирование зоны" : "Новая зона безопасности"}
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
              Название зоны
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                minLength={2}
                maxLength={120}
                required
                {...fieldState("name")}
              />
              <FieldError errors={fieldErrors} name="name" />
            </label>
            <label>
              Тип зоны
              <select
                value={form.zone_type}
                onChange={(event) => update("zone_type", event.target.value)}
                {...fieldState("zone_type")}
              >
                <option value="perimeter">Периметр</option>
                <option value="entry">Вход</option>
                <option value="stage">Сцена</option>
                <option value="backstage">Backstage</option>
                <option value="evacuation">Эвакуация</option>
                <option value="medical">Медпункт</option>
                <option value="parking">Парковка</option>
              </select>
              <FieldError errors={fieldErrors} name="zone_type" />
            </label>
            <label>
              Вместимость
              <input
                type="number"
                min="0"
                max="500000"
                value={form.capacity}
                onChange={(event) =>
                  update("capacity", Number(event.target.value))
                }
                {...fieldState("capacity")}
              />
              <FieldError errors={fieldErrors} name="capacity" />
            </label>
            <label>
              Ответственное подразделение
              <input
                value={form.responsible_unit}
                onChange={(event) =>
                  update("responsible_unit", event.target.value)
                }
                minLength={2}
                maxLength={120}
                required
                {...fieldState("responsible_unit")}
              />
              <FieldError errors={fieldErrors} name="responsible_unit" />
            </label>
            <label>
              Статус
              <select
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                {...fieldState("status")}
              >
                <option value="ready">Готова</option>
                <option value="limited">Ограничена</option>
                <option value="closed">Закрыта</option>
              </select>
              <FieldError errors={fieldErrors} name="status" />
            </label>
            <label className="wide">
              Примечание
              <textarea
                value={form.notes || ""}
                onChange={(event) => update("notes", event.target.value)}
                maxLength={1000}
                {...fieldState("notes")}
              />
              <FieldError errors={fieldErrors} name="notes" />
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
            <MapPinned size={20} />
            Зоны контроля
          </h2>
          {auth.canManage && (
            <button className="primary-button" onClick={startCreate}>
              <Plus size={18} />
              <span>Добавить</span>
            </button>
          )}
        </div>
        {loading ? (
          <p>Загрузка зон...</p>
        ) : zones.length === 0 ? (
          <EmptyState title="Зоны не найдены" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Зона</th>
                  <th>Мероприятие</th>
                  <th>Тип</th>
                  <th>Вместимость</th>
                  <th>Ответственный</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((zone) => (
                  <tr
                    key={zone.id}
                    className="clickable-row"
                    tabIndex={0}
                    role="button"
                    onClick={() => setSelectedZone(zone)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedZone(zone);
                      }
                    }}
                  >
                    <td>
                      <strong>{zone.name}</strong>
                      <small>{zone.notes || "—"}</small>
                    </td>
                    <td>{zone.event_title}</td>
                    <td>{zone.zone_type}</td>
                    <td>{zone.capacity.toLocaleString("ru-RU")}</td>
                    <td>{zone.responsible_unit}</td>
                    <td>
                      <StatusBadge value={zone.status} />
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
