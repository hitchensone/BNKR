import { createClient } from "@/lib/supabase/server";
import { callFunction } from "@/lib/supabase/functions";
import type { Priority, StaffMember, Task, TaskColumn, TaskComment, Template } from "@/lib/go-up/types";

// Camada de dados do GO UP (demandas, fluxo, modelos e equipe).

export async function listColumns() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_columns").select("*").order("position");
  if (error) throw error;
  return data as TaskColumn[];
}

export async function listStaff() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_staff");
  if (error) throw error;
  return (data ?? []) as StaffMember[];
}

export async function listProjectTasks(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").select("*").eq("project_id", projectId).order("position");
  if (error) throw error;
  return data as Task[];
}

/** Resumo por projeto para a visão geral: total, abertas e atrasadas. */
export async function listTaskCounts(today: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").select("project_id, completed_at, due_date").is("parent_id", null);
  if (error) throw error;
  const counts = new Map<string, { total: number; open: number; late: number }>();
  for (const t of data ?? []) {
    const c = counts.get(t.project_id) ?? { total: 0, open: 0, late: 0 };
    c.total++;
    if (!t.completed_at) {
      c.open++;
      if (t.due_date && t.due_date < today) c.late++;
    }
    counts.set(t.project_id, c);
  }
  return counts;
}

export async function listMyTasks(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(name, client:clients(name, trade_name))")
    .eq("assignee_id", userId)
    .is("completed_at", null)
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data as (Task & { project: { name: string; client: { name: string; trade_name: string | null } | null } | null })[];
}

export async function getTask(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Task | null;
}

export async function getTaskDetails(id: string) {
  const supabase = await createClient();
  const [subtasks, comments] = await Promise.all([
    supabase.from("tasks").select("*").eq("parent_id", id).order("position").order("created_at"),
    supabase.from("task_comments").select("*").eq("task_id", id).order("created_at"),
  ]);
  if (subtasks.error) throw subtasks.error;
  if (comments.error) throw comments.error;
  return { subtasks: subtasks.data as Task[], comments: comments.data as TaskComment[] };
}

export type TaskInput = {
  project_id: string;
  column_id: string;
  title: string;
  description?: string | null;
  priority: Priority;
  assignee_id: string | null;
  due_date: string | null;
  stage_id: string | null;
  parent_id?: string | null;
  visible_to_client?: boolean;
  requested_by: string;
};

export async function createTask(input: TaskInput) {
  const supabase = await createClient();
  // Entra no fim da coluna.
  const { data: last } = await supabase.from("tasks").select("position").eq("project_id", input.project_id)
    .eq("column_id", input.column_id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("tasks").insert({ ...input, position: (last?.position ?? 0) + 1 });
  if (error) throw error;
}

export async function updateTask(id: string, patch: Partial<Omit<Task, "id" | "project_id" | "created_at" | "completed_at">>) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

export async function addComment(taskId: string, body: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_comments").insert({ task_id: taskId, body });
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Fluxo (colunas)
// ---------------------------------------------------------------------
export async function createColumn(name: string, tint: string, is_done: boolean) {
  const supabase = await createClient();
  const cols = await listColumns();
  // Nova coluna entra antes das colunas de concluído.
  const firstDone = cols.find((c) => c.is_done);
  const position = is_done || !firstDone ? (cols.at(-1)?.position ?? -1) + 1 : firstDone.position;
  if (!is_done && firstDone) {
    for (const c of cols.filter((c) => c.position >= position).reverse()) {
      await supabase.from("task_columns").update({ position: c.position + 1 }).eq("id", c.id);
    }
  }
  const { error } = await supabase.from("task_columns").insert({ name, tint, is_done, position });
  if (error) throw error;
}

export async function updateColumn(id: string, patch: { name?: string; tint?: string; is_done?: boolean }) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_columns").update(patch).eq("id", id);
  if (error) throw error;
}

/** Troca a coluna de lugar com a vizinha. */
export async function moveColumn(id: string, direction: -1 | 1) {
  const supabase = await createClient();
  const cols = await listColumns();
  const i = cols.findIndex((c) => c.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= cols.length) return;
  await supabase.from("task_columns").update({ position: cols[j].position }).eq("id", cols[i].id);
  await supabase.from("task_columns").update({ position: cols[i].position }).eq("id", cols[j].id);
}

/** Exclui a coluna, levando as demandas dela para outra. */
export async function deleteColumn(id: string, moveTo: string) {
  const supabase = await createClient();
  if (id === moveTo) throw new Error("Escolha outra coluna para as demandas.");
  const { error: moveError } = await supabase.from("tasks").update({ column_id: moveTo }).eq("column_id", id);
  if (moveError) throw moveError;
  const { error } = await supabase.from("task_columns").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Modelos
// ---------------------------------------------------------------------
export async function listTemplates() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_templates")
    .select("*, items:template_items(*)")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((t) => ({ ...t, items: [...t.items].sort((a, b) => a.position - b.position) })) as Template[];
}

export async function applyTemplate(projectId: string, templateId: string, start: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("apply_template", { _project_id: projectId, _template_id: templateId, _start: start });
  if (error) throw error;
  return data as number;
}

export async function createTemplate(name: string, description: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_templates").insert({ name, description });
  if (error) throw error;
}

export async function deleteTemplate(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_templates").delete().eq("id", id);
  if (error) throw error;
}

export async function addTemplateItem(item: Omit<Template["items"][number], "id" | "position">) {
  const supabase = await createClient();
  const { data: last } = await supabase.from("template_items").select("position").eq("template_id", item.template_id)
    .order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("template_items").insert({ ...item, position: (last?.position ?? -1) + 1 });
  if (error) throw error;
}

export async function deleteTemplateItem(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("template_items").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Equipe (roda na Edge Function "acessos", que tem a chave de serviço)
// ---------------------------------------------------------------------
export async function createStaffMember(email: string, fullName: string, role: "team" | "admin") {
  const { password } = await callFunction<{ password: string }>("acessos", { acao: "criar_equipe", email, nome: fullName, papel: role });
  return password;
}

/** Remove alguém da equipe. Nunca remove o owner nem a própria conta (conferido na função). */
export async function removeStaffMember(userId: string, _currentUserId: string) {
  void _currentUserId;
  await callFunction("acessos", { acao: "remover_equipe", user_id: userId });
}
