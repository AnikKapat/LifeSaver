import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import type { Database } from "@/integrations/supabase/types";

type TaskAlertRow = {
  id: string;
  title: string;
  deadline: string | null;
  status: string | null;
  user_id: string | null;
};

const ONE_HOUR_MS = 1000 * 60 * 60;
const alertedTaskIds = new Set<string>();
let schedulerStarted = false;

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url) throw new Error("Missing SUPABASE_URL for deadline alerts");

  if (serviceRoleKey) {
    return createClient<Database>(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    });
  }

  if (publishableKey) {
    return createClient<Database>(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    });
  }

  throw new Error("Missing Supabase credentials for deadline alerts");
}

function getRecipientEmail(): string | null {
  return process.env.ALERT_EMAIL_TO || process.env.SMTP_TO || process.env.SMTP_USER || process.env.EMAIL_TO || null;
}

async function sendDeadlineEmail(task: TaskAlertRow): Promise<boolean> {
  const recipient = getRecipientEmail();
  if (!recipient) {
    console.warn("Deadline alert skipped because no alert email recipient is configured.");
    return false;
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromAddress = process.env.SMTP_FROM || smtpUser || "alerts@example.com";

  if (!smtpHost || !smtpUser || !smtpPass) {
    console.warn("Deadline alert skipped because SMTP settings are incomplete.");
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const deadline = new Date(task.deadline ?? "").toLocaleString();
  await transporter.sendMail({
    from: fromAddress,
    to: recipient,
    subject: `Deadline alert: ${task.title}`,
    text: `Your task "${task.title}" is due at ${deadline}.`,
    html: `<p>Your task <strong>${task.title}</strong> is due at <strong>${deadline}</strong>.</p>`,
  });

  return true;
}

export async function checkDeadlineAlerts(): Promise<number> {
  const now = Date.now();
  const windowEnd = now + ONE_HOUR_MS;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id,title,deadline,status,user_id")
    .neq("status", "done")
    .not("deadline", "is", null)
    .lte("deadline", new Date(windowEnd).toISOString())
    .gte("deadline", new Date(now).toISOString());

  if (error) {
    console.error("Deadline alert check failed", error);
    return 0;
  }

  let sent = 0;
  for (const task of (data ?? []) as TaskAlertRow[]) {
    if (!task.id || alertedTaskIds.has(task.id)) continue;
    const emailSent = await sendDeadlineEmail(task);
    if (emailSent) {
      alertedTaskIds.add(task.id);
      sent += 1;
    }
  }

  return sent;
}

export function scheduleDeadlineAlerts(intervalMs = 60_000): void {
  if (schedulerStarted) return;
  schedulerStarted = true;

  void checkDeadlineAlerts().catch((error) => {
    console.error("Initial deadline alert scan failed", error);
  });

  setInterval(() => {
    void checkDeadlineAlerts().catch((error) => {
      console.error("Scheduled deadline alert scan failed", error);
    });
  }, intervalMs);
}
