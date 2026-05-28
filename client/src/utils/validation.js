const messages = {
  required: "Заполните поле",
  date: "Укажите корректную дату и время",
  dateOrder: "Дата завершения должна быть позже даты начала",
  phone: "Укажите телефон в формате +7 999 000-00-00",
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

function requireNumber(errors, form, field, min, max, label = "Число") {
  const value = Number(form[field]);

  if (!Number.isInteger(value)) {
    add(errors, field, `${label} должно быть целым числом`);
    return;
  }

  if (value < min || value > max) {
    add(errors, field, `${label} должно быть от ${min} до ${max}`);
  }
}

function requireDate(errors, form, field) {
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

function requireSelect(errors, form, field) {
  if (!text(form[field])) {
    add(errors, field, "Выберите значение");
  }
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
  requireText(errors, form, "identity", 3, 120, "Логин или email");
  requireText(errors, form, "password", 6, 120, "Пароль");
  return errors;
}

export function validateRegister(form) {
  const errors = {};
  requireText(errors, form, "username", 3, 40, "Логин");
  requireText(errors, form, "email", 5, 120, "Email");
  requireText(errors, form, "password", 6, 120, "Пароль");

  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(form.email))) {
    add(errors, "email", "Введите корректный email");
  }

  return errors;
}

export function validateEvent(form) {
  const errors = {};
  requireText(errors, form, "title", 3, 160, "Название");
  requireText(errors, form, "category", 2, 80, "Категория");
  requireText(errors, form, "venue", 2, 140, "Площадка");
  requireText(errors, form, "address", 5, 220, "Адрес");
  requireNumber(
    errors,
    form,
    "expected_attendance",
    1,
    500000,
    "Количество участников",
  );
  requireSelect(errors, form, "access_type");
  requireSelect(errors, form, "risk_level");
  requireSelect(errors, form, "status");
  requireText(errors, form, "description", 10, 2000, "Описание");

  const start = requireDate(errors, form, "starts_at");
  const end = requireDate(errors, form, "ends_at");

  if (start && end && end <= start) {
    add(errors, "ends_at", messages.dateOrder);
  }

  return errors;
}

export function validateZone(form) {
  const errors = {};
  requireSelect(errors, form, "event_id");
  requireText(errors, form, "name", 2, 120, "Название зоны");
  requireSelect(errors, form, "zone_type");
  requireNumber(errors, form, "capacity", 0, 500000, "Вместимость");
  requireText(
    errors,
    form,
    "responsible_unit",
    2,
    120,
    "Ответственное подразделение",
  );
  requireSelect(errors, form, "status");

  if (text(form.notes).length > 1000) {
    add(errors, "notes", "Примечание должно быть не длиннее 1000 символов");
  }

  return errors;
}

export function validateIncident(form) {
  const errors = {};
  requireSelect(errors, form, "event_id");
  requireText(errors, form, "title", 3, 160, "Название");
  requireSelect(errors, form, "incident_type");
  requireSelect(errors, form, "severity");
  requireSelect(errors, form, "status");
  requireDate(errors, form, "reported_at");
  requireText(errors, form, "description", 10, 2000, "Описание");

  if (text(form.response_summary).length > 1000) {
    add(
      errors,
      "response_summary",
      "Реагирование должно быть не длиннее 1000 символов",
    );
  }

  return errors;
}

export function validatePersonnel(form) {
  const errors = {};
  requireSelect(errors, form, "event_id");
  requireText(errors, form, "full_name", 3, 120, "ФИО");
  requireText(errors, form, "role", 2, 80, "Роль");
  requireText(errors, form, "unit", 2, 100, "Подразделение");
  requireText(errors, form, "phone", 5, 40, "Телефон");
  requireSelect(errors, form, "status");

  if (form.phone && !/^\+?[0-9\s().-]{5,40}$/.test(text(form.phone))) {
    add(errors, "phone", messages.phone);
  }

  const start = requireDate(errors, form, "shift_start");
  const end = requireDate(errors, form, "shift_end");

  if (start && end && end <= start) {
    add(errors, "shift_end", messages.dateOrder);
  }

  return errors;
}
