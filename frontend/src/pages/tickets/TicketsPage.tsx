import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { slaStatus } from "../../utils/sla";
import { badge, button, field, label, PRIORITIES, STATUSES, useAssignees } from "../../components/tickets/shared";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import { createTicket, listTickets, type TicketFilters } from "../../services/ticket/ticket.service";

const schema = z.object({
  title: z.string().trim().min(3, "Use at least 3 characters").max(200),
  description: z.string().trim().min(5, "Use at least 5 characters"),
  priority: z.enum(PRIORITIES),
  assigneeId: z.string(),
});

export function TicketsPage() {
  const user = useAuth().user!;
  const client = useQueryClient();
  const navigate = useNavigate();
  const staff = useAssignees();
  const dialog = useRef<HTMLDialogElement>(null);
  const [params, setParams] = useSearchParams();
  const filters: TicketFilters = {
    page: Number(params.get("page")) || 1,
    limit: 10,
    search: params.get("search") || undefined,
    status: STATUSES.find((s) => s === params.get("status")),
    priority: PRIORITIES.find((p) => p === params.get("priority")),
    assigneeId: params.get("mine") ? user.id : params.get("assigneeId") || undefined,
    sortOrder: params.get("sort") === "asc" ? "asc" : "desc",
  };
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };
  const query = useQuery({
    queryKey: ["tickets", user.id, filters],
    queryFn: () => listTickets(filters),
    placeholderData: keepPreviousData,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { priority: "MEDIUM", assigneeId: "" },
  });
  const create = useMutation({
    mutationFn: createTicket,
    onSuccess: (ticket) => {
      toast.success("Ticket created");
      reset();
      void client.invalidateQueries();
      navigate(`/tickets/${ticket.id}`);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const select = (key: string, all: string, options: readonly (readonly [string, string])[]) => (
    <select aria-label={all} className={field} value={params.get(key) ?? ""} onChange={(e) => set(key, e.target.value)}>
      <option value="">{all}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
  const data = query.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{params.get("mine") ? "My tickets" : "Tickets"}</h1>
        {user.role !== "VIEWER" && (
          <button className={button} onClick={() => dialog.current?.showModal()}>
            Create ticket
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            set("search", String(new FormData(e.currentTarget).get("search")).trim());
          }}
        >
          <input
            key={params.get("search")}
            name="search"
            maxLength={100}
            defaultValue={params.get("search") ?? ""}
            placeholder="Search tickets, then press Enter"
            className={field}
          />
        </form>
        {select(
          "status",
          "All statuses",
          STATUSES.map((s) => [s, label(s)]),
        )}
        {select(
          "priority",
          "All priorities",
          PRIORITIES.map((p) => [p, label(p)]),
        )}
        {!params.get("mine") &&
          user.role !== "VIEWER" &&
          select(
            "assigneeId",
            "All assignees",
            staff.map((s) => [s.id, s.name]),
          )}
        {select("sort", "Newest first", [["asc", "Oldest first"]])}
      </div>
      {query.isError && <p role="alert">{getErrorMessage(query.error)}</p>}
      {query.isPending && <p>Loading tickets…</p>}
      {data &&
        (data.data.length === 0 ? (
          <p>No tickets match these filters.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-white p-4 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {["ID", "Title", "Priority", "Status", "Assignee", "Created", "SLA"].map((h) => (
                    <th key={h} className="py-2 pr-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.data.map((t) => (
                  <tr key={t.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="py-2 pr-3">{t.id.slice(0, 8)}</td>
                    <td className="pr-3">
                      <Link className="underline" to={`/tickets/${t.id}`}>
                        {t.title}
                      </Link>
                    </td>
                    <td className="pr-3">
                      <span className={`rounded px-2 py-0.5 ${badge[t.priority]}`}>{label(t.priority)}</span>
                    </td>
                    <td className="pr-3">{label(t.status)}</td>
                    <td className="pr-3">
                      {!t.assigneeId ? "Unassigned" : (staff.find((s) => s.id === t.assigneeId)?.name ?? "Assigned")}
                    </td>
                    <td className="pr-3">{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td className={slaStatus(t) === "Overdue" ? "font-semibold text-red-600" : ""}>{slaStatus(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            className={button}
            disabled={filters.page! <= 1}
            onClick={() => set("page", String(filters.page! - 1))}
          >
            Previous
          </button>
          Page {filters.page} of {data.pagination.totalPages}
          <button
            className={button}
            disabled={filters.page! >= data.pagination.totalPages}
            onClick={() => set("page", String(filters.page! + 1))}
          >
            Next
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="m-auto w-[min(32rem,92vw)] rounded-lg bg-white p-5 text-slate-900 backdrop:bg-black/50 dark:bg-slate-900 dark:text-slate-100"
      >
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={handleSubmit((v) => create.mutate({ ...v, assigneeId: v.assigneeId || null }))}
        >
          <h2 className="text-lg font-semibold">Create ticket</h2>
          <input aria-label="Title" placeholder="Title" className={field} {...register("title")} />
          <textarea
            aria-label="Description"
            placeholder="Description"
            rows={4}
            className={field}
            {...register("description")}
          />
          <p className="text-sm text-red-600">{errors.title?.message ?? errors.description?.message}</p>
          <select aria-label="Priority" className={field} {...register("priority")}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {label(p)}
              </option>
            ))}
          </select>
          <select aria-label="Assignee" className={field} {...register("assigneeId")}>
            <option value="">Unassigned</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className={button} disabled={create.isPending}>
              Create ticket
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
