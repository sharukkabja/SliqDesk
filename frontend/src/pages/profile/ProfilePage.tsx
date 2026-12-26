import { useAuth } from "../../contexts/AuthContext";

export function ProfilePage() {
  const user = useAuth().user!;
  const rows = [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", user.role.toLowerCase()],
    ["Organization ID", user.organizationId], // the API doesn't return the name
    ["Account created", new Date(user.createdAt).toLocaleDateString()],
  ];
  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <dl className="space-y-3 rounded-lg bg-white p-4 dark:bg-slate-900">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-slate-500">{k}</dt>
            <dd className="break-all">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
