import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export function QuickAdd({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) { setBusy(false); return; }
    const { error } = await supabase.from("tasks").insert({
      user_id: u.user.id,
      title: title.trim(),
      deadline: deadline ? new Date(deadline).toISOString() : null,
      priority,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setTitle(""); setDeadline(""); setPriority("medium");
    toast.success("Task captured");
    onCreated();
  }

  return (
    <form onSubmit={onSubmit} className="brutal-border bg-card grid gap-0 sm:grid-cols-[1fr_auto_auto_auto]">
      <input
        value={title} onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task — what's the deliverable?"
        className="bg-transparent px-4 py-3 text-base focus:outline-none"
      />
      <input
        type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)}
        className="brutal-border border-y-0 border-r-0 sm:border-l-2 bg-transparent px-3 py-3 mono text-xs"
      />
      <select
        value={priority} onChange={(e) => setPriority(e.target.value as "low"|"medium"|"high"|"urgent")}
        className="brutal-border border-y-0 border-r-0 border-l-2 bg-transparent px-3 mono text-xs uppercase tracking-widest"
      >
        <option value="low">low</option>
        <option value="medium">medium</option>
        <option value="high">high</option>
        <option value="urgent">urgent</option>
      </select>
      <button disabled={busy} className="brutal-border border-y-0 border-r-0 border-l-2 bg-lime px-4 mono text-[11px] font-bold uppercase tracking-widest disabled:opacity-50">
        <Plus className="mr-1 inline h-3.5 w-3.5" /> Add
      </button>
    </form>
  );
}
