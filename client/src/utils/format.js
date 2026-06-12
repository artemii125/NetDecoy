const serviceTypeLabels = {
  ssh: "SSH",
  ftp: "FTP",
  telnet: "Telnet",
  http: "HTTP",
  https: "HTTPS",
  rdp: "RDP",
  smb: "SMB",
  custom: "Пользовательский",
};

const riskLabels = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
  critical: "Критический",
};

const alertStatusLabels = {
  open: "Открыт",
  acknowledged: "Взято в работу",
  closed: "Закрыт",
};

const listenerStateLabels = {
  starting: "Запуск",
  listening: "Слушает",
  stopped: "Остановлен",
  error: "Ошибка",
};

const eventTypeLabels = {
  connection: "Подключение",
  payload: "Запрос",
  closed: "Закрытие",
  error: "Ошибка",
  manual: "Ручная запись",
};

export function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDate(value) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export function formatNumber(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat("ru-RU").format(number);
}

export function formatBytes(value) {
  const number = Number(value || 0);

  if (number < 1024) {
    return `${number} Б`;
  }

  if (number < 1024 * 1024) {
    return `${(number / 1024).toFixed(1)} КБ`;
  }

  return `${(number / (1024 * 1024)).toFixed(1)} МБ`;
}

export function truncate(value, length = 120) {
  const text = String(value || "");
  if (text.length <= length) {
    return text;
  }

  return `${text.slice(0, Math.max(length - 1, 1))}…`;
}

export function roleName(role) {
  return {
    admin: "Администратор",
    coordinator: "Аналитик ИБ",
    operator: "Оператор",
  }[role] || role;
}

export function serviceTypeLabel(value) {
  return serviceTypeLabels[value] || value;
}

export function riskLabel(value) {
  return riskLabels[value] || value;
}

export function alertStatusLabel(value) {
  return alertStatusLabels[value] || value;
}

export function listenerStateLabel(value) {
  return listenerStateLabels[value] || value;
}

export function eventTypeLabel(value) {
  return eventTypeLabels[value] || value;
}
