import { SearchX } from "lucide-react";

export default function EmptyState({
  title = "Ничего не найдено",
  text = "Попробуйте изменить фильтры или добавить запись.",
}) {
  return (
    <div className="empty-state">
      <SearchX size={32} />
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  );
}
