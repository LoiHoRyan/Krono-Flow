import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { scheduleSlots } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

export const dynamic = "force-dynamic";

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
  await db
    .delete(scheduleSlots)
    .where(and(eq(scheduleSlots.id, id), eq(scheduleSlots.userId, user.id)));
  return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
