import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { button, field } from "../../components/tickets/shared";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";
import { getSla, updateSla } from "../../services/sla/sla.service";

const minutes = z.coerce
  .number()
  .int("Use whole minutes")
  .min(1, "Use at least 1 minute")
  .max(10080, "Use 10080 minutes (7 days) or fewer");
const schema = z.object({ highPriorityMinutes: minutes, urgentPriorityMinutes: minutes });
type Values = z.infer<typeof schema>;

export function SlaSettingsPage() {
  const user = useAuth().user!;
  const client = useQueryClient();
  const key = ["sla", user.id];
  const query = useQuery({ queryKey: key, queryFn: getSla });
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), values: query.data });
  const save = useMutation({
    mutationFn: updateSla,
    onSuccess: (data) => {
      client.setQueryData(key, data);
      toast.success("SLA settings saved");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  if (query.isPending) return <p>Loading SLA settings…</p>;
  if (!query.data)
    return (
      <p role="alert">
        {getErrorMessage(query.error)}{" "}
        <button className="underline" onClick={() => void query.refetch()}>
          Try again
        </button>
      </p>
    );

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">SLA settings</h1>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={handleSubmit((v) => {
          if (confirm("Save these response times?")) save.mutate(v);
        })}
      >
        {(
          [
            ["highPriorityMinutes", "High priority response time (minutes)"],
            ["urgentPriorityMinutes", "Urgent priority response time (minutes)"],
          ] as const
        ).map(([name, text]) => (
          <label key={name} className="flex flex-col gap-1 text-sm font-medium">
            {text}
            <input type="number" min={1} max={10080} step={1} className={field} {...register(name)} />
            <span className="text-red-600">{errors[name]?.message}</span>
          </label>
        ))}
        <button className={button} disabled={!isDirty || save.isPending}>
          Save changes
        </button>
      </form>
      <p className="text-sm text-slate-500">
        Last updated:{" "}
        {query.data.updatedAt ? new Date(query.data.updatedAt).toLocaleString() : "never (defaults in use)"}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li>Low and medium priority tickets have no first-response SLA.</li>
        <li>
          Existing deadlines stay the same unless a ticket’s priority changes before its first response or breach.
        </li>
        <li>The first Admin or Agent comment counts as the first response.</li>
      </ul>
    </div>
  );
}
