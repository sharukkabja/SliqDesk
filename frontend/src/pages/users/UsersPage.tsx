import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { button, field, label } from "../../components/tickets/shared";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import { createUser, deactivateUser, listUsers, updateRole, type UserFilters } from "../../services/user/user.service";

const ROLES = ["ADMIN", "AGENT", "VIEWER"] as const;
const schema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(150),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password needs at least 8 characters").max(72),
  role: z.enum(["AGENT", "VIEWER"]),
});
type Values = z.infer<typeof schema>;

export function UsersPage() {
  const me = useAuth().user!;
  const client = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [filters, setFilters] = useState<UserFilters>({ page: 1, limit: 10, isActive: "true" });
  const query = useQuery({
    queryKey: ["users", me.id, filters],
    queryFn: () => listUsers(filters),
    placeholderData: keepPreviousData,
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { role: "AGENT" } });
  const change = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onError: (e) => toast.error(getErrorMessage(e)),
    onSettled: () => client.invalidateQueries(),
  });
  const apply = (next: Partial<UserFilters>) => setFilters({ ...filters, page: 1, ...next });
  const data = query.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Users</h1>
        <button className={button} onClick={() => dialog.current?.showModal()}>
          Add user
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply({ search: String(new FormData(e.currentTarget).get("search")).trim() || undefined });
          }}
        >
          <input name="search" maxLength={100} placeholder="Search name or email, then press Enter" className={field} />
        </form>
        <select
          aria-label="Role filter"
          className={field}
          value={filters.role ?? ""}
          onChange={(e) => apply({ role: ROLES.find((r) => r === e.target.value) })}
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {label(r)}
            </option>
          ))}
        </select>
        <select
          aria-label="Status filter"
          className={field}
          value={filters.isActive}
          onChange={(e) => apply({ isActive: e.target.value as "true" | "false" })}
        >
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {query.isError && <p role="alert">{getErrorMessage(query.error)}</p>}
      {query.isPending && <p>Loading users…</p>}
      {data &&
        (data.data.length === 0 ? (
          <p>No users match these filters.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-white p-4 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {["Name", "Email", "Role", "Status", "Created", "Actions"].map((h) => (
                    <th key={h} className="py-2 pr-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.data.map((u) => {
                  const locked = u.id === me.id || !u.isActive || change.isPending;
                  return (
                    <tr key={u.id} className="border-t border-slate-200 dark:border-slate-800">
                      <td className="py-2 pr-3">
                        {u.name}
                        {u.id === me.id && " (you)"}
                      </td>
                      <td className="pr-3">{u.email}</td>
                      <td className="pr-3">
                        <select
                          aria-label={`Role for ${u.name}`}
                          className={field}
                          disabled={locked}
                          value={u.role}
                          onChange={(e) => {
                            const role = e.target.value as (typeof ROLES)[number];
                            if (confirm(`Change ${u.name}’s role to ${label(role)}?`))
                              change.mutate(() => updateRole(u.id, role), {
                                onSuccess: () => toast.success("Role changed"),
                              });
                          }}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {label(r)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="pr-3">{u.isActive ? "Active" : "Inactive"}</td>
                      <td className="pr-3">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td>
                        <button
                          className="text-red-600 underline disabled:opacity-40"
                          disabled={locked}
                          onClick={() => {
                            if (confirm(`Deactivate ${u.name}? They will no longer be able to sign in.`))
                              change.mutate(() => deactivateUser(u.id), {
                                onSuccess: () => toast.success("User deactivated"),
                              });
                          }}
                        >
                          Deactivate
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            className={button}
            disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
          >
            Previous
          </button>
          Page {filters.page} of {data.pagination.totalPages}
          <button
            className={button}
            disabled={filters.page >= data.pagination.totalPages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
          >
            Next
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="m-auto w-[min(28rem,92vw)] rounded-lg bg-white p-5 text-slate-900 backdrop:bg-black/50 dark:bg-slate-900 dark:text-slate-100"
      >
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={handleSubmit((v) =>
            change.mutate(() => createUser(v), {
              onSuccess: () => {
                toast.success("User added");
                reset();
                dialog.current?.close();
              },
            }),
          )}
        >
          <h2 className="text-lg font-semibold">Add user</h2>
          <input aria-label="Name" placeholder="Name" className={field} {...register("name")} />
          <input
            aria-label="Email"
            type="email"
            placeholder="Email"
            autoComplete="off"
            className={field}
            {...register("email")}
          />
          <input
            aria-label="Password"
            type="password"
            placeholder="Password"
            autoComplete="new-password"
            className={field}
            {...register("password")}
          />
          <select aria-label="Role" className={field} {...register("role")}>
            <option value="AGENT">Agent</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <p className="text-sm text-red-600">
            {errors.name?.message ?? errors.email?.message ?? errors.password?.message}
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className={button} disabled={change.isPending}>
              Add user
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
