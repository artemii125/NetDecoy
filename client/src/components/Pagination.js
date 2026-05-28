import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, limit, total, onPage }) {
  const pages = Math.max(Math.ceil(total / limit), 1);

  return (
    <div className="pagination">
      <span>
        Страница {page} из {pages}. Всего: {total}
      </span>
      <div className="pagination-actions">
        <button
          className="icon-button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          title="Назад"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          className="icon-button"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
          title="Вперед"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
