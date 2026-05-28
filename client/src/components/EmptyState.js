import { SearchX } from "lucide-react";

export default function EmptyState({
  title = "Нет данных",
  text = "Попробуйте изменить фильтры.",
}) {
  return (
    <div className="empty-state">
      <SearchX size={32} />
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  );
}
