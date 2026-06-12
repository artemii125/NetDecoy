import { AlertTriangle, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import FieldError from "../components/FieldError.js";
import { useAuth } from "../state/AuthContext.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateRegister,
} from "../utils/validation.js";

export default function RegisterPage() {
  const auth = useAuth();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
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
    const nextErrors = validateRegister(form);

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме регистрации.");
      return;
    }

    setLoading(true);

    try {
      await auth.register(form);
    } catch (requestError) {
      setFieldErrors(serverDetailsToFieldErrors(requestError.details));
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function fieldState(name) {
    return {
      className: fieldErrors[name] ? "input-invalid" : undefined,
      "aria-invalid": Boolean(fieldErrors[name]),
    };
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <p className="eyebrow">NetDecoy · новая учетная запись</p>
        <h1>Регистрация</h1>

        {error && (
          <div className="notice notice-danger">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        <label>
          Логин
          <input
            value={form.username}
            onChange={(event) => update("username", event.target.value)}
            minLength={3}
            maxLength={40}
            {...fieldState("username")}
          />
          <FieldError errors={fieldErrors} name="username" />
        </label>
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            maxLength={120}
            {...fieldState("email")}
          />
          <FieldError errors={fieldErrors} name="email" />
        </label>
        <label>
          Пароль
          <input
            type="password"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            minLength={6}
            maxLength={120}
            {...fieldState("password")}
          />
          <FieldError errors={fieldErrors} name="password" />
        </label>

        <button className="primary-button" disabled={loading}>
          <UserPlus size={18} />
          <span>{loading ? "Создание..." : "Создать аккаунт"}</span>
        </button>

        <p className="auth-hint">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
