import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { proposeSchedule } from "@/lib/ai.functions";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Task } from "@/components/tasks/TaskRow";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [{ title: "LifeSaver — Calendar" }],
  }),
  component: CalendarPage,
});

type Block = {
  task_id: string;
  start_iso: string;
  end_iso: string;
  why: string;
};

function CalendarPage() {
  const qc = useQueryClient();
  const propose = useServerFn(proposeSchedule);

  const [blocks, setBlocks] = useState<Block[]>([]);

  const tasksQ = useQuery({
    queryKey: ["tasks", "open"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .neq("status", "done");

      if (error) throw error;

      return (data ?? []) as Task[];
    },
  });

  async function generate() {
    if (!tasksQ.data?.length) {
      toast.error("No tasks available to schedule.");
      return;
    }

    const minimal = tasksQ.data.slice(0, 15).map((t) => ({
      id: t.id,
      title: t.title,
      notes: t.notes,
      deadline: t.deadline,
      priority: t.priority,
      estimated_minutes: t.estimated_minutes,
    }));

    try {
      const result = await propose({
        data: {
          tasks: minimal,
          workdayStart: "09:00",
          workdayEnd: "18:00",
        },
      });

      setBlocks(result.blocks ?? []);

      toast.success(
        `AI proposed ${result.blocks?.length ?? 0} schedule blocks.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI scheduling failed.");
    }
  }

  async function commit() {
    try {
      for (const block of blocks) {
        const { error } = await supabase
          .from("tasks")
          .update({
            scheduled_for: block.start_iso,
          })
          .eq("id", block.task_id);

        if (error) throw error;
      }

      await qc.invalidateQueries({
        queryKey: ["tasks", "open"],
      });

      await tasksQ.refetch();

      toast.success("Schedule committed successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Commit failed.");
    }
  }

  if (tasksQ.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        Loading calendar...
      </div>
    );
  }

  if (tasksQ.error) {
    return (
      <div className="flex h-64 items-center justify-center text-red-500">
        Failed to load tasks.
      </div>
    );
  }

  const tasksById = new Map(
    (tasksQ.data ?? []).map((task) => [task.id, task])
  );

  const priorityColor = (priority?: string) => {
    switch (priority) {
      case "urgent":
        return "#ef4444";

      case "high":
        return "#f97316";

      case "medium":
        return "#eab308";

      case "low":
        return "#22c55e";

      default:
        return "#3b82f6";
    }
  };

  const deadlineEvents = (tasksQ.data ?? [])
    .filter((task) => task.deadline)
    .map((task) => ({
      id: `deadline-${task.id}`,
      title: task.title,
      start: task.deadline!,
      allDay: true,
      backgroundColor: priorityColor(task.priority),
      borderColor: priorityColor(task.priority),
      extendedProps: {
        taskTitle: task.title,
      },
    }));

  const scheduleEvents = blocks.map((block, index) => {
    const task = tasksById.get(block.task_id);

    return {
      id: `schedule-${index}`,
      title: task?.title ?? "Task",
      start: block.start_iso,
      end: block.end_iso,
      allDay: false,
      backgroundColor: priorityColor(task?.priority),
      borderColor: priorityColor(task?.priority),
      extendedProps: {
        taskTitle: task?.title,
        why: block.why,
      },
    };
  });

  const calendarEvents = [...deadlineEvents, ...scheduleEvents];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="slash-label-lime">// calendar</p>

          <h1 className="text-4xl font-extrabold">
            Pack the day.
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            onClick={generate}
            className="brutal-border brutal-shadow-sm bg-lime px-4 py-2 mono text-[11px] font-bold uppercase tracking-widest"
          >
            <Sparkles className="mr-1 inline h-3.5 w-3.5" />
            AI Propose
          </button>

          {blocks.length > 0 && (
            <button
              onClick={commit}
              className="brutal-border bg-ink px-4 py-2 mono text-[11px] font-bold uppercase tracking-widest text-lime"
            >
              Commit Schedule
            </button>
          )}
        </div>
      </header>

      <div className="brutal-card brutal-shadow p-5">
        <p className="mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Google Calendar sync • Coming soon
        </p>

        <p className="mt-2 text-sm text-muted-foreground">
          View your deadlines and AI-generated schedule directly inside
          LifeSaver.
        </p>
      </div>

      <section className="brutal-card p-4 bg-white rounded-lg">
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          height="auto"
          events={calendarEvents}
          editable={false}
          selectable={true}
          eventClick={(info) => {
            toast.success(
              info.event.extendedProps.taskTitle ??
                info.event.title
            );
          }}
          dateClick={(info) => {
            toast.info(`Selected ${info.dateStr}`);
          }}
        />
      </section>
    </div>
  );
}