import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import { listNotifications, markAllRead, markRead } from "../../services/notification/notification.service";

export function useNotifications(page = 1, limit = 5) {
  const user = useAuth().user;
  return useQuery({
    queryKey: ["notifications", user?.id, page, limit],
    queryFn: () => listNotifications(page, limit),
  });
}

export function NotificationList({ page, limit, onOpen }: { page?: number; limit?: number; onOpen?: () => void }) {
  const query = useNotifications(page, limit);
  const client = useQueryClient();
  const navigate = useNavigate();
  const change = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onError: (e) => toast.error(getErrorMessage(e)),
    onSettled: () => client.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const data = query.data;
  if (query.isPending) return <p className="p-2 text-sm">Loading notifications…</p>;
  if (!data)
    return (
      <p role="alert" className="p-2 text-sm">
        {getErrorMessage(query.error)}
      </p>
    );
  if (data.notifications.length === 0) return <p className="p-2 text-sm">No notifications yet.</p>;
  return (
    <div className="space-y-1 text-sm">
      <button
        className="underline disabled:opacity-40"
        disabled={data.unreadCount === 0 || change.isPending}
        onClick={() => change.mutate(markAllRead)}
      >
        Mark all as read
      </button>
      {data.notifications.map((n) => (
        <button
          key={n.id}
          className={`block w-full rounded-md p-2 text-left ${n.isRead ? "" : "bg-teal-50 font-medium dark:bg-teal-950"}`}
          onClick={() => {
            if (!n.isRead) change.mutate(() => markRead(n.id));
            if (n.ticketId) {
              navigate(`/tickets/${n.ticketId}`);
              onOpen?.();
            }
          }}
        >
          <span className="block">
            {n.title}
            {!n.isRead && <span className="sr-only"> (unread)</span>}
          </span>
          <span className="block font-normal">{n.message}</span>
          <span className="block text-xs font-normal text-slate-500">{new Date(n.createdAt).toLocaleString()}</span>
        </button>
      ))}
    </div>
  );
}
