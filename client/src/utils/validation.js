const messages = {
  required: "Заполните поле",
  email: "Введите корректный email",
  integer: "Значение должно быть целым числом",
  port: "Порт должен быть от 1 до 65535",
  delay: "Задержка должна быть от 0 до 10000 мс",
  shortPassword: "Пароль должен содержать минимум 6 символов",
  date: "Укажите корректную дату и время",
};

function text(value) {
  return String(value ?? "").trim();
}

function add(errors, field, message) {
  if (!errors[field]) {
    errors[field] = message;
  }
}

function requireText(errors, form, field, min, max, label = "Значение") {
  const value = text(form[field]);

  if (!value) {
    add(errors, field, messages.required);
    return;
  }

  if (value.length < min) {
    add(errors, field, `${label} должно быть не короче ${min} символов`);
  }

  if (value.length > max) {
    add(errors, field, `${label} должно быть не длиннее ${max} символов`);
  }
}

function requireEmail(errors, form, field) {
  const value = text(form[field]);

  if (!value) {
    add(errors, field, messages.required);
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    add(errors, field, messages.email);
  }
}

function requireInteger(errors, form, field, min, max, label = "Число") {
  const raw = text(form[field]);

  if (!raw) {
    add(errors, field, messages.required);
    return;
  }

  const value = Number(raw);

  if (!Number.isInteger(value)) {
    add(errors, field, messages.integer);
    return;
  }

  if (value < min || value > max) {
    add(errors, field, label === "Порт" ? messages.port : `${label} должно быть от ${min} до ${max}`);
  }
}

function requireSelect(errors, form, field) {
  if (!text(form[field])) {
    add(errors, field, messages.required);
  }
}

function requireDateTime(errors, form, field) {
  const value = text(form[field]);

  if (!value) {
    add(errors, field, messages.required);
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    add(errors, field, messages.date);
    return null;
  }

  return date;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

export function serverDetailsToFieldErrors(details) {
  if (!Array.isArray(details)) {
    return {};
  }

  return details.reduce((errors, detail) => {
    if (detail?.path) {
      errors[detail.path] = detail.message || "Некорректное значение";
    }

    return errors;
  }, {});
}

export function validateLogin(form) {
  const errors = {};
  requireText(errors, form, "identity", 1, 120, "Логин или email");
  requireText(errors, form, "password", 6, 120, "Пароль");
  return errors;
}

export function validateRegister(form) {
  const errors = {};
  requireText(errors, form, "username", 3, 40, "Логин");
  requireEmail(errors, form, "email");
  requireText(errors, form, "password", 6, 120, "Пароль");
  return errors;
}

export function validateService(form) {
  const errors = {};
  requireText(errors, form, "name", 3, 120, "Название");
  requireSelect(errors, form, "service_type");
  requireInteger(errors, form, "listen_port", 1, 65535, "Порт");
  requireSelect(errors, form, "risk_level");
  requireInteger(errors, form, "response_delay_ms", 0, 10000, "Задержка");

  if (text(form.banner).length > 1000) {
    add(errors, "banner", "Баннер должен быть не длиннее 1000 символов");
  }

  if (text(form.notes).length > 2000) {
    add(errors, "notes", "Описание должно быть не длиннее 2000 символов");
  }

  return errors;
}

export function validateRule(form) {
  const errors = {};
  requireText(errors, form, "name", 3, 120, "Название правила");
  requireInteger(errors, form, "window_seconds", 10, 86400, "Окно анализа");
  requireInteger(errors, form, "min_attempts", 1, 10000, "Минимум попыток");
  requireInteger(errors, form, "min_distinct_ports", 1, 65535, "Минимум портов");
  requireSelect(errors, form, "severity");

  if (text(form.description).length > 2000) {
    add(errors, "description", "Описание должно быть не длиннее 2000 символов");
  }

  return errors;
}

export function validateUser(form) {
  const errors = {};
  requireSelect(errors, form, "role");
  if (!["true", "false", true, false].includes(form.is_active)) {
    add(errors, "is_active", "Укажите состояние пользователя");
  }
  return errors;
}

export function requireDateRange(errors, startField, endField, form) {
  const start = requireDateTime(errors, form, startField);
  const end = requireDateTime(errors, form, endField);

  if (start && end && end <= start) {
    add(errors, endField, "Дата завершения должна быть позже даты начала");
  }

  return { start, end };
}
