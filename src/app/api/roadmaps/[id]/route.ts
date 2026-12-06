import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { roadmaps } from "@/db/schema";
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
    const [deleted] = await db
      .delete(roadmaps)
      .where(and(eq(roadmaps.id, id), eq(roadmaps.userId, user.id)))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Không tìm thấy lộ trình" }, { status: 404 });
    }
    return NextResponse.json({ data: deleted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa lộ trình" },
      { status: 500 }
    );
  }
}
