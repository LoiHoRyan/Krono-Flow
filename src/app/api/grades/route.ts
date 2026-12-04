import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { grades } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";

const createGradeSchema = z.object({
  courseName: z.string().trim().min(1).max(120),
  credits: z.coerce.number().int().min(1).max(20),
  score10: z.coerce.number().min(0).max(10),
  semester: z.string().trim().min(1).max(60).default("Học kỳ 1 - Năm học 2025 - 2026"),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db
    .select()
    .from(grades)
    .where(eq(grades.userId, user.id))
    .orderBy(desc(grades.createdAt));
  return NextResponse.json({ data: rows });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = createGradeSchema.safeParse((await safeJson(req)));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const [created] = await db
    .insert(grades)
    .values({
      userId: user.id,
      courseName: parsed.data.courseName,
      credits: parsed.data.credits,
      score10: parsed.data.score10,
      semester: parsed.data.semester,
    })
    .returning();
  return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
