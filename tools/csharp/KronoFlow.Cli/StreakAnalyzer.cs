using System.Globalization;
using System.Text.Json;

namespace KronoFlow.Cli;

public sealed record StreakReport(
    int CurrentStreakDays,
    int LongestStreakDays,
    int TotalFocusMinutes,
    int CompletedSessions,
    string PeakBucket
);

public static class StreakAnalyzer
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    public static StreakReport Analyze(BackupDocument doc, DateOnly? referenceDate = null)
    {
        var activeDates = new HashSet<DateOnly>();
        var bucketMinutes = new Dictionary<string, int>
        {
            ["Morning (05-11)"] = 0,
            ["Afternoon (12-17)"] = 0,
            ["Evening (18-22)"] = 0,
            ["Night (23-04)"] = 0,
        };

        int totalMinutes = 0;
        int completedCount = 0;

        foreach (var ses in doc.Sessions)
        {
            if (!string.Equals(ses.Status, "completed", StringComparison.OrdinalIgnoreCase))
                continue;
            completedCount++;
            int mins = Math.Max(0, ses.ActualMinutes);
            totalMinutes += mins;

            if (DateTimeOffset.TryParse(ses.StartedAt, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto))
            {
                var vnTime = dto.ToOffset(VietnamOffset);
                activeDates.Add(DateOnly.FromDateTime(vnTime.DateTime));

                int h = vnTime.Hour;
                string key = h is >= 5 and <= 11
                    ? "Morning (05-11)"
                    : h is >= 12 and <= 17
                        ? "Afternoon (12-17)"
                        : h is >= 18 and <= 22
                            ? "Evening (18-22)"
                            : "Night (23-04)";
                bucketMinutes[key] += mins;
            }
        }

        var frozenDates = ParseFrozenDates(doc.User?.FrozenDates);
        var covered = new HashSet<DateOnly>(activeDates);
        covered.UnionWith(frozenDates);

        var refDay = referenceDate ?? DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(VietnamOffset).DateTime);
        int current = 0;
        var cursor = refDay;
        for (int offset = 0; offset < 3650; offset++)
        {
            if (covered.Contains(cursor))
                current++;
            else if (offset > 0)
                break;
            cursor = cursor.AddDays(-1);
        }

        int longest = 0;
        int run = 0;
        DateOnly? prev = null;
        foreach (var day in covered.OrderBy(d => d))
        {
            run = prev.HasValue && day.DayNumber - prev.Value.DayNumber == 1 ? run + 1 : 1;
            if (run > longest) longest = run;
            prev = day;
        }

        string peak = totalMinutes > 0
            ? bucketMinutes.OrderByDescending(kv => kv.Value).First().Key
            : "None";

        return new StreakReport(current, longest, totalMinutes, completedCount, peak);
    }

    private static HashSet<DateOnly> ParseFrozenDates(string? rawJson)
    {
        var set = new HashSet<DateOnly>();
        if (string.IsNullOrWhiteSpace(rawJson)) return set;
        try
        {
            var items = JsonSerializer.Deserialize<List<string>>(rawJson);
            if (items is null) return set;
            foreach (var item in items)
            {
                if (DateOnly.TryParseExact(item.Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
                    set.Add(d);
            }
        }
        catch
        {
            // ignore malformed frozenDates JSON
        }
        return set;
    }
}
