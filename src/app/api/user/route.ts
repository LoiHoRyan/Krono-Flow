import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";

const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  bio: z.string().trim().max(200).optional(),
  dailyGoalMinutes: z.coerce.number().int().min(15).max(720).optional(),
  theme: z.string().trim().min(1).max(40).optional(),
  customAccent: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  fontStyle: z.enum(["editorial", "studio", "soft", "sans", "serif", "mono"]).optional(),
  wallpaper: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^[a-z0-9_-]+$/i.test(v) || /^https?:\/\/[^\s"'()<>]+$/i.test(v),
      "Wallpaper không hợp lệ"
    )
    .optional(),
  avatarUrl: z
    .string()
    .max(150000)
    .refine(
      (v) =>
        v === "" ||
        /^https?:\/\//i.test(v) ||
        /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(v),
      "URL ảnh đại diện không hợp lệ"
    )
    .nullable()
    .optional(),
  borderRadius: z.enum(["sharp", "normal", "soft"]).optional(),
  useStreakFreezeForDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ data: null }, { status: 200 });
    const { passwordHash: _pw, ...safeUser } = user;
    return NextResponse.json({ data: safeUser });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = updateUserSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { useStreakFreezeForDate, ...rest } = parsed.data;
    const updatePayload: Partial<typeof users.$inferInsert> = {
      ...rest,
      ...(rest.avatarUrl === "" ? { avatarUrl: null } : {}),
    };

    if (useStreakFreezeForDate) {
      let existingDates: string[] = [];
      try {
        existingDates = JSON.parse(user.frozenDates || "[]");
      } catch {
        existingDates = [];
      }
      if (!existingDates.includes(useStreakFreezeForDate)) {
        if (user.streakFreezes <= 0) {
          return NextResponse.json({ error: "Hết thẻ đóng băng" }, { status: 400 });
        }
        existingDates.push(useStreakFreezeForDate);
        updatePayload.streakFreezes = user.streakFreezes - 1;
        updatePayload.frozenDates = JSON.stringify(existingDates);
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      const { passwordHash: _pw, ...safeUser } = user;
      return NextResponse.json({ data: safeUser });
    }

    const [updated] = await db
      .update(users)
      .set(updatePayload)
      .where(eq(users.id, user.id))
      .returning();

    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { passwordHash: _pw, ...safeUser } = updated;
    return NextResponse.json({ data: safeUser });
  } catch {
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ." }, { status: 500 });
  }
}
