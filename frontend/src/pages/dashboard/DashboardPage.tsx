import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import { countTickets, countUsers, listTickets } from "../../services/ticket/ticket.service";
import type { User } from "../../types";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
const label = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace("_", " ");
const card = "rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900";

async function load(user: User) {
  const mine = user.role === "AGENT" ? user.id : undefined;
  const [total, statuses, priorities, recent, team, myTotal] = await Promise.all([
    countTickets({}),
    Promise.all(STATUSES.map(async (s) => ({ name: label(s), tickets: await countTickets({ status: s }) }))),
    Promise.all(PRIORITIES.map(async (p) => ({ name: label(p), tickets: await countTickets({ priority: p }) }))),
    listTickets({ limit: 5, assigneeId: mine }),
    user.role === "ADMIN"
      ? Promise.all([countUsers(), countUsers("ADMIN"), countUsers("AGENT"), countUsers("VIEWER")])
      : null,
    mine ? countTickets({ assigneeId: mine }) : null,
  ]);
  return { total, statuses, priorities, recent: recent.data, team, myTotal };
}

export function DashboardPage() {
  const user = useAuth().user!;
  const { data, error, isPending, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", user.id],
    queryFn: () => load(user),
  });
  if (isPending) return <p>Loading dashboard…</p>;
  if (!data)
    return (
      <p role="alert">
        {getErrorMessage(error)}{" "}
        <button className="underline" onClick={() => void refetch()}>
          Try again
        </button>
      </p>
    );

  const stats: [string, number][] = [
    ...(data.myTotal !== null ? [["Assigned to me", data.myTotal] as [string, number]] : []),
    ["Total tickets", data.total],
    ...data.statuses.map((s): [string, number] => [s.name, s.tickets]),
    ...(data.team
      ? ["Active users", "Admins", "Agents", "Viewers"].map((n, i): [string, number] => [n, data.team![i]])
      : []),
  ];
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <button className="text-sm underline" disabled={isFetching} onClick={() => void refetch()}>
          {isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([name, value]) => (
          <div key={name} className={card}>
            <dt className="text-sm text-slate-500">{name}</dt>
            <dd className="text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        {(
          [
            ["Tickets by status", data.statuses],
            ["Tickets by priority", data.priorities],
          ] as const
        ).map(([title, rows]) => (
          <section key={title} className={card}>
            <h2 className="mb-2 font-medium">{title}</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={rows}>
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} width={30} />
                <Tooltip />
                <Bar dataKey="tickets" fill="#0f766e" />
              </BarChart>
            </ResponsiveContainer>
          </section>
        ))}
      </div>
      <section className={`${card} overflow-x-auto`}>
        <h2 className="mb-2 font-medium">{user.role === "AGENT" ? "My recent tickets" : "Recent tickets"}</h2>
        {data.recent.length === 0 ? (
          <p className="text-sm">No tickets yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {["ID", "Title", "Priority", "Status", "Created"].map((h) => (
                  <th key={h} className="py-2 pr-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.recent.map((t) => (
                <tr key={t.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="py-2 pr-3" title={t.id}>
                    {t.id.slice(0, 8)}
                  </td>
                  <td className="pr-3">{t.title}</td>
                  <td className="pr-3">{label(t.priority)}</td>
                  <td className="pr-3">{label(t.status)}</td>
                  <td>{new Date(t.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
