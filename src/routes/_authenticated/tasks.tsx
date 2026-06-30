import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TaskRow, type Task } from "@/components/tasks/TaskRow";
import { QuickAdd } from "@/components/tasks/QuickAdd";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "LifeSaver — Tasks" }] }),
  component: TasksPage,
});

type Filter = "all" | "todo" | "done";

function TasksPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");

  const q = useQuery({
    queryKey: ["tasks", "list", filter],
    queryFn: async () => {
      let qb = supabase.from("tasks").select("*").order("created_at", { ascending: false });
      if (filter === "todo") qb = qb.neq("status", "done");
      if (filter === "done") qb = qb.eq("status", "done");
      const { data, error } = await qb;
      if (error) throw error;
      return (data ?? []) as Task[];
    },
  });

  const data = q.data ?? [];
  return (
    <div className="space-y-6">
      <header>
        <p className="slash-label-lime">// tasks</p>
        <h1 className="text-4xl font-extrabold">All ops.</h1>
      </header>

      <QuickAdd onCreated={() => qc.invalidateQueries({ queryKey: ["tasks"] })} />

      <div className="flex gap-0">
        {(["all", "todo", "done"] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`brutal-border -ml-0.5 first:ml-0 px-4 py-2 mono text-[11px] font-bold uppercase tracking-widest ${filter === f ? "bg-lime" : "bg-card hover:bg-secondary"}`}>
            {f}
          </button>
        ))}
      </div>

      <section className="brutal-card">
        {data.length === 0 ? (
          <div className="p-12 text-center mono text-sm text-muted-foreground">// empty queue</div>
        ) : (
          <ul className="divide-y-2 divide-ink">
            {data.map((t) => (
              <TaskRow key={t.id} task={t} onChange={() => qc.invalidateQueries({ queryKey: ["tasks"] })} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
