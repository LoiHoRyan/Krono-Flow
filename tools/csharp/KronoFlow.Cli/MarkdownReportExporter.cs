using System.Globalization;
using System.Text;

namespace KronoFlow.Cli;

public static class MarkdownReportExporter
{
    public static string Generate(BackupDocument doc, DateOnly? referenceDate = null)
    {
        var refDay = referenceDate ?? DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var streak = StreakAnalyzer.Analyze(doc, refDay);
        var gpa = GpaSimulator.Compute(doc.Grades);
        var audit = BackupAuditService.Validate(doc);

        var openTodos = doc.Todos
            .Where(t => !t.IsCompleted)
            .OrderByDescending(t => string.Equals(t.Priority, "high", StringComparison.OrdinalIgnoreCase))
            .ThenBy(t => t.DueDate ?? "9999-12-31", StringComparer.Ordinal)
            .ToList();

        int masteredCards = doc.Flashcards.Count(c => c.Mastery >= 3);

        var sb = new StringBuilder();
        sb.AppendLine($"# KronoFlow Study Report — {doc.User?.Name ?? "Learner"}");
        sb.AppendLine($"Generated: {refDay.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}");
        sb.AppendLine();

        sb.AppendLine("## Overview");
        sb.AppendLine($"- Total Focus Time: {streak.TotalFocusMinutes} min ({streak.CompletedSessions} completed sessions)");
        sb.AppendLine($"- Study Streak: {streak.CurrentStreakDays} day(s) current / {streak.LongestStreakDays} day(s) longest");
        sb.AppendLine($"- Peak Window (UTC+7): {streak.PeakBucket}");
        sb.AppendLine($"- Flashcards Mastered (>=3): {masteredCards} / {doc.Flashcards.Count}");
        sb.AppendLine(FormattableString.Invariant(
            $"- Cumulative GPA: {gpa.Gpa4:F2}/4.0 ({gpa.Gpa10:F2}/10 · {gpa.TotalCredits} credits · {gpa.Standing})"
        ));
        sb.AppendLine($"- Timetable Conflicts: {audit.TimetableConflicts}");
        sb.AppendLine();

        if (doc.Grades.Count > 0)
        {
            sb.AppendLine("## Semester GPA Breakdown");
            sb.AppendLine("| Semester | Credits | GPA (10) | GPA (4.0) |");
            sb.AppendLine("| --- | ---: | ---: | ---: |");
            foreach (var sem in doc.Grades.GroupBy(g => g.Semester).OrderBy(g => g.Key, StringComparer.Ordinal))
            {
                var s = GpaSimulator.Compute(sem);
                sb.AppendLine(FormattableString.Invariant(
                    $"| {sem.Key} | {s.TotalCredits} | {s.Gpa10:F2} | {s.Gpa4:F2} |"
                ));
            }
            sb.AppendLine();
        }

        if (openTodos.Count > 0)
        {
            sb.AppendLine($"## Open Tasks ({openTodos.Count})");
            foreach (var t in openTodos.Take(15))
            {
                string due = string.IsNullOrWhiteSpace(t.DueDate) ? "No deadline" : t.DueDate[..Math.Min(10, t.DueDate.Length)];
                sb.AppendLine($"- [ ] [{t.Priority.ToUpperInvariant()}] {t.Title} ({due})");
            }
            sb.AppendLine();
        }

        if (doc.Exams.Count > 0)
        {
            sb.AppendLine("## Exams");
            foreach (var ex in doc.Exams.OrderBy(e => e.ExamDate, StringComparer.Ordinal))
            {
                sb.AppendLine($"- {ex.Title}: {ex.ExamDate}");
            }
        }

        return sb.ToString();
    }
}
