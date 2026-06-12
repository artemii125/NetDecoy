import { AlertTriangle, Edit, Plus, Save, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api.js";
import EmptyState from "../components/EmptyState.js";
import FieldError from "../components/FieldError.js";
import Pagination from "../components/Pagination.js";
import StatusBadge from "../components/StatusBadge.js";
import { useAuth } from "../state/AuthContext.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateRule,
} from "../utils/validation.js";

const blankForm = {
  name: "",
  window_seconds: "300",
  min_attempts: "4",
  min_distinct_ports: "3",
  severity: "high",
  enabled: true,
  description: "",
};

export default function RulesPage() {
  const auth = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], page: 1, limit: 10, total: 0 });
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    api
      .rules({ page, limit: 10 })
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [page]);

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

  function startEdit(rule) {
    setEditingId(rule.id);
    setForm({
      name: rule.name || "",
      window_seconds: String(rule.window_seconds || 300),
      min_attempts: String(rule.min_attempts || 4),
      min_distinct_ports: String(rule.min_distinct_ports || 3),
      severity: rule.severity || "high",
      enabled: Boolean(rule.enabled),
      description: rule.description || "",
    });
    setFieldErrors({});
    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(blankForm);
    setFieldErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const nextErrors = validateRule(form);
    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Проверьте параметры правила.");
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      window_seconds: Number(form.window_seconds),
      min_attempts: Number(form.min_attempts),
      min_distinct_ports: Number(form.min_distinct_ports),
      enabled: Boolean(form.enabled),
    };

    try {
      if (editingId) {
        await api.updateRule(editingId, payload);
      } else {
        await api.createRule(payload);
      }
      resetForm();
      load();
    } catch (requestError) {
      setFieldErrors(serverDetailsToFieldErrors(requestError.details));
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeRule(id) {
    if (!window.confirm("Удалить правило обнаружения?")) {
      return;
    }

    try {
      await api.deleteRule(id);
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

      {auth.canManage && (
        <section className="panel form-panel">
          <div className="panel-heading compact">
            <h2>{editingId ? "Редактирование правила" : "Новое правило обнаружения"}</h2>
          </div>
          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <label className="wide">
              Название
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                className={fieldErrors.name ? "input-invalid" : undefined}
              />
              <FieldError errors={fieldErrors} name="name" />
            </label>
            <label>
              Окно анализа, секунд
              <input
                type="number"
                min={10}
                max={86400}
                value={form.window_seconds}
                onChange={(event) => update("window_seconds", event.target.value)}
                className={fieldErrors.window_seconds ? "input-invalid" : undefined}
              />
              <FieldError errors={fieldErrors} name="window_seconds" />
            </label>
            <label>
              Минимум попыток
              <input
                type="number"
                min={1}
                max={10000}
                value={form.min_attempts}
                onChange={(event) => update("min_attempts", event.target.value)}
                className={fieldErrors.min_attempts ? "input-invalid" : undefined}
              />
              <FieldError errors={fieldErrors} name="min_attempts" />
            </label>
            <label>
              Минимум разных портов
              <input
                type="number"
                min={1}
                max={65535}
                value={form.min_distinct_ports}
                onChange={(event) => update("min_distinct_ports", event.target.value)}
                className={fieldErrors.min_distinct_ports ? "input-invalid" : undefined}
              />
              <FieldError errors={fieldErrors} name="min_distinct_ports" />
            </label>
            <label>
              Критичность
              <select value={form.severity} onChange={(event) => update("severity", event.target.value)}>
                <option value="low">Низкая</option>
                <option value="medium">Средняя</option>
                <option value="high">Высокая</option>
                <option value="critical">Критическая</option>
              </select>
              <FieldError errors={fieldErrors} name="severity" />
            </label>
            <label className="wide">
              Описание
              <textarea
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                className={fieldErrors.description ? "input-invalid" : undefined}
              />
              <FieldError errors={fieldErrors} name="description" />
            </label>
            <label className="wide checkbox-row">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(event) => update("enabled", event.target.checked)}
              />
              <span>Правило включено</span>
            </label>
            <div className="form-actions wide">
              <button className="primary-button" disabled={saving}>
                {editingId ? <Save size={18} /> : <Plus size={18} />}
                <span>{saving ? "Сохранение..." : editingId ? "Сохранить" : "Добавить"}</span>
              </button>
              {editingId && (
                <button className="ghost-button" type="button" onClick={resetForm}>
                  <X size={18} />
                  <span>Отмена</span>
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Анализ</p>
            <h2>Правила корреляции событий</h2>
          </div>
        </div>
        {loading ? (
          <p>Загрузка правил...</p>
        ) : data.items.length === 0 ? (
          <EmptyState title="Правила не созданы" text="Добавьте правило для автоматического обнаружения сканирования." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Правило</th>
                  <th>Окно</th>
                  <th>Порог</th>
                  <th>Критичность</th>
                  <th>Статус</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <strong>{rule.name}</strong>
                      <small>{rule.description || "—"}</small>
                    </td>
                    <td>{rule.window_seconds} сек.</td>
                    <td>
                      {rule.min_attempts} попыток / {rule.min_distinct_ports} портов
                    </td>
                    <td>
                      <StatusBadge value={rule.severity} kind="risk" />
                    </td>
                    <td>
                      <StatusBadge
                        value={rule.enabled ? "enabled" : "disabled"}
                        kind="enabled"
                      />
                    </td>
                    <td className="row-actions">
                      {auth.canManage && (
                        <button className="icon-button" onClick={() => startEdit(rule)} title="Редактировать">
                          <Edit size={17} />
                        </button>
                      )}
                      {auth.canDelete && (
                        <button
                          className="icon-button danger"
                          onClick={() => removeRule(rule.id)}
                          title="Удалить"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
    </div>
  );
}
