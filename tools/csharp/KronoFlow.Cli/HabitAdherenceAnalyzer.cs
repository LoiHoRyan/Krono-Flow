using System.Globalization;

namespace KronoFlow.Cli;

public sealed record HabitAdherenceItem(
    string Title,
    int TotalCheckins,
    int CurrentStreak,
    int LongestStreak,
    double Adherence7dPercent,
    double Adherence30dPercent
);

public sealed record HabitAdherenceReport(
    DateOnly ReferenceDate,
    int TotalHabits,
    double OverallScore,
    string? WeakestHabit,
    IReadOnlyList<HabitAdherenceItem> Habits
);

public static class HabitAdherenceAnalyzer
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public static HabitAdherenceReport Analyze(BackupDocument doc, DateOnly? referenceDate = null)
    {
        var refDate = referenceDate ?? DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(VietnamOffset).DateTime);
        if (doc.Habits is null || doc.Habits.Count == 0)
        {
            return new HabitAdherenceReport(refDate, 0, 0.0, null, []);
        }

        var window7Start = refDate.AddDays(-6);
        var window30Start = refDate.AddDays(-29);
        var items = new List<HabitAdherenceItem>(doc.Habits.Count);

        for (int i = 0; i < doc.Habits.Count; i++)
        {
            var habit = doc.Habits[i];
            string title = string.IsNullOrWhiteSpace(habit.Title)
                ? FormattableString.Invariant($"Habit {i + 1}")
                : habit.Title.Trim();

            var uniqueDays = new HashSet<DateOnly>();
            if (habit.Dates is not null)
            {
                foreach (var raw in habit.Dates)
                {
                    if (string.IsNullOrWhiteSpace(raw)) continue;
                    if (DateOnly.TryParseExact(
                            raw.Trim(),
                            "yyyy-MM-dd",
                            CultureInfo.InvariantCulture,
                            DateTimeStyles.None,
                            out var parsed))
                    {
                        uniqueDays.Add(parsed);
                    }
                }
            }

            int longest = 0;
            int run = 0;
            DateOnly? prev = null;
            foreach (var day in uniqueDays.OrderBy(d => d))
            {
                run = prev.HasValue && day.DayNumber - prev.Value.DayNumber == 1 ? run + 1 : 1;
                if (run > longest) longest = run;
                prev = day;
            }

            // Allow today to be unlogged yet if yesterday was completed (grace day).
            var cursor = uniqueDays.Contains(refDate) ? refDate : refDate.AddDays(-1);
            int current = 0;
            while (uniqueDays.Contains(cursor))
            {
                current++;
                cursor = cursor.AddDays(-1);
            }

            int hits7 = 0;
            int hits30 = 0;
            foreach (var day in uniqueDays)
            {
                if (day >= window7Start && day <= refDate) hits7++;
                if (day >= window30Start && day <= refDate) hits30++;
            }

            double pct7 = Math.Round((hits7 / 7.0) * 100.0, 1, MidpointRounding.AwayFromZero);
            double pct30 = Math.Round((hits30 / 30.0) * 100.0, 1, MidpointRounding.AwayFromZero);

            items.Add(new HabitAdherenceItem(title, uniqueDays.Count, current, longest, pct7, pct30));
        }

        double overall = Math.Round(
            items.Average(x => 0.6 * x.Adherence7dPercent + 0.4 * x.Adherence30dPercent),
            1,
            MidpointRounding.AwayFromZero
        );

        string weakest = items
            .OrderBy(x => x.Adherence7dPercent)
            .ThenBy(x => x.Adherence30dPercent)
            .ThenBy(x => x.CurrentStreak)
            .ThenBy(x => x.Title, StringComparer.OrdinalIgnoreCase)
            .First()
            .Title;

        return new HabitAdherenceReport(refDate, items.Count, overall, weakest, items);
    }

    public static string FormatSummary(HabitAdherenceReport report)
    {
        return FormattableString.Invariant(
            $"Habit Audit ({report.ReferenceDate:yyyy-MM-dd}) | Habits: {report.TotalHabits} | Overall Score: {report.OverallScore:F1}% | Weakest: {report.WeakestHabit ?? "None"}"
        );
    }
}
