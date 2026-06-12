import { AlertTriangle, ArrowLeft, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import FieldError from "../components/FieldError.js";
import { useAuth } from "../state/AuthContext.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateService,
} from "../utils/validation.js";

const blankForm = {
  name: "",
  service_type: "ssh",
  protocol: "tcp",
  listen_port: "2222",
  enabled: true,
  risk_level: "medium",
  banner: "",
  response_delay_ms: "150",
  notes: "",
};

export default function ServiceForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const auth = useAuth();
  const [form, setForm] = useState(blankForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!auth.canManage || !editing) {
      return;
    }

    api
      .service(id)
      .then(({ item }) => {
        setForm({
          name: item.name || "",
          service_type: item.service_type || "ssh",
          protocol: item.protocol || "tcp",
          listen_port: String(item.listen_port || ""),
          enabled: Boolean(item.enabled),
          risk_level: item.risk_level || "medium",
          banner: item.banner || "",
          response_delay_ms: String(item.response_delay_ms ?? 150),
          notes: item.notes || "",
        });
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [auth.canManage, editing, id]);

  if (!auth.canManage) {
    return <Navigate to="/services" replace />;
  }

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

    const nextErrors = validateService(form);
    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Проверьте поля формы.");
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      listen_port: Number(form.listen_port),
      response_delay_ms: Number(form.response_delay_ms),
      enabled: Boolean(form.enabled),
    };

    try {
      const result = editing
        ? await api.updateService(id, payload)
        : await api.createService(payload);
      navigate(`/services/${result.item.id}`);
    } catch (requestError) {
      setFieldErrors(serverDetailsToFieldErrors(requestError.details));
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="panel">Загрузка формы...</div>;
  }

  return (
    <div className="stack">
      <Link className="ghost-button fit-button" to={editing ? `/services/${id}` : "/services"}>
        <ArrowLeft size={17} />
        <span>Назад</span>
      </Link>

      <section className="panel form-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Приманка</p>
            <h2>{editing ? "Редактирование приманки" : "Новая приманка"}</h2>
          </div>
        </div>

        {error && (
          <div className="notice notice-danger">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <label className="wide">
            Название
            <input
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              maxLength={120}
              className={fieldErrors.name ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            <FieldError errors={fieldErrors} name="name" />
          </label>

          <label>
            Тип сервиса
            <select
              value={form.service_type}
              onChange={(event) => update("service_type", event.target.value)}
            >
              <option value="ssh">SSH</option>
              <option value="ftp">FTP</option>
              <option value="telnet">Telnet</option>
              <option value="http">HTTP</option>
              <option value="https">HTTPS</option>
              <option value="rdp">RDP</option>
              <option value="smb">SMB</option>
              <option value="custom">Пользовательский</option>
            </select>
            <FieldError errors={fieldErrors} name="service_type" />
          </label>

          <label>
            Протокол
            <select value={form.protocol} disabled>
              <option value="tcp">TCP</option>
            </select>
          </label>

          <label>
            Порт прослушивания
            <input
              type="number"
              value={form.listen_port}
              onChange={(event) => update("listen_port", event.target.value)}
              min={1}
              max={65535}
              className={fieldErrors.listen_port ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.listen_port)}
            />
            <FieldError errors={fieldErrors} name="listen_port" />
          </label>

          <label>
            Уровень риска
            <select
              value={form.risk_level}
              onChange={(event) => update("risk_level", event.target.value)}
            >
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
              <option value="critical">Критический</option>
            </select>
            <FieldError errors={fieldErrors} name="risk_level" />
          </label>

          <label>
            Задержка ответа, мс
            <input
              type="number"
              value={form.response_delay_ms}
              onChange={(event) => update("response_delay_ms", event.target.value)}
              min={0}
              max={10000}
              className={fieldErrors.response_delay_ms ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.response_delay_ms)}
            />
            <FieldError errors={fieldErrors} name="response_delay_ms" />
          </label>

          <label className="wide">
            Баннер
            <textarea
              value={form.banner}
              onChange={(event) => update("banner", event.target.value)}
              maxLength={1000}
              className={fieldErrors.banner ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.banner)}
            />
            <FieldError errors={fieldErrors} name="banner" />
          </label>

          <label className="wide">
            Заметки
            <textarea
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              maxLength={2000}
              className={fieldErrors.notes ? "input-invalid" : undefined}
              aria-invalid={Boolean(fieldErrors.notes)}
            />
            <FieldError errors={fieldErrors} name="notes" />
          </label>

          <label className="wide checkbox-row">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(event) => update("enabled", event.target.checked)}
            />
            <span>Приманка включена</span>
          </label>

          <div className="form-actions wide">
            <button className="primary-button" disabled={saving}>
              <Save size={18} />
              <span>{saving ? "Сохранение..." : "Сохранить"}</span>
            </button>
            <Link className="ghost-button" to={editing ? `/services/${id}` : "/services"}>
              Отмена
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
