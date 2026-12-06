import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { roadmapItems, roadmaps } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";
import { isUuid } from "@/lib/utils";
import { updateRoadmapItemSchema } from "@/lib/validators/study";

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
    const body = await safeJson(req);
    if (!body) {
      return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ." }, { status: 400 });
    }
    const parsed = updateRoadmapItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const owned = await db
      .select({ id: roadmapItems.id })
      .from(roadmapItems)
      .innerJoin(roadmaps, eq(roadmapItems.roadmapId, roadmaps.id))
      .where(and(eq(roadmapItems.id, id), eq(roadmaps.userId, user.id)))
      .limit(1);

    if (!owned[0]) {
      return NextResponse.json(
        { error: "Không tìm thấy chặng lộ trình" },
        { status: 404 }
      );
    }

    const [updated] = await db
      .update(roadmapItems)
      .set({
        status: parsed.data.status,
        completedAt: parsed.data.status === "done" ? new Date() : null,
      })
      .where(eq(roadmapItems.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy chặng lộ trình" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật lộ trình" },
      { status: 500 }
    );
  }
}
