import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { button, field, label, PRIORITIES, useAssignees } from "../../components/tickets/shared";
import { STATUS_TRANSITIONS } from "../../constants/ticket";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import * as api from "../../services/ticket/ticket.service";
import { slaStatus } from "../../utils/sla";
import { canModifyTicket } from "../../utils/permissions";

const when = (v: string | null) => (v ? new Date(v).toLocaleString() : "Not set");

export function TicketDetailPage() {
  const id = useParams().id!;
  const user = useAuth().user!;
  const client = useQueryClient();
  const staff = useAssignees();
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState("");
  const query = useQuery({ queryKey: ["ticket", user.id, id], queryFn: () => api.getTicket(id) });
  const change = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => toast.success("Saved"),
    onError: (e) => toast.error(getErrorMessage(e)),
    onSettled: () => client.invalidateQueries(),
  });
  const t = query.data;
  if (query.isPending) return <p>Loading ticket…</p>;
  if (!t) return <p role="alert">{getErrorMessage(query.error)}</p>;
  const canEdit = canModifyTicket(user, t);
  const overdue = slaStatus(t) === "Overdue";

  return (
    <div className="max-w-3xl space-y-4">
      {overdue && (
        <p role="alert" className="rounded-md bg-red-100 p-3 text-red-800">
          Overdue: the first-response deadline was missed.
        </p>
      )}
      {editing && canEdit ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            change.mutate(
              () => api.updateTicket(id, { title: String(f.get("title")), description: String(f.get("description")) }),
              { onSuccess: () => setEditing(false) },
            );
          }}
        >
          <input
            name="title"
            aria-label="Title"
            required
            minLength={3}
            maxLength={200}
            defaultValue={t.title}
            className={field}
          />
          <textarea
            name="description"
            aria-label="Description"
            required
            minLength={5}
            rows={5}
            defaultValue={t.description}
            className={field}
          />
          <div className="flex gap-3">
            <button className={button} disabled={change.isPending}>
              Save changes
            </button>
            <button type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div>
          <h1 className="text-2xl font-semibold">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.id}</p>
          <p className="mt-2 whitespace-pre-wrap">{t.description}</p>
          {canEdit && (
            <button className="mt-2 text-sm underline" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>
          Status: <strong>{label(t.status)}</strong>
        </span>
        {canEdit &&
          STATUS_TRANSITIONS[t.status].map((s) => (
            <button
              key={s}
              className={button}
              disabled={change.isPending}
              onClick={() => {
                if (s !== "CLOSED" || confirm("Close this ticket? It can’t be reopened."))
                  change.mutate(() => api.setStatus(id, s));
              }}
            >
              Move to {label(s).toLowerCase()}
            </button>
          ))}
        <select
          aria-label="Priority"
          className={field}
          disabled={!canEdit || change.isPending}
          value={t.priority}
          onChange={(e) => {
            const priority = e.target.value as (typeof PRIORITIES)[number];
            change.mutate(() => api.updateTicket(id, { priority }));
          }}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {label(p)}
            </option>
          ))}
        </select>
        {canEdit ? (
          <select
            aria-label="Assignee"
            className={field}
            disabled={change.isPending}
            value={t.assigneeId ?? ""}
            onChange={(e) => {
              const next = e.target.value || null;
              change.mutate(() => api.assignTicket(id, next));
            }}
          >
            <option value="">Unassigned</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <span>Assignee: {t.assignee?.name ?? "Unassigned"}</span>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {(
          [
            ["Created by", t.createdBy.name],
            ["Created", when(t.createdAt)],
            ["Last updated", when(t.updatedAt)],
            ["SLA deadline", when(t.slaDueAt)],
            ["First response", when(t.firstResponseAt)],
            ["SLA breached", when(t.slaBreachedAt)],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <dt className="text-slate-500">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h2 className="font-medium">Comments</h2>
      {t.comments.length === 0 && <p className="text-sm">No comments yet.</p>}
      {t.comments.map((c) => (
        <article key={c.id} className="rounded-md bg-white p-3 text-sm dark:bg-slate-900">
          <p className="text-slate-500">
            {c.author.name}, {label(c.author.role)}, {when(c.createdAt)}
          </p>
          <p className="whitespace-pre-wrap">{c.body}</p>
        </article>
      ))}
      {canEdit && (
        <form
          className="flex flex-col items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            change.mutate(() => api.addComment(id, comment.trim()), { onSuccess: () => setComment("") });
          }}
        >
          <textarea
            aria-label="Comment"
            maxLength={5000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={`${field} w-full`}
          />
          <span className="text-xs">{comment.length}/5000</span>
          <button className={button} disabled={!comment.trim() || change.isPending}>
            Add comment
          </button>
        </form>
      )}
    </div>
  );
}
