namespace KronoFlow.Cli;

public sealed class RetentionForecastSummary
{
    public int TotalCards { get; init; }
    public int AtRiskCount { get; init; }
    public int DueNext7Days { get; init; }
    public double AvgRetentionPercent { get; init; } = 100.0;
    public string RiskTier { get; init; } = "LOW";
}

public static class RetentionForecastAnalyzer
{
    private static DateOnly? ParseVnDate(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var s = raw.Trim();
        if (DateTimeOffset.TryParse(s, out var dto))
            return DateOnly.FromDateTime(dto.ToOffset(TimeSpan.FromHours(7)).Date);
        if (s.Length >= 10 && DateOnly.TryParseExact(s[..10], "yyyy-MM-dd", out var d))
            return d;
        return null;
    }

    public static RetentionForecastSummary Analyze(BackupDocument doc, DateOnly? refDate = null)
    {
        if (doc.Flashcards.Count == 0)
            return new RetentionForecastSummary();

        var today = refDate ?? DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).Date);
        int atRisk = 0;
        int due7d = 0;
        double sumPct = 0.0;

        foreach (var card in doc.Flashcards)
        {
            int m = Math.Clamp(card.Mastery, 0, 5);
            double stability = 1 << m;
            var reviewed = ParseVnDate(card.LastReviewedAt)
                ?? ParseVnDate(card.UpdatedAt)
                ?? ParseVnDate(card.CreatedAt);

            double days = 0.0;
            if (reviewed is not null)
            {
                days = Math.Max(0, today.DayNumber - reviewed.Value.DayNumber);
            }
            else
            {
                var nextDue = ParseVnDate(card.NextReviewAt);
                if (nextDue is not null && nextDue.Value <= today)
                    days = (today.DayNumber - nextDue.Value.DayNumber) + stability * 0.35;
            }

            double recall = Math.Clamp(Math.Exp(-days / stability), 0.0, 1.0);
            double pct = Math.Round(recall * 100.0, 1);
            sumPct += pct;
            if (recall < 0.70) atRisk++;
            if ((stability * 0.35 - days) <= 7.0) due7d++;
        }

        int total = doc.Flashcards.Count;
        double avg = Math.Round(sumPct / total, 1);
        double ratio = (double)atRisk / total;
        string tier = (ratio >= 0.40 || avg < 65.0) ? "HIGH"
            : (ratio >= 0.15 || avg < 82.0) ? "MODERATE"
            : "LOW";

        return new RetentionForecastSummary
        {
            TotalCards = total,
            AtRiskCount = atRisk,
            DueNext7Days = due7d,
            AvgRetentionPercent = avg,
            RiskTier = tier,
        };
    }
}
