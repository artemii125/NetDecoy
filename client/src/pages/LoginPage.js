import { AlertTriangle, LogIn } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import FieldError from "../components/FieldError.js";
import { useAuth } from "../state/AuthContext.js";
import {
  hasErrors,
  serverDetailsToFieldErrors,
  validateLogin,
} from "../utils/validation.js";

export default function LoginPage() {
  const auth = useAuth();
  const location = useLocation();
  const [identity, setIdentity] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (auth.isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || "/"} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const nextErrors = validateLogin({ identity, password });

    if (hasErrors(nextErrors)) {
      setFieldErrors(nextErrors);
      setError("Исправьте ошибки в форме входа.");
      return;
    }

    setLoading(true);

    try {
      await auth.login(identity, password);
    } catch (requestError) {
      setFieldErrors(serverDetailsToFieldErrors(requestError.details));
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function updateIdentity(value) {
    setIdentity(value);
    setFieldErrors((current) => ({ ...current, identity: undefined }));
  }

  function updatePassword(value) {
    setPassword(value);
    setFieldErrors((current) => ({ ...current, password: undefined }));
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <p className="eyebrow">EventSecure</p>
        <h1>Вход в систему</h1>

        {error && (
          <div className="notice notice-danger">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        <label>
          Логин или email
          <input
            value={identity}
            onChange={(event) => updateIdentity(event.target.value)}
            autoComplete="username"
            minLength={3}
            maxLength={120}
            className={fieldErrors.identity ? "input-invalid" : undefined}
            aria-invalid={Boolean(fieldErrors.identity)}
          />
          <FieldError errors={fieldErrors} name="identity" />
        </label>
        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(event) => updatePassword(event.target.value)}
            autoComplete="current-password"
            minLength={6}
            maxLength={120}
            className={fieldErrors.password ? "input-invalid" : undefined}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          <FieldError errors={fieldErrors} name="password" />
        </label>

        <button className="primary-button" disabled={loading}>
          <LogIn size={18} />
          <span>{loading ? "Проверка..." : "Войти"}</span>
        </button>

        <p className="auth-hint">
          Нет учетной записи? <Link to="/register">Зарегистрироваться</Link>
        </p>
      </form>
    </div>
  );
}
