import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { flashcards } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";
import { isUuid } from "@/lib/utils";

const patchCardSchema = z.object({
  mastery: z.coerce.number().int().min(0).max(5),
});

const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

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
    const parsed = patchCardSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const days = INTERVAL_DAYS[parsed.data.mastery] ?? 1;
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + days);

    const [updated] = await db
      .update(flashcards)
      .set({ mastery: parsed.data.mastery, nextReviewAt: nextReview })
      .where(and(eq(flashcards.id, id), eq(flashcards.userId, user.id)))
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
      .delete(flashcards)
      .where(and(eq(flashcards.id, id), eq(flashcards.userId, user.id)))
      .returning({ id: flashcards.id });
    if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
