import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const TaskInput = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  estimated_minutes: z.number().nullable().optional(),
});

function stripJsonFence(s: string): string {
  return s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

// 1) AI prioritization — re-rank all open tasks with reasoning
export const prioritizeTasks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ tasks: z.array(TaskInput) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { callAIChat } = await import("./ai-gateway.server");
    if (data.tasks.length === 0) return { updated: 0 };
    const now = new Date().toISOString();
    const system = `You are LifeSaver, a ruthless productivity OS. Re-rank the user's tasks by what they should do NEXT. Consider deadline pressure, effort, blocking dependencies, and energy. Output a strict JSON object: {"items":[{"id":"...","score":0-100,"priority":"low|medium|high|urgent","reasoning":"one sentence, punchy, second person"}]}. No prose outside JSON.`;
    const user = `NOW: ${now}\nTASKS:\n${JSON.stringify(data.tasks, null, 2)}`;
    const raw = await callAIChat({ system, user, response_format: { type: "json_object" }, temperature: 0.3 });
    let parsed: { items: { id: string; score: number; priority: string; reasoning: string }[] };
    try {
      parsed = JSON.parse(stripJsonFence(raw));
    } catch {
      throw new Error("AI returned invalid JSON");
    }
    const allowed = new Set(["low", "medium", "high", "urgent"]);
    let updated = 0;
    for (const item of parsed.items ?? []) {
      if (!allowed.has(item.priority)) continue;
      const { error } = await context.supabase
        .from("tasks")
        .update({
          ai_score: item.score,
          ai_reasoning: item.reasoning,
          priority: item.priority as "low" | "medium" | "high" | "urgent",
        })
        .eq("id", item.id)
        .eq("user_id", context.userId);
      if (!error) updated++;
    }
    return { updated };
  });

// 2) Autonomous breakdown — split big task into 25-min subtasks
export const breakdownTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ taskId: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    const { callAIChat } = await import("./ai-gateway.server");
    const { data: task, error } = await context.supabase
      .from("tasks").select("*").eq("id", data.taskId).eq("user_id", context.userId).single();
    if (error || !task) throw new Error("Task not found");
    const system = `You break tasks into 25-minute focused execution blocks. Output strict JSON: {"steps":[{"title":"action verb + concrete artifact","estimated_minutes":25,"notes":"optional 1-line how"}]}. 3-8 steps. No prose outside JSON.`;
    const user = `TASK: ${task.title}\nNOTES: ${task.notes ?? "(none)"}\nDEADLINE: ${task.deadline ?? "(none)"}\nESTIMATED TOTAL: ${task.estimated_minutes ?? "?"} min`;
    const raw = await callAIChat({ system, user, response_format: { type: "json_object" } });
    const parsed = JSON.parse(stripJsonFence(raw)) as { steps: { title: string; estimated_minutes: number; notes?: string }[] };
    const rows = (parsed.steps ?? []).map((s) => ({
      user_id: context.userId,
      title: s.title,
      notes: s.notes ?? null,
      estimated_minutes: s.estimated_minutes ?? 25,
      parent_task_id: task.id,
      priority: task.priority,
      deadline: task.deadline,
    }));
    if (rows.length === 0) return { created: 0 };
    const { error: insErr } = await context.supabase.from("tasks").insert(rows);
    if (insErr) throw new Error(insErr.message);
    return { created: rows.length };
  });

// 3) AI scheduling — propose schedule blocks for today
export const proposeSchedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ tasks: z.array(TaskInput), workdayStart: z.string(), workdayEnd: z.string() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { callAIChat } = await import("./ai-gateway.server");
    const system = `You are a scheduling AI. Pack tasks into the user's workday using 25-50 min focus blocks with 5-10 min breaks. Output strict JSON: {"blocks":[{"task_id":"...","start_iso":"...","end_iso":"...","why":"one sentence"}]}. Use the provided dates as today. No prose outside JSON.`;
    const today = new Date().toISOString().slice(0, 10);
    const user = `TODAY: ${today}\nWORK WINDOW: ${data.workdayStart} - ${data.workdayEnd}\nTASKS:\n${JSON.stringify(data.tasks)}`;
    const raw = await callAIChat({ system, user, response_format: { type: "json_object" } });
    return JSON.parse(stripJsonFence(raw)) as { blocks: { task_id: string; start_iso: string; end_iso: string; why: string }[] };
  });

// 4) Next-action coach — one sentence "do this now"
export const nextAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ tasks: z.array(TaskInput) }).parse(d))
  .handler(async ({ data }) => {
    const { callAIChat } = await import("./ai-gateway.server");
    if (data.tasks.length === 0) return { message: "No tasks. Add one and let's move." };
    const system = `You are LifeSaver's drill-sergeant coach. Given current tasks, output ONE crisp sentence telling the user the single next thing to do RIGHT NOW. Mention duration. Punchy, direct, second person. Max 18 words.`;
    const user = JSON.stringify(data.tasks);
    const text = await callAIChat({ system, user, temperature: 0.5 });
    return { message: text.trim() };
  });

// 5) Voice capture — transcribe + parse into task
export const captureVoiceTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("Expected FormData");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { callAIChat, transcribeAudio } = await import("./ai-gateway.server");
    const file = data.get("audio");
    if (!(file instanceof Blob)) throw new Error("No audio file");
    const transcript = await transcribeAudio(file);
    if (!transcript.trim()) throw new Error("Empty transcript");
    const system = `Extract a task from the user's voice note. Output strict JSON: {"title":"...","notes":"...|null","deadline":"ISO8601|null","priority":"low|medium|high|urgent","estimated_minutes":number|null}. Be concise.`;
    const raw = await callAIChat({ system, user: `NOW: ${new Date().toISOString()}\nTRANSCRIPT: ${transcript}`, response_format: { type: "json_object" } });
    const t = JSON.parse(stripJsonFence(raw)) as { title: string; notes: string | null; deadline: string | null; priority: "low"|"medium"|"high"|"urgent"; estimated_minutes: number | null };
    const { data: inserted, error } = await context.supabase.from("tasks").insert({
      user_id: context.userId,
      title: t.title,
      notes: t.notes,
      deadline: t.deadline,
      priority: t.priority,
      estimated_minutes: t.estimated_minutes,
    }).select().single();
    if (error) throw new Error(error.message);
    return { transcript, task: inserted };
  });
