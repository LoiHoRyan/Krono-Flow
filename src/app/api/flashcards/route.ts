import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { flashcards } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";

const createCardSchema = z.object({
  front: z.string().trim().min(1).max(400),
  back: z.string().trim().min(1).max(1000),
  subjectId: z.string().uuid().nullable().optional(),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rows = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.userId, user.id))
      .orderBy(desc(flashcards.createdAt));
    return NextResponse.json({ data: rows });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = createCardSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const [created] = await db
      .insert(flashcards)
      .values({
        userId: user.id,
        front: parsed.data.front,
        back: parsed.data.back,
        subjectId: parsed.data.subjectId ?? null,
      })
      .returning();
    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
