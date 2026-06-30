import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { nextAction, prioritizeTasks, captureVoiceTask } from "@/lib/ai.functions";
import { Mic, Brain, ArrowRight, Square } from "lucide-react";
import { toast } from "sonner";
import { TaskRow, type Task } from "@/components/tasks/TaskRow";
import { QuickAdd } from "@/components/tasks/QuickAdd";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "LifeSaver — Ops brief" }] }),
  component: Dashboard,
});

function Dashboard() {
  const qc = useQueryClient();
  const tasksQ = useQuery({
    queryKey: ["tasks", "open"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks").select("*").neq("status", "done")
        .order("ai_score", { ascending: false, nullsFirst: false })
        .order("deadline", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as Task[];
    },
  });

  const prioritize = useServerFn(prioritizeTasks);
  const coach = useServerFn(nextAction);

  const [coachMsg, setCoachMsg] = useState<string>("Loading next move…");
  useEffect(() => {
    if (!tasksQ.data) return;
    const minimal = tasksQ.data.slice(0, 20).map((t) => ({
      id: t.id, title: t.title, notes: t.notes, deadline: t.deadline, priority: t.priority, estimated_minutes: t.estimated_minutes,
    }));
    coach({ data: { tasks: minimal } }).then((r) => setCoachMsg(r.message)).catch(() => setCoachMsg("Pick the closest deadline and go."));
  }, [tasksQ.data, coach]);

  const prioritizeM = useMutation({
    mutationFn: async () => {
      const minimal = (tasksQ.data ?? []).map((t) => ({
        id: t.id, title: t.title, notes: t.notes, deadline: t.deadline, priority: t.priority, estimated_minutes: t.estimated_minutes,
      }));
      return await prioritize({ data: { tasks: minimal } });
    },
    onSuccess: (r) => { toast.success(`AI re-ranked ${r.updated} tasks`); qc.invalidateQueries({ queryKey: ["tasks"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const open = tasksQ.data ?? [];
  const urgent = open.filter((t) => t.priority === "urgent").length;
  const today = open.filter((t) => t.deadline && new Date(t.deadline).toDateString() === new Date().toDateString()).length;

  return (
    <div className="space-y-6">
      {/* Coach banner */}
      <div className="brutal-card brutal-shadow grid gap-0 md:grid-cols-[1fr_auto]">
        <div className="p-6">
          <p className="slash-label-lime">// AI · Next move</p>
          <p className="mt-2 text-2xl font-extrabold leading-tight">{coachMsg}</p>
        </div>
        <div className="flex items-center gap-2 border-t-2 border-ink p-4 md:border-l-2 md:border-t-0">
          <button
            onClick={() => prioritizeM.mutate()} disabled={prioritizeM.isPending || open.length === 0}
            className="brutal-border bg-lime px-4 py-2 mono text-[11px] font-bold uppercase tracking-widest disabled:opacity-50"
          >
            <Brain className="mr-1 inline h-3.5 w-3.5" />
            {prioritizeM.isPending ? "Ranking…" : "Re-rank"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-0 sm:grid-cols-4">
        <Stat label="OPEN" value={open.length} />
        <Stat label="URGENT" value={urgent} tone="urgent" />
        <Stat label="DUE TODAY" value={today} tone="lime" />
        <Stat label="DONE WEEK" value={<DoneWeek />} />
      </div>

      {/* Quick capture + voice */}
      <div className="grid gap-0 md:grid-cols-[1fr_auto]">
        <QuickAdd onCreated={() => qc.invalidateQueries({ queryKey: ["tasks"] })} />
        <VoiceCapture onCreated={() => qc.invalidateQueries({ queryKey: ["tasks"] })} />
      </div>

      {/* Top tasks */}
      <section className="brutal-card">
        <div className="flex items-center justify-between border-b-2 border-ink p-4">
          <p className="slash-label">// today · ops brief</p>
          <Link to="/tasks" className="mono text-[11px] font-bold uppercase tracking-widest hover:underline">
            All tasks <ArrowRight className="ml-1 inline h-3 w-3" />
          </Link>
        </div>
        {open.length === 0 ? (
          <div className="p-8 text-center mono text-sm text-muted-foreground">// no tasks · add one above</div>
        ) : (
          <ul className="divide-y-2 divide-ink">
            {open.slice(0, 6).map((t) => (
              <TaskRow key={t.id} task={t} onChange={() => qc.invalidateQueries({ queryKey: ["tasks"] })} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "urgent" | "lime" }) {
  const bg = tone === "urgent" ? "bg-urgent text-white" : tone === "lime" ? "bg-lime" : "bg-card";
  return (
    <div className={`brutal-border -ml-0.5 first:ml-0 p-5 ${bg}`}>
      <p className="text-3xl font-extrabold">{value}</p>
      <p className="mono mt-1 text-[10px] font-bold uppercase tracking-widest">{label}</p>
    </div>
  );
}

function DoneWeek() {
  const q = useQuery({
    queryKey: ["tasks", "doneWeek"],
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 86400000).toISOString();
      const { count } = await supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("status", "done").gte("completed_at", since);
      return count ?? 0;
    },
  });
  return <>{q.data ?? 0}</>;
}

function VoiceCapture({ onCreated }: { onCreated: () => void }) {
  const capture = useServerFn(captureVoiceTask);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState<MediaRecorder | null>(null);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("audio", blob, "voice.webm");
          const r = await capture({ data: fd });
          toast.success(`Captured: ${r.task.title}`);
          onCreated();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Voice capture failed");
        } finally { setBusy(false); }
      };
      mr.start();
      setRec(mr);
      setRecording(true);
    } catch {
      toast.error("Mic access denied");
    }
  }
  function stop() { rec?.stop(); setRecording(false); }

  return (
    <button
      onClick={recording ? stop : start} disabled={busy}
      className={`brutal-border brutal-shadow-sm -mt-0.5 md:mt-0 md:-ml-0.5 px-6 py-4 mono text-[11px] font-bold uppercase tracking-widest disabled:opacity-50 ${recording ? "bg-urgent text-white" : "bg-card"}`}
    >
      {busy ? "Transcribing…" : recording ? (<><Square className="mr-1 inline h-3.5 w-3.5" /> Stop & capture</>) : (<><Mic className="mr-1 inline h-3.5 w-3.5" /> Voice task</>)}
    </button>
  );
}
