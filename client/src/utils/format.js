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

export function toDateTimeInput(value) {
  if (!value) {
    return "";
  }

  return value.slice(0, 16);
}

export function roleName(role) {
  return (
    {
      admin: "Администратор",
      coordinator: "Координатор",
      operator: "Оператор",
    }[role] || role
  );
}
