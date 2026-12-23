namespace KronoFlow.Cli;

public sealed class SubjectVelocityItem
{
    public string Subject { get; init; } = "";
    public int RemainingMinutes { get; init; }
    public double DailyVelocityMinutes { get; init; }
    public int? EtaDays { get; init; }
    public string Status { get; init; } = "STALLED";
}

public sealed class GoalVelocitySummary
{
    public int WindowDays { get; init; } = 14;
    public int TotalSubjects { get; init; }
    public int OnTrackCount { get; init; }
    public int StalledCount { get; init; }
    public List<SubjectVelocityItem> Subjects { get; init; } = [];
}

public static class GoalVelocityAnalyzer
{
    public static GoalVelocitySummary Analyze(BackupDocument doc, DateOnly? refDate = null, int windowDays = 14)
    {
        int win = Math.Max(1, windowDays);
        var today = refDate ?? DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).Date);
        var winStart = today.AddDays(-(win - 1));
        var vnOffset = TimeSpan.FromHours(7);

        var totalBySub = new Dictionary<string, int>();
        var recentBySub = new Dictionary<string, int>();

        foreach (var s in doc.Sessions)
        {
            if (!string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase))
                continue;
            if (string.IsNullOrEmpty(s.SubjectId) || s.ActualMinutes <= 0)
                continue;

            totalBySub[s.SubjectId] = totalBySub.GetValueOrDefault(s.SubjectId) + s.ActualMinutes;
            if (DateTimeOffset.TryParse(s.StartedAt, out var dto))
            {
                var day = DateOnly.FromDateTime(dto.ToOffset(vnOffset).Date);
                if (day >= winStart && day <= today)
                    recentBySub[s.SubjectId] = recentBySub.GetValueOrDefault(s.SubjectId) + s.ActualMinutes;
            }
        }

        var items = new List<SubjectVelocityItem>();
        int onTrack = 0;
        int stalled = 0;

        foreach (var sub in doc.Subjects)
        {
            int targetMins = (int)Math.Round(Math.Max(0.0, sub.TargetHours) * 60.0);
            int completed = totalBySub.GetValueOrDefault(sub.Id);
            int remaining = Math.Max(0, targetMins - completed);
            double velocity = Math.Round((double)recentBySub.GetValueOrDefault(sub.Id) / win, 1);

            int? eta;
            string status;
            if (remaining == 0)
            {
                eta = 0;
                status = "COMPLETED";
                onTrack++;
            }
            else if (velocity <= 0.0)
            {
                eta = null;
                status = "STALLED";
                stalled++;
            }
            else
            {
                eta = (int)Math.Ceiling(remaining / velocity);
                status = eta <= 30 ? "ON_TRACK" : "BEHIND";
                if (status == "ON_TRACK") onTrack++;
            }

            items.Add(new SubjectVelocityItem
            {
                Subject = string.IsNullOrWhiteSpace(sub.Name) ? "Untitled" : sub.Name.Trim(),
                RemainingMinutes = remaining,
                DailyVelocityMinutes = velocity,
                EtaDays = eta,
                Status = status,
            });
        }

        return new GoalVelocitySummary
        {
            WindowDays = win,
            TotalSubjects = items.Count,
            OnTrackCount = onTrack,
            StalledCount = stalled,
            Subjects = items,
        };
    }
}
