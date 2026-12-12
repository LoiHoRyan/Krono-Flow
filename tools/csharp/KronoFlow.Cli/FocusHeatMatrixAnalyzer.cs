namespace KronoFlow.Cli;

public sealed class FocusHeatMatrixReport
{
    public int TotalMinutes { get; init; }
    public string PeakDay { get; init; } = "None";
    public string PeakBucket { get; init; } = "None";
    public int PeakMinutes { get; init; }
}

public static class FocusHeatMatrixAnalyzer
{
    private static readonly string[] Buckets = ["Morning", "Afternoon", "Evening", "LateNight"];

    public static string ClassifyBucket(int hour)
    {
        if (hour >= 5 && hour <= 11) return "Morning";
        if (hour >= 12 && hour <= 17) return "Afternoon";
        if (hour >= 18 && hour <= 22) return "Evening";
        return "LateNight";
    }

    public static FocusHeatMatrixReport Analyze(BackupDocument doc)
    {
        var vnOffset = TimeSpan.FromHours(7);
        var grid = new Dictionary<(DayOfWeek Day, string Bucket), int>();
        int total = 0;

        foreach (var s in doc.Sessions)
        {
            if (!string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase) || s.ActualMinutes <= 0)
                continue;
            if (!DateTimeOffset.TryParse(s.StartedAt, out var dto))
                continue;

            var local = dto.ToOffset(vnOffset);
            var key = (local.DayOfWeek, ClassifyBucket(local.Hour));
            grid[key] = grid.GetValueOrDefault(key) + s.ActualMinutes;
            total += s.ActualMinutes;
        }

        if (total == 0)
            return new FocusHeatMatrixReport();

        var best = grid
            .OrderByDescending(kv => kv.Value)
            .ThenBy(kv => kv.Key.Day)
            .ThenBy(kv => Array.IndexOf(Buckets, kv.Key.Bucket))
            .First();

        return new FocusHeatMatrixReport
        {
            TotalMinutes = total,
            PeakDay = best.Key.Day.ToString(),
            PeakBucket = best.Key.Bucket,
            PeakMinutes = best.Value,
        };
    }
}
