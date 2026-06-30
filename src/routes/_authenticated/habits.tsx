import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Flame, Check, Trash2 } from "lucide-react";

type Habit = {
  id: string; title: string; cadence: string; target_per_week: number;
  streak: number; last_completed_at: string | null;
};

export const Route = createFileRoute("/_authenticated/habits")({
  head: () => ({ meta: [{ title: "LifeSaver — Habits" }] }),
  component: HabitsPage,
});

function HabitsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");

  const q = useQuery({
    queryKey: ["habits"],
    queryFn: async () => {
      const { data, error } = await supabase.from("habits").select("*").order("created_at");
      if (error) throw error;
      return (data ?? []) as Habit[];
    },
  });

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("habits").insert({ user_id: u.user.id, title: title.trim() });
    if (error) { toast.error(error.message); return; }
    setTitle("");
    qc.invalidateQueries({ queryKey: ["habits"] });
  }

  async function logHabit(h: Habit) {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from("habit_logs").insert({ user_id: u.user.id, habit_id: h.id });
    const last = h.last_completed_at ? new Date(h.last_completed_at) : null;
    const sameDay = last && last.toDateString() === new Date().toDateString();
    const yesterday = last && new Date(Date.now() - 86400000).toDateString() === last.toDateString();
    const newStreak = sameDay ? h.streak : yesterday ? h.streak + 1 : 1;
    await supabase.from("habits").update({ streak: newStreak, last_completed_at: new Date().toISOString() }).eq("id", h.id);
    toast.success(sameDay ? "Already logged today" : `Streak: ${newStreak} 🔥`);
    qc.invalidateQueries({ queryKey: ["habits"] });
  }

  async function del(id: string) {
    await supabase.from("habits").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["habits"] });
  }

  const habits = q.data ?? [];

  return (
    <div className="space-y-6">
      <header>
        <p className="slash-label-lime">// habits</p>
        <h1 className="text-4xl font-extrabold">Streak math doesn't lie.</h1>
      </header>

      <form onSubmit={add} className="brutal-border bg-card grid gap-0 sm:grid-cols-[1fr_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="New habit — e.g. Deep work 90 min"
          className="bg-transparent px-4 py-3 focus:outline-none" />
        <button className="brutal-border border-y-0 border-r-0 sm:border-l-2 bg-lime px-4 mono text-[11px] font-bold uppercase tracking-widest">
          <Plus className="mr-1 inline h-3.5 w-3.5" /> Add habit
        </button>
      </form>

      {habits.length === 0 ? (
        <div className="brutal-card p-12 text-center mono text-sm text-muted-foreground">// no habits · add one above</div>
      ) : (
        <ul className="grid gap-0 sm:grid-cols-2">
          {habits.map((h, i) => (
            <li key={h.id} className={`brutal-card p-5 -ml-0.5 first:ml-0 ${i > 1 ? "-mt-0.5" : ""}`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-extrabold">{h.title}</p>
                  <p className="mono mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{h.cadence}</p>
                </div>
                <button onClick={() => del(h.id)} className="brutal-border bg-card p-1 hover:bg-urgent hover:text-white">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="brutal-border bg-lime px-3 py-1 mono text-xs font-bold">
                  <Flame className="mr-1 inline h-3.5 w-3.5" /> {h.streak} streak
                </span>
                <button onClick={() => logHabit(h)} className="brutal-border brutal-shadow-sm bg-ink px-4 py-2 mono text-[11px] font-bold uppercase tracking-widest text-lime hover:-translate-y-0.5">
                  <Check className="mr-1 inline h-3.5 w-3.5" /> Log today
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
