namespace KronoFlow.Cli;

public sealed class SubjectTargetProgress
{
    public string SubjectName { get; init; } = "";
    public double CompletedHours { get; init; }
    public int TargetHours { get; init; }
    public double RemainingHours { get; init; }
    public double CompletionPercent { get; init; }
}

public static class FocusTargetAuditor
{
    public static IReadOnlyList<SubjectTargetProgress> AuditSubjects(BackupDocument doc)
    {
        var minutesBySubject = new Dictionary<string, int>(StringComparer.Ordinal);
        foreach (var session in doc.Sessions)
        {
            if (!string.Equals(session.Status, "completed", StringComparison.OrdinalIgnoreCase))
                continue;
            if (string.IsNullOrWhiteSpace(session.SubjectId) || session.ActualMinutes <= 0)
                continue;
            minutesBySubject[session.SubjectId] =
                minutesBySubject.GetValueOrDefault(session.SubjectId) + session.ActualMinutes;
        }

        var rows = new List<SubjectTargetProgress>(doc.Subjects.Count);
        foreach (var sub in doc.Subjects)
        {
            int mins = minutesBySubject.GetValueOrDefault(sub.Id);
            double doneHours = Math.Round(mins / 60.0, 2);
            int target = Math.Max(1, sub.TargetHours);
            double remaining = Math.Round(Math.Max(0.0, target - doneHours), 2);
            double pct = Math.Round(Math.Min(100.0, (doneHours / target) * 100.0), 1);

            rows.Add(new SubjectTargetProgress
            {
                SubjectName = string.IsNullOrWhiteSpace(sub.Name) ? "Untitled" : sub.Name.Trim(),
                CompletedHours = doneHours,
                TargetHours = target,
                RemainingHours = remaining,
                CompletionPercent = pct,
            });
        }

        return rows
            .OrderBy(r => r.CompletionPercent)
            .ThenByDescending(r => r.RemainingHours)
            .ToList();
    }
}
