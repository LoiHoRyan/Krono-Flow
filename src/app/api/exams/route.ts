import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { exams } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";

const createExamSchema = z.object({
  title: z.string().trim().min(1).max(120),
  examDate: z.string().min(8).refine((s) => !Number.isNaN(Date.parse(s)), "Ngày thi không hợp lệ"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#f59e0b"),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rows = await db
      .select()
      .from(exams)
      .where(eq(exams.userId, user.id))
      .orderBy(asc(exams.examDate));
    return NextResponse.json({ data: rows });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = createExamSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const rawDate = parsed.data.examDate.trim();
    const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? new Date(`${rawDate}T12:00:00.000Z`)
      : new Date(rawDate);
    const [created] = await db
      .insert(exams)
      .values({
        userId: user.id,
        title: parsed.data.title,
        examDate: normalizedDate,
        color: parsed.data.color,
      })
      .returning();
    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
