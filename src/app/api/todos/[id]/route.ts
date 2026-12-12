import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { todos } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

const patchTodoSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  isUrgent: z.boolean().optional(),
  isCompleted: z.boolean().optional(),
  dueDate: z
    .string()
    .trim()
    .refine((s) => !Number.isNaN(Date.parse(s)), "Ngày hết hạn không hợp lệ")
    .nullable()
    .optional(),
});

function parseDueDateInput(value: string | null): Date | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  return new Date(value);
}

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }
    const parsed = patchTodoSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updateObj: Partial<typeof todos.$inferInsert> = {};
    if (parsed.data.title !== undefined) updateObj.title = parsed.data.title;
    if (parsed.data.priority !== undefined) updateObj.priority = parsed.data.priority;
    if (parsed.data.isUrgent !== undefined) updateObj.isUrgent = parsed.data.isUrgent;
    if (parsed.data.status !== undefined) {
      updateObj.status = parsed.data.status;
      updateObj.isCompleted = parsed.data.status === "done";
    } else if (typeof parsed.data.isCompleted === "boolean") {
      updateObj.isCompleted = parsed.data.isCompleted;
      updateObj.status = parsed.data.isCompleted ? "done" : "todo";
    }
    if (parsed.data.dueDate !== undefined) {
      updateObj.dueDate = parseDueDateInput(parsed.data.dueDate);
    }

    if (Object.keys(updateObj).length === 0) {
      return NextResponse.json({ error: "Không có dữ liệu cần cập nhật." }, { status: 400 });
    }

    const [updated] = await db
      .update(todos)
      .set(updateObj)
      .where(and(eq(todos.id, id), eq(todos.userId, user.id)))
      .returning();

    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: "ID không hợp lệ." }, { status: 400 });
    }
    const [deleted] = await db
      .delete(todos)
      .where(and(eq(todos.id, id), eq(todos.userId, user.id)))
      .returning({ id: todos.id });
    if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
