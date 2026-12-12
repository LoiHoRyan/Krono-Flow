import { safeJson } from "@/lib/safe-json";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  subjects,
  todos,
  studyNotes,
  flashcards,
  exams,
  grades,
  goals,
  habits,
  expenses,
  timeBlocks,
  resources,
  scheduleSlots,
  roadmaps,
  roadmapItems,
} from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/auth";

function parseSafeDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || Number.isNaN(Date.parse(trimmed))) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return new Date(`${trimmed}T12:00:00.000Z`);
  return new Date(trimmed);
}

const restoreSchema = z.object({
  subjects: z
    .array(
      z.object({
        id: z.string().nullable().optional(),
        name: z.string().trim().min(1).max(120),
        color: z.string().nullable().optional(),
        targetHours: z.coerce.number().int().nullable().optional(),
      })
    )
    .max(200)
    .optional(),
  todos: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        subjectId: z.string().nullable().optional(),
        priority: z.enum(["low", "medium", "high"]).nullable().optional(),
        status: z.enum(["todo", "in_progress", "done"]).nullable().optional(),
        isUrgent: z.boolean().nullable().optional(),
        isCompleted: z.boolean().nullable().optional(),
        dueDate: z.string().nullable().optional(),
      })
    )
    .max(1000)
    .optional(),
  notes: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        content: z.string().min(1).max(50000),
        subjectId: z.string().nullable().optional(),
        pinned: z.boolean().nullable().optional(),
      })
    )
    .max(500)
    .optional(),
  flashcards: z
    .array(
      z.object({
        front: z.string().trim().min(1).max(2000),
        back: z.string().trim().min(1).max(4000),
        subjectId: z.string().nullable().optional(),
        mastery: z.coerce.number().int().nullable().optional(),
      })
    )
    .max(2000)
    .optional(),
  exams: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        examDate: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Ngày thi không hợp lệ"),
        color: z.string().nullable().optional(),
      })
    )
    .max(200)
    .optional(),
  grades: z
    .array(
      z.object({
        courseName: z.string().trim().min(1).max(140),
        credits: z.coerce.number().int().nullable().optional(),
        score10: z.coerce.number(),
        semester: z.string().nullable().optional(),
      })
    )
    .max(300)
    .optional(),
  goals: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        category: z.string().nullable().optional(),
        currentValue: z.coerce.number().int().nullable().optional(),
        targetValue: z.coerce.number().int().nullable().optional(),
        unit: z.string().nullable().optional(),
        deadline: z.string().nullable().optional(),
      })
    )
    .max(200)
    .optional(),
  habits: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        icon: z.string().nullable().optional(),
        color: z.string().nullable().optional(),
      })
    )
    .max(100)
    .optional(),
  expenses: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        amount: z.coerce.number().int(),
        category: z.string().nullable().optional(),
        spentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .max(1000)
    .optional(),
  timeBlocks: z
    .array(
      z.object({
        blockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        title: z.string().trim().min(1).max(160),
        isDone: z.boolean().nullable().optional(),
        color: z.string().nullable().optional(),
      })
    )
    .max(1000)
    .optional(),
  resources: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        url: z.string().trim().min(1).max(2000),
        category: z.string().nullable().optional(),
        subjectId: z.string().nullable().optional(),
      })
    )
    .max(500)
    .optional(),
  slots: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(1).max(7),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        title: z.string().trim().min(1).max(140),
        location: z.string().nullable().optional(),
        color: z.string().nullable().optional(),
      })
    )
    .max(200)
    .optional(),
  roadmaps: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        description: z.string().nullable().optional(),
        category: z.string().nullable().optional(),
        items: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(180),
              estimatedMinutes: z.coerce.number().int().nullable().optional(),
              status: z.enum(["todo", "in_progress", "done"]).nullable().optional(),
            })
          )
          .max(100)
          .optional(),
      })
    )
    .max(100)
    .optional(),
});

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = restoreSchema.safeParse(await safeJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tệp JSON sao lưu không đúng định dạng" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let count = 0;

    await db.transaction(async (tx) => {
      const subjectMap = new Map<string, string>();
      const resolveSubId = (oldId: string | null | undefined) =>
        oldId && subjectMap.has(oldId) ? (subjectMap.get(oldId) ?? null) : null;

      if (d.subjects?.length) {
        const inserted = await tx
          .insert(subjects)
          .values(
            d.subjects.map((s) => ({
              userId: user.id,
              name: s.name,
              color: s.color || "#2563eb",
              targetHours: Math.max(1, s.targetHours ?? 20),
            }))
          )
          .returning();
        d.subjects.forEach((orig, idx) => {
          const created = inserted[idx];
          if (orig.id && created?.id) subjectMap.set(orig.id, created.id);
        });
        count += d.subjects.length;
      }
      if (d.todos?.length) {
        await tx.insert(todos).values(
          d.todos.map((t) => {
            const done = t.isCompleted ?? t.status === "done";
            return {
              userId: user.id,
              subjectId: resolveSubId(t.subjectId),
              title: t.title,
              priority: t.priority ?? ("medium" as const),
              status: t.status ?? (done ? ("done" as const) : ("todo" as const)),
              isUrgent: t.isUrgent ?? false,
              isCompleted: done,
              dueDate: parseSafeDate(t.dueDate),
            };
          })
        );
        count += d.todos.length;
      }
      if (d.notes?.length) {
        await tx.insert(studyNotes).values(
          d.notes.map((n) => ({
            userId: user.id,
            subjectId: resolveSubId(n.subjectId),
            title: n.title,
            content: n.content,
            pinned: n.pinned ?? false,
          }))
        );
        count += d.notes.length;
      }
      if (d.flashcards?.length) {
        await tx.insert(flashcards).values(
          d.flashcards.map((c) => ({
            userId: user.id,
            subjectId: resolveSubId(c.subjectId),
            front: c.front,
            back: c.back,
            mastery: Math.max(0, Math.min(5, c.mastery ?? 0)),
          }))
        );
        count += d.flashcards.length;
      }
      if (d.exams?.length) {
        await tx.insert(exams).values(
          d.exams.map((e) => ({
            userId: user.id,
            title: e.title,
            examDate: parseSafeDate(e.examDate) ?? new Date(e.examDate),
            color: e.color || "#d97706",
          }))
        );
        count += d.exams.length;
      }
      if (d.grades?.length) {
        await tx.insert(grades).values(
          d.grades.map((g) => ({
            userId: user.id,
            courseName: g.courseName,
            credits: Math.max(1, g.credits ?? 3),
            score10: Math.max(0, Math.min(10, g.score10)),
            semester: g.semester || "HK1",
          }))
        );
        count += d.grades.length;
      }
      if (d.goals?.length) {
        await tx.insert(goals).values(
          d.goals.map((g) => ({
            userId: user.id,
            title: g.title,
            category: g.category || "Học kỳ",
            currentValue: Math.max(0, g.currentValue ?? 0),
            targetValue: Math.max(1, g.targetValue ?? 100),
            unit: g.unit || "%",
            deadline: g.deadline ?? null,
          }))
        );
        count += d.goals.length;
      }
      if (d.habits?.length) {
        await tx.insert(habits).values(
          d.habits.map((h) => ({
            userId: user.id,
            title: h.title,
            icon: h.icon || "target",
            color: h.color || "#10b981",
          }))
        );
        count += d.habits.length;
      }
      if (d.expenses?.length) {
        const validExpenses = d.expenses.filter((ex) => ex.amount > 0);
        if (validExpenses.length) {
          await tx.insert(expenses).values(
            validExpenses.map((ex) => ({
              userId: user.id,
              title: ex.title,
              amount: ex.amount,
              category: ex.category || "Tài liệu",
              spentDate: ex.spentDate,
            }))
          );
          count += validExpenses.length;
        }
      }
      if (d.timeBlocks?.length) {
        await tx.insert(timeBlocks).values(
          d.timeBlocks.map((tb) => ({
            userId: user.id,
            blockDate: tb.blockDate,
            startTime: tb.startTime,
            endTime: tb.endTime,
            title: tb.title,
            isDone: tb.isDone ?? false,
            color: tb.color || "#0f766e",
          }))
        );
        count += d.timeBlocks.length;
      }
      if (d.resources?.length) {
        await tx.insert(resources).values(
          d.resources.map((r) => ({
            userId: user.id,
            subjectId: resolveSubId(r.subjectId),
            title: r.title,
            url: r.url,
            category: r.category || "Tài liệu",
          }))
        );
        count += d.resources.length;
      }
      if (d.slots?.length) {
        await tx.insert(scheduleSlots).values(
          d.slots.map((sl) => ({
            userId: user.id,
            dayOfWeek: sl.dayOfWeek,
            startTime: sl.startTime,
            endTime: sl.endTime,
            title: sl.title,
            location: sl.location ?? null,
            color: sl.color || "#2563eb",
          }))
        );
        count += d.slots.length;
      }
      if (d.roadmaps?.length) {
        for (const rm of d.roadmaps) {
          const [createdRm] = await tx
            .insert(roadmaps)
            .values({
              userId: user.id,
              title: rm.title,
              description: rm.description ?? null,
              category: rm.category || "General",
            })
            .returning();
          if (createdRm && rm.items?.length) {
            await tx.insert(roadmapItems).values(
              rm.items.map((it, idx) => ({
                roadmapId: createdRm.id,
                title: it.title,
                estimatedMinutes: Math.max(1, it.estimatedMinutes ?? 60),
                status: it.status ?? ("todo" as const),
                sortOrder: idx,
              }))
            );
          }
          count += 1;
        }
      }
    });

    return NextResponse.json({ restored: count });
  } catch {
    return NextResponse.json({ error: "Không thể khôi phục bản sao lưu lúc này." }, { status: 500 });
  }
}
