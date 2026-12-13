namespace KronoFlow.Cli;

public sealed class BurnoutRiskSummary
{
    public int TotalSessions { get; init; }
    public int AbortedSessions { get; init; }
    public int LateNightMinutes { get; init; }
    public int OverloadDays { get; init; }
    public int BurnoutScore { get; init; }
    public string RiskLevel { get; init; } = "LOW";
}

public static class BurnoutRiskAnalyzer
{
    public static BurnoutRiskSummary Analyze(BackupDocument doc)
    {
        if (doc.Sessions.Count == 0)
            return new BurnoutRiskSummary();

        var vnOffset = TimeSpan.FromHours(7);
        int dailyGoal = Math.Max(30, doc.User?.DailyGoalMinutes ?? 120);
        int aborted = 0;
        int lateNightMins = 0;
        int completedMins = 0;
        var minsByDay = new Dictionary<DateOnly, int>();

        foreach (var s in doc.Sessions)
        {
            if (string.Equals(s.Status, "aborted", StringComparison.OrdinalIgnoreCase))
            {
                aborted++;
                continue;
            }
            if (!string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase) || s.ActualMinutes <= 0)
                continue;

            completedMins += s.ActualMinutes;
            if (DateTimeOffset.TryParse(s.StartedAt, out var dto))
            {
                var local = dto.ToOffset(vnOffset);
                var day = DateOnly.FromDateTime(local.Date);
                minsByDay[day] = minsByDay.GetValueOrDefault(day) + s.ActualMinutes;
                if (local.Hour >= 23 || local.Hour < 5)
                    lateNightMins += s.ActualMinutes;
            }
        }

        double abortRate = (double)aborted / doc.Sessions.Count;
        double lateRatio = completedMins > 0 ? (double)lateNightMins / completedMins : 0.0;
        int overloadDays = minsByDay.Values.Count(m => m > (int)Math.Round(dailyGoal * 1.5));

        int score = Math.Clamp(
            (int)Math.Round(abortRate * 45.0 + lateRatio * 35.0 + Math.Min(20.0, overloadDays * 7.0)),
            0,
            100
        );
        string risk = score >= 60 ? "HIGH" : score >= 30 ? "MODERATE" : "LOW";

        return new BurnoutRiskSummary
        {
            TotalSessions = doc.Sessions.Count,
            AbortedSessions = aborted,
            LateNightMinutes = lateNightMins,
            OverloadDays = overloadDays,
            BurnoutScore = score,
            RiskLevel = risk,
        };
    }
}
