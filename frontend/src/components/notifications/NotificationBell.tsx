import { Bell } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { NotificationList, useNotifications } from "./NotificationList";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unread = useNotifications().data?.unreadCount ?? 0;
  const close = () => setOpen(false);
  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative block"
      >
        <Bell />
        {unread > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1 text-xs text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 max-h-96 w-[min(20rem,85vw)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <NotificationList onOpen={close} />
          <Link to="/notifications" onClick={close} className="mt-2 block text-sm underline">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
