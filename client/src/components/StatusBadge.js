const labels = {
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
  critical: "Критический",
  planned: "План",
  active: "Активно",
  completed: "Завершено",
  cancelled: "Отменено",
  internal: "Внутреннее",
  external: "Внешнее",
  new: "Новый",
  in_progress: "В работе",
  resolved: "Решен",
  false_alarm: "Ложный",
  perimeter: "Периметр",
  entry: "Вход",
  stage: "Сцена",
  backstage: "Backstage",
  evacuation: "Эвакуация",
  medical: "Медпункт",
  parking: "Парковка",
  ready: "Готова",
  limited: "Ограничена",
  closed: "Закрыта",
  scheduled: "Запланирован",
  on_shift: "На смене",
  standby: "Резерв",
  off_shift: "Смена завершена",
};

export default function StatusBadge({ value }) {
  return (
    <span className={`badge badge-${value}`}>{labels[value] || value}</span>
  );
}
