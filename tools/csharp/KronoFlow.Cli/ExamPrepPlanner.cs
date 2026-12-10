using System.Globalization;

namespace KronoFlow.Cli;

public sealed record ExamStudyAllocation(
    string ExamTitle,
    DateOnly ExamDate,
    int DaysRemaining,
    int AllocatedMinutes,
    double SharePercent
);

public static class ExamPrepPlanner
{
    public static List<ExamStudyAllocation> Plan(
        BackupDocument doc,
        int totalAvailableMinutes = 600,
        DateOnly? referenceDate = null
    )
    {
        if (doc.Exams.Count == 0 || totalAvailableMinutes <= 0)
            return [];

        var today = referenceDate ?? DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var candidates = new List<(string Title, DateOnly Date, int DaysLeft, double Weight)>();

        foreach (var ex in doc.Exams)
        {
            if (!DateTimeOffset.TryParse(ex.ExamDate, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto))
                continue;

            var examDay = DateOnly.FromDateTime(dto.ToOffset(TimeSpan.FromHours(7)).DateTime);
            int daysLeft = examDay.DayNumber - today.DayNumber;
            if (daysLeft < 0) continue; // Skip past exams

            // Higher weight for closer exams, and boost if matching grade score10 < 7.0
            double urgencyWeight = 1.0 + 10.0 / Math.Max(1, daysLeft + 1);
            var matchedGrade = doc.Grades.FirstOrDefault(g =>
                ex.Title.Contains(g.CourseName, StringComparison.OrdinalIgnoreCase) ||
                g.CourseName.Contains(ex.Title, StringComparison.OrdinalIgnoreCase)
            );
            double weaknessBoost = matchedGrade is not null && matchedGrade.Score10 < 7.0 ? 1.4 : 1.0;

            candidates.Add((ex.Title, examDay, daysLeft, urgencyWeight * weaknessBoost));
        }

        if (candidates.Count == 0) return [];

        double weightSum = candidates.Sum(c => c.Weight);
        var results = new List<ExamStudyAllocation>(candidates.Count);
        int assigned = 0;

        foreach (var c in candidates)
        {
            double ratio = weightSum > 0 ? c.Weight / weightSum : 1.0 / candidates.Count;
            int mins = (int)Math.Round(ratio * totalAvailableMinutes);
            assigned += mins;
            results.Add(new ExamStudyAllocation(c.Title, c.Date, c.DaysLeft, mins, Math.Round(ratio * 100.0, 1)));
        }

        // Order descending by allocated minutes and reconcile rounding remainder cleanly
        results = results.OrderByDescending(r => r.AllocatedMinutes).ToList();
        if (results.Count > 0 && assigned != totalAvailableMinutes)
        {
            var top = results[0];
            results[0] = top with { AllocatedMinutes = Math.Max(0, top.AllocatedMinutes + (totalAvailableMinutes - assigned)) };
        }

        return results;
    }
}
