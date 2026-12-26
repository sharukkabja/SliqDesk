import { useState } from "react";
import { NotificationList, useNotifications } from "../../components/notifications/NotificationList";
import { button } from "../../components/tickets/shared";

export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const total = useNotifications(page, 20).data?.pagination.totalPages ?? 1;
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <NotificationList page={page} limit={20} />
      {total > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          Page {page} of {total}
          <button className={button} disabled={page >= total} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
