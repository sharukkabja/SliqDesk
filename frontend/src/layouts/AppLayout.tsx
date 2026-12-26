import { LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { NotificationBell } from "../components/notifications/NotificationBell";
import { useNotificationSocket } from "../hooks/useNotificationSocket";
import { useAuth } from "../contexts/AuthContext";
import { getErrorMessage } from "../services/api/axios";

const item = "flex items-center gap-3 rounded-md px-3 py-2 text-sm";

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();
  useNotificationSocket();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  const [failure, setFailure] = useState("");
  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {open && (
        <aside className="fixed inset-y-0 left-0 z-10 flex w-56 flex-col gap-1 bg-slate-900 p-3 text-slate-100 md:static">
          <p className="px-3 py-2 text-lg font-semibold">SliqDesk</p>
          {(
            [
              ["/", "Dashboard"],
              ...(user?.role === "ADMIN"
                ? [
                    ["/users", "Users"],
                    ["/settings/sla", "SLA settings"],
                  ]
                : []),
              ["/tickets", "Tickets"],
              // ["/notifications", "Notifications"],
              ["/profile", "Profile"],
              // ...(user?.role === "VIEWER" ? [] : [["/tickets?mine=1", "My tickets"]]),
            ] as string[][]
          ).map(([to, text]) => (
            <Link
              key={to}
              to={to}
              onClick={() => {
                if (window.innerWidth < 768) setOpen(false);
              }}
              aria-current={pathname + search === to ? "page" : undefined}
              className={`${item} aria-[current=page]:bg-teal-700`}
            >
              {text}
            </Link>
          ))}
          <button className={`${item} mt-auto`} onClick={() => logout().catch((e) => setFailure(getErrorMessage(e)))}>
            <LogOut size={18} />
            Log out
          </button>
          {failure && (
            <p role="alert" className="px-3 text-sm">
              {failure}
            </p>
          )}
        </aside>
      )}
      <div className="min-w-0 flex-1">
        <header className="relative z-20 flex items-center justify-between bg-white px-4 py-3 dark:bg-slate-900">
          <button aria-label="Toggle sidebar" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Menu />
          </button>
          <form
            className="mx-3 min-w-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/tickets?search=${encodeURIComponent(String(new FormData(e.currentTarget).get("q")).trim())}`);
            }}
          >
            <input
              name="q"
              type="search"
              maxLength={100}
              aria-label="Search all tickets"
              placeholder="Search tickets"
              className="w-full max-w-xs rounded-md border border-slate-300 bg-transparent px-3 py-1 text-sm dark:border-slate-700"
            />
          </form>
          <div className="flex items-center gap-4">
            <NotificationBell />
            <p className="text-sm">
              {user?.name}, {user?.role.toLowerCase()}
            </p>
          </div>
        </header>
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
