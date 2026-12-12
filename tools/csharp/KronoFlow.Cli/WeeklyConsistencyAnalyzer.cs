namespace KronoFlow.Cli;

public sealed class WeeklyConsistencySummary
{
    public int CompletedSessions { get; init; }
    public int ActiveDays { get; init; }
    public int TotalMinutes { get; init; }
    public int WeekdayMinutes { get; init; }
    public int WeekendMinutes { get; init; }
    public string BusiestDayOfWeek { get; init; } = "None";
    public int ConsistencyScore { get; init; }
}

public static class WeeklyConsistencyAnalyzer
{
    public static WeeklyConsistencySummary Analyze(BackupDocument doc)
    {
        var vnOffset = TimeSpan.FromHours(7);
        var byDay = new Dictionary<DayOfWeek, int>();
        var distinctDays = new HashSet<DateOnly>();
        int sessionsCount = 0;
        int weekdayMins = 0;
        int weekendMins = 0;

        foreach (var s in doc.Sessions)
        {
            if (!string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase) || s.ActualMinutes <= 0)
                continue;
            if (!DateTimeOffset.TryParse(s.StartedAt, out var dto))
                continue;

            var localDateTime = dto.ToOffset(vnOffset);
            var dayOnly = DateOnly.FromDateTime(localDateTime.Date);
            distinctDays.Add(dayOnly);
            sessionsCount++;

            var dow = localDateTime.DayOfWeek;
            byDay[dow] = byDay.GetValueOrDefault(dow) + s.ActualMinutes;
            if (dow is DayOfWeek.Saturday or DayOfWeek.Sunday)
                weekendMins += s.ActualMinutes;
            else
                weekdayMins += s.ActualMinutes;
        }

        int total = weekdayMins + weekendMins;
        if (total == 0)
        {
            return new WeeklyConsistencySummary();
        }

        string busiest = byDay
            .OrderByDescending(kv => kv.Value)
            .ThenBy(kv => kv.Key)
            .First()
            .Key.ToString();

        double mean = total / 7.0;
        double sumSq = 0;
        foreach (DayOfWeek dow in Enum.GetValues<DayOfWeek>())
        {
            double diff = byDay.GetValueOrDefault(dow) - mean;
            sumSq += diff * diff;
        }
        double cv = mean > 0 ? Math.Sqrt(sumSq / 7.0) / mean : 1.0;
        double balancePts = Math.Max(0.0, 50.0 * (1.0 - Math.Min(1.5, cv) / 1.5));
        double coveragePts = Math.Min(50.0, (distinctDays.Count / 7.0) * 50.0);
        int score = Math.Clamp((int)Math.Round(balancePts + coveragePts), 0, 100);

        return new WeeklyConsistencySummary
        {
            CompletedSessions = sessionsCount,
            ActiveDays = distinctDays.Count,
            TotalMinutes = total,
            WeekdayMinutes = weekdayMins,
            WeekendMinutes = weekendMins,
            BusiestDayOfWeek = busiest,
            ConsistencyScore = score,
        };
    }
}
