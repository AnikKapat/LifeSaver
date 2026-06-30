import { supabase } from "@/integrations/supabase/client";
import { Check, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { breakdownTask } from "@/lib/ai.functions";

export type Task = {
  id: string;
  title: string;
  notes: string | null;
  status: "todo" | "doing" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  deadline: string | null;
  estimated_minutes: number | null;
  ai_score: number | null;
  ai_reasoning: string | null;
  parent_task_id: string | null;
  scheduled_for: string | null;
  completed_at: string | null;
};

const PRIORITY_STYLE: Record<Task["priority"], string> = {
  urgent: "bg-urgent text-white",
  high: "bg-warning text-ink",
  medium: "bg-card text-ink",
  low: "bg-secondary text-muted-foreground",
};

function timeLeft(deadline: string | null): string | null {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff < 0) return "OVERDUE";
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `${Math.floor(diff / 60000)}M`;
  if (h < 48) return `${h}H`;
  return `${Math.floor(h / 24)}D`;
}

export function TaskRow({ task, onChange }: { task: Task; onChange: () => void }) {
  const breakdown = useServerFn(breakdownTask);
  const left = timeLeft(task.deadline);
  const isOverdue = left === "OVERDUE";

  async function complete() {
    const { error } = await supabase.from("tasks").update({ status: "done", completed_at: new Date().toISOString() }).eq("id", task.id);
    if (error) toast.error(error.message); else { toast.success("Shipped."); onChange(); }
  }
  async function del() {
    const { error } = await supabase.from("tasks").delete().eq("id", task.id);
    if (error) toast.error(error.message); else onChange();
  }
  async function doBreakdown() {
    try {
      const r = await breakdown({ data: { taskId: task.id } });
      toast.success(`Broke into ${r.created} blocks`);
      onChange();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  return (
    <li className="flex items-start gap-3 p-4">
      <button onClick={complete} aria-label="Complete"
        className="brutal-border mt-0.5 h-6 w-6 shrink-0 bg-card hover:bg-lime">
        <Check className="m-auto h-3.5 w-3.5 opacity-0 hover:opacity-100" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{task.title}</span>
          {task.parent_task_id && <span className="mono text-[9px] uppercase text-muted-foreground">↳ subtask</span>}
        </div>
        {task.ai_reasoning && (
          <p className="mono mt-1 text-[11px] text-muted-foreground">
            <Sparkles className="mr-1 inline h-3 w-3 text-lime" />{task.ai_reasoning}
          </p>
        )}
        {task.notes && <p className="mt-1 text-sm text-muted-foreground">{task.notes}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {task.estimated_minutes && (
          <span className="brutal-border bg-secondary px-1.5 py-0.5 mono text-[10px] font-bold">{task.estimated_minutes}M</span>
        )}
        {left && (
          <span className={`brutal-border px-1.5 py-0.5 mono text-[10px] font-bold uppercase ${isOverdue ? "bg-urgent text-white" : task.deadline && new Date(task.deadline).toDateString() === new Date().toDateString() ? "bg-lime" : "bg-card"}`}>
            {left}
          </span>
        )}
        <span className={`brutal-border px-1.5 py-0.5 mono text-[10px] font-bold uppercase ${PRIORITY_STYLE[task.priority]}`}>
          {task.priority}
        </span>
        {!task.parent_task_id && (
          <button onClick={doBreakdown} title="AI breakdown into 25-min blocks"
            className="brutal-border bg-ink p-1 text-lime hover:bg-lime hover:text-ink">
            <Sparkles className="h-3.5 w-3.5" />
          </button>
        )}
        <button onClick={del} className="brutal-border bg-card p-1 hover:bg-urgent hover:text-white" aria-label="Delete">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}
