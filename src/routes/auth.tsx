import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useCallback, useRef, useState, useEffect, type FormEvent } from "react";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/brand/Logo";

const search = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
  demo: z.preprocess(
    (val) => val === "true" || val === true,
    z.boolean(),
  ).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "LifeSaver — Sign in" }, { name: "description", content: "Back to ops." }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode, demo } = Route.useSearch();
  const effectiveMode = mode ?? "signin";
  const isSignup = effectiveMode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await signInOrSignUp(email, password);
  }

  const signInOrSignUp = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      let signInResult = await supabase.auth.signInWithPassword({ email, password });
      if (signInResult.error) {
        if (
          isSignup ||
          signInResult.error.message.includes("Invalid login credentials") ||
          signInResult.error.message.includes("User not found")
        ) {
          const signUpResult = await supabase.auth.signUp({ email, password });
          if (signUpResult.error && !signUpResult.error.message.includes("User already registered")) {
            throw signUpResult.error;
          }

          if (!signUpResult.data?.session) {
            signInResult = await supabase.auth.signInWithPassword({ email, password });
            if (signInResult.error) {
              throw signInResult.error;
            }
          }
        } else {
          throw signInResult.error;
        }
      }

      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setLoading(false);
    }
  }, [isSignup, navigate]);

  const signInDemo = useCallback(async () => {
    const demoEmail = import.meta.env.VITE_DEMO_EMAIL || "demo@lifesaver.app";
    const demoPassword = import.meta.env.VITE_DEMO_PASSWORD || "demo1234";
    setEmail(demoEmail);
    setPassword(demoPassword);
    await signInOrSignUp(demoEmail, demoPassword);
  }, [signInOrSignUp]);

  const demoHandled = useRef(false);

  const toggleSearch = {
    mode: (isSignup ? "signin" : "signup") as "signin" | "signup",
    demo: undefined,
  };

  useEffect(() => {
    if (!demo || demoHandled.current) return;
    demoHandled.current = true;
    void signInDemo();
  }, [demo, signInDemo]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-8"><Logo size={36} /></div>
      <div className="brutal-card brutal-shadow w-full max-w-md p-8">
        <p className="slash-label">// {isSignup ? "Signup" : "Login"}</p>
        <h1 className="mt-2 text-3xl font-extrabold">{isSignup ? "Enlist." : "Back to ops."}</h1>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="you@lifesaver.app" required />
          <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="••••••••" required />
          <button
            type="submit"
            disabled={loading}
            className="brutal-border brutal-shadow-sm flex w-full items-center justify-center gap-2 bg-lime py-3 mono text-sm font-bold uppercase tracking-widest hover:-translate-y-0.5 disabled:opacity-50"
          >
            {loading ? "..." : isSignup ? "Create account" : "Sign in"} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <button
          type="button"
          onClick={signInDemo}
          disabled={loading}
          className="brutal-border brutal-shadow-sm mt-4 flex w-full items-center justify-center gap-2 bg-card py-3 mono text-sm font-bold uppercase tracking-widest hover:bg-secondary disabled:opacity-50"
        >
          {loading ? "..." : "Demo login"}
        </button>

        <p className="mt-6 text-center text-sm">
          {isSignup ? "Have an account?" : "No account?"}{" "}
          <Link
            to="/auth"
            search={toggleSearch}
            replace
            className="font-bold underline"
          >
            {isSignup ? "Sign in" : "Create one"}
          </Link>
        </p>
        <div className="mt-6 brutal-border bg-secondary p-3 mono text-[11px]">
          DEMO: create any account — email auto-confirm is ON.
        </div>
      </div>
      <Link to="/" className="mono mt-6 text-[10px] uppercase tracking-widest text-muted-foreground hover:underline">
        ← Back to base
      </Link>
    </div>
  );
}

function Field({ label, value, onChange, type, placeholder, required }: {
  label: string; value: string; onChange: (v: string) => void; type: string; placeholder?: string; required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mono text-[10px] font-bold uppercase tracking-widest">{label}</span>
      <input
        type={type} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} required={required}
        className="brutal-border mt-1.5 block w-full bg-background px-4 py-2.5 text-base focus:outline-none focus:bg-card"
      />
    </label>
  );
}
