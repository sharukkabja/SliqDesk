import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../services/api/axios";

const email = z.string().trim().email("Enter a valid email address").max(255);
const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
const name = z.string().trim().min(3, "Use at least 3 characters").max(150);
const signupSchema = z
  .object({
    name,
    organizationName: name,
    email,
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords don’t match" });
type Values = z.infer<typeof signupSchema>;

const LABELS: Record<keyof Values, string> = {
  name: "Full name",
  organizationName: "Organization name",
  email: "Email",
  password: "Password",
  confirmPassword: "Confirm password",
};
const REMEMBER = "sliqdesk.email";
const saved = () => {
  try {
    return localStorage.getItem(REMEMBER) ?? "";
  } catch {
    return "";
  }
};

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const auth = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(() => saved() !== "");
  const [failure, setFailure] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver((isSignup ? signupSchema : loginSchema) as typeof signupSchema),
    defaultValues: { email: isSignup ? "" : saved() },
  });
  if (auth.user) return <Navigate to={from} replace />;

  const submit = handleSubmit(async (v) => {
    setFailure("");
    try {
      if (isSignup) {
        await auth.signup({ name: v.name, organizationName: v.organizationName, email: v.email, password: v.password });
      } else {
        try {
          if (remember) localStorage.setItem(REMEMBER, v.email);
          else localStorage.removeItem(REMEMBER);
        } catch {
          /* storage unavailable */
        }
        await auth.login(v.email, v.password);
      }
    } catch (error) {
      setFailure(getErrorMessage(error));
    }
  });

  const password = watch("password") ?? "";
  const strength = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const fields: (keyof Values)[] = isSignup
    ? ["name", "organizationName", "email", "password", "confirmPassword"]
    : ["email", "password"];

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <form
        onSubmit={submit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-lg border-t-4 border-teal-700 bg-white p-6 dark:bg-slate-900"
      >
        <h1 className="text-xl font-semibold">{isSignup ? "Create your SliqDesk workspace" : "Sign in to SliqDesk"}</h1>
        {fields.map((field) => (
          <label key={field} className="block text-sm font-medium">
            {LABELS[field]}
            <input
              {...register(field)}
              aria-invalid={!!errors[field]}
              type={
                field.toLowerCase().includes("password")
                  ? show
                    ? "text"
                    : "password"
                  : field === "email"
                    ? "email"
                    : "text"
              }
              className="mt-1 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
            />
            {errors[field] && <span className="text-red-600">{errors[field]?.message}</span>}
          </label>
        ))}
        <button type="button" onClick={() => setShow(!show)} className="text-sm underline">
          {show ? "Hide password" : "Show password"}
        </button>
        {isSignup ? (
          <label className="block text-sm">
            Password strength: {["too weak", "weak", "fair", "good", "strong"][strength]}
            <meter className="w-full" min={0} max={4} low={2} high={3} optimum={4} value={strength} />
          </label>
        ) : (
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember my email
          </label>
        )}
        {failure && (
          <p role="alert" className="text-sm text-red-600">
            {failure}
          </p>
        )}
        <button
          disabled={isSubmitting}
          className="w-full rounded-md bg-teal-700 py-2 font-medium text-white disabled:opacity-60"
        >
          {isSubmitting ? "Please wait…" : isSignup ? "Create workspace" : "Sign in"}
        </button>
        <Link className="block text-sm underline" to={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Sign in instead" : "Create a workspace"}
        </Link>
      </form>
    </main>
  );
}
