namespace KronoFlow.Cli;

public sealed class SubjectGoalProjection
{
    public string SubjectName { get; init; } = "";
    public int RemainingMinutes { get; init; }
    public int RemainingPomodoros { get; init; }
    public int EstimatedDays { get; init; }
}

public static class SubjectGoalProjector
{
    public static IReadOnlyList<SubjectGoalProjection> Project(BackupDocument doc, int? dailyMinutesOverride = null)
    {
        int dailyGoal = dailyMinutesOverride is > 0
            ? dailyMinutesOverride.Value
            : Math.Max(25, doc.User?.DailyGoalMinutes ?? 120);

        int totalSessions = doc.Sessions.Count;
        int completedCount = doc.Sessions.Count(s => string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase));
        double completionRatio = totalSessions > 0 ? (double)completedCount / totalSessions : 1.0;
        double effectiveDaily = Math.Max(15.0, dailyGoal * Math.Clamp(completionRatio, 0.35, 1.0));

        var doneBySub = new Dictionary<string, int>(StringComparer.Ordinal);
        foreach (var s in doc.Sessions)
        {
            if (!string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase)) continue;
            if (string.IsNullOrWhiteSpace(s.SubjectId) || s.ActualMinutes <= 0) continue;
            doneBySub[s.SubjectId] = doneBySub.GetValueOrDefault(s.SubjectId) + s.ActualMinutes;
        }

        var list = new List<SubjectGoalProjection>(doc.Subjects.Count);
        foreach (var sub in doc.Subjects)
        {
            int targetMins = Math.Max(1, sub.TargetHours) * 60;
            int doneMins = doneBySub.GetValueOrDefault(sub.Id);
            int remMins = Math.Max(0, targetMins - doneMins);
            int remPomos = remMins > 0 ? (int)Math.Ceiling(remMins / 25.0) : 0;
            int estDays = remMins > 0 ? (int)Math.Ceiling(remMins / effectiveDaily) : 0;

            list.Add(new SubjectGoalProjection
            {
                SubjectName = string.IsNullOrWhiteSpace(sub.Name) ? "Untitled" : sub.Name.Trim(),
                RemainingMinutes = remMins,
                RemainingPomodoros = remPomos,
                EstimatedDays = estDays,
            });
        }

        return list
            .OrderByDescending(x => x.RemainingMinutes)
            .ThenBy(x => x.SubjectName, StringComparer.Ordinal)
            .ToList();
    }
}
