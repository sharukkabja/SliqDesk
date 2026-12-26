import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { AuthPage } from "./pages/auth/AuthPage";
import { TicketDetailPage } from "./pages/tickets/TicketDetailPage";
import { TicketsPage } from "./pages/tickets/TicketsPage";
import { UsersPage } from "./pages/users/UsersPage";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { SlaSettingsPage } from "./pages/settings/SlaSettingsPage";
import { ProfilePage } from "./pages/profile/ProfilePage";
import { RequireAuth } from "./routes/RequireAuth";
import { AppLayout } from "./layouts/AppLayout";
import { DashboardPage } from "./pages/dashboard/DashboardPage";

export default function App() {
  const { status } = useAuth();
  if (status === "loading") return <p className="p-6">Loading…</p>;
  if (status === "error")
    return (
      <p className="p-6">
        Can’t reach SliqDesk.{" "}
        <button className="underline" onClick={() => location.reload()}>
          Try again
        </button>
      </p>
    );
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:id" element={<TicketDetailPage />} />
            <Route element={<RequireAuth roles={["ADMIN"]} />}>
              <Route path="/users" element={<UsersPage />} />
              <Route path="/settings/sla" element={<SlaSettingsPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
