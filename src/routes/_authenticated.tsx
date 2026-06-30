import { createFileRoute, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/brand/Logo";
import { LayoutGrid, ListChecks, Repeat, Calendar, LogOut } from "lucide-react";
import type { Session } from "@supabase/supabase-js";

export const Route = createFileRoute("/_authenticated")({
  component: AuthedLayout,
});

function AuthedLayout() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null) navigate({ to: "/auth" });
  }, [session, navigate]);

  if (session === undefined) {
    return <div className="flex min-h-screen items-center justify-center mono text-xs uppercase tracking-widest">// Booting ops…</div>;
  }
  if (!session) return null;

  const nav = [
    { to: "/dashboard", label: "Brief", icon: LayoutGrid },
    { to: "/tasks", label: "Tasks", icon: ListChecks },
    { to: "/habits", label: "Habits", icon: Repeat },
    { to: "/calendar", label: "Calendar", icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="brutal-border border-x-0 border-t-0 bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => {
              const active = pathname.startsWith(n.to);
              return (
                <Link key={n.to} to={n.to}
                  className={`brutal-border px-3 py-2 mono text-[11px] font-bold uppercase tracking-widest -ml-0.5 ${active ? "bg-lime" : "bg-card hover:bg-secondary"}`}>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <button
            onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}
            className="brutal-border bg-card p-2 hover:bg-secondary" aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <div className="brutal-border border-x-0 border-b-0 border-t-2 bg-card md:hidden">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6 py-2">
            {nav.map((n) => {
              const active = pathname.startsWith(n.to);
              return (
                <Link key={n.to} to={n.to}
                  className={`brutal-border flex items-center gap-1 px-3 py-1.5 mono text-[10px] font-bold uppercase tracking-widest ${active ? "bg-lime" : "bg-background"}`}>
                  <n.icon className="h-3.5 w-3.5" /> {n.label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
