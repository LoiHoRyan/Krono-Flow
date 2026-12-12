import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { grades } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

const updateGradeSchema = z.object({
  courseName: z.string().trim().min(1).max(120).optional(),
  credits: z.coerce.number().int().min(1).max(20).optional(),
  score10: z.coerce.number().min(0).max(10).optional(),
  semester: z.string().trim().min(1).max(60).optional(),
});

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
  const parsed = updateGradeSchema.safeParse((await safeJson(req)));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Không có dữ liệu cần cập nhật." }, { status: 400 });
  }
  const [updated] = await db
    .update(grades)
    .set(parsed.data)
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)))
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
    .delete(grades)
    .where(and(eq(grades.id, id), eq(grades.userId, user.id)))
    .returning({ id: grades.id });
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
