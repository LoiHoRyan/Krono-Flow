using System.Globalization;
using System.Text;

namespace KronoFlow.Cli;

public sealed record AuditReport(
    int TotalRecords,
    int TimetableConflicts,
    List<string> Warnings,
    List<string> Errors
)
{
    public bool IsHealthy => Errors.Count == 0;
}

public static class BackupAuditService
{
    public static AuditReport Validate(BackupDocument doc)
    {
        var warnings = new List<string>();
        var errors = new List<string>();

        int totalRecords =
            doc.Subjects.Count +
            doc.Todos.Count +
            doc.Sessions.Count +
            doc.Notes.Count +
            doc.Flashcards.Count +
            doc.Exams.Count +
            doc.Slots.Count +
            doc.Grades.Count +
            doc.Expenses.Count;

        var subjectIds = doc.Subjects
            .Where(s => !string.IsNullOrWhiteSpace(s.Id))
            .Select(s => s.Id)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var sub in doc.Subjects)
        {
            if (string.IsNullOrWhiteSpace(sub.Name))
                errors.Add("Subject entry is missing a name.");
            if (sub.TargetHours <= 0)
                warnings.Add($"Subject '{sub.Name}' has non-positive targetHours ({sub.TargetHours}).");
        }

        foreach (var ses in doc.Sessions)
        {
            if (ses.ActualMinutes < 0)
                errors.Add($"Session '{ses.Id}' has negative actualMinutes.");
            if (!string.IsNullOrWhiteSpace(ses.SubjectId) && !subjectIds.Contains(ses.SubjectId))
                warnings.Add($"Session '{ses.Id}' references missing subjectId '{ses.SubjectId}'.");
        }

        foreach (var card in doc.Flashcards)
        {
            if (string.IsNullOrWhiteSpace(card.Front) || string.IsNullOrWhiteSpace(card.Back))
                errors.Add($"Flashcard '{card.Id}' has empty front or back text.");
            if (card.Mastery < 0 || card.Mastery > 5)
                errors.Add($"Flashcard '{card.Id}' mastery {card.Mastery} is outside [0, 5].");
        }

        foreach (var grade in doc.Grades)
        {
            if (grade.Credits <= 0)
                errors.Add($"Grade '{grade.CourseName}' has invalid credits ({grade.Credits}).");
            if (grade.Score10 < 0.0 || grade.Score10 > 10.0)
                errors.Add($"Grade '{grade.CourseName}' score10 ({grade.Score10}) is outside [0, 10].");
        }

        foreach (var exam in doc.Exams)
        {
            if (!DateTimeOffset.TryParse(exam.ExamDate, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out _))
                errors.Add($"Exam '{exam.Title}' has invalid examDate '{exam.ExamDate}'.");
        }

        int conflicts = CountTimetableConflicts(doc.Slots, warnings);

        return new AuditReport(totalRecords, conflicts, warnings, errors);
    }

    public static int CountTimetableConflicts(IEnumerable<ScheduleSlotDto> slots, List<string>? warnings = null)
    {
        int count = 0;
        var grouped = slots
            .Where(s => s.DayOfWeek >= 1 && s.DayOfWeek <= 7)
            .GroupBy(s => s.DayOfWeek);

        foreach (var dayGroup in grouped)
        {
            var ordered = dayGroup
                .Select(s => (Slot: s, Start: ParseMinutes(s.StartTime), End: ParseMinutes(s.EndTime)))
                .OrderBy(x => x.Start)
                .ThenBy(x => x.End)
                .ToList();

            for (int i = 0; i < ordered.Count; i++)
            {
                if (ordered[i].End <= ordered[i].Start)
                {
                    warnings?.Add($"Slot '{ordered[i].Slot.Title}' on day {dayGroup.Key} has endTime <= startTime.");
                }
                for (int j = i + 1; j < ordered.Count; j++)
                {
                    if (ordered[j].Start < ordered[i].End)
                    {
                        count++;
                        warnings?.Add(
                            $"Day {dayGroup.Key}: '{ordered[i].Slot.Title}' ({ordered[i].Slot.StartTime}-{ordered[i].Slot.EndTime}) overlaps '{ordered[j].Slot.Title}' ({ordered[j].Slot.StartTime}-{ordered[j].Slot.EndTime})."
                        );
                    }
                    else
                    {
                        break;
                    }
                }
            }
        }
        return count;
    }

    public static string ExportIcsCalendar(IEnumerable<ScheduleSlotDto> slots, DateOnly? anchorDate = null)
    {
        var dayTokens = new Dictionary<int, string>
        {
            [1] = "MO",
            [2] = "TU",
            [3] = "WE",
            [4] = "TH",
            [5] = "FR",
            [6] = "SA",
            [7] = "SU",
        };

        var anchor = anchorDate ?? DateOnly.FromDateTime(DateTime.Now);
        string ymd = anchor.ToString("yyyyMMdd", CultureInfo.InvariantCulture);

        var sb = new StringBuilder();
        sb.AppendLine("BEGIN:VCALENDAR");
        sb.AppendLine("VERSION:2.0");
        sb.AppendLine("PRODID:-//KronoFlow//CLI//EN");

        foreach (var sl in slots)
        {
            if (!dayTokens.TryGetValue(sl.DayOfWeek, out var byDay))
                continue;

            string st = sl.StartTime.Replace(":", "") + "00";
            string et = sl.EndTime.Replace(":", "") + "00";
            string uid = string.IsNullOrWhiteSpace(sl.Id) ? Guid.NewGuid().ToString("N") : sl.Id;

            sb.AppendLine("BEGIN:VEVENT");
            sb.AppendLine($"UID:{uid}@kronoflow");
            sb.AppendLine($"DTSTART:{ymd}T{st}");
            sb.AppendLine($"DTEND:{ymd}T{et}");
            sb.AppendLine($"RRULE:FREQ=WEEKLY;BYDAY={byDay}");
            sb.AppendLine($"SUMMARY:{EscapeIcsText(sl.Title)}");
            if (!string.IsNullOrWhiteSpace(sl.Location))
                sb.AppendLine($"LOCATION:{EscapeIcsText(sl.Location)}");
            sb.AppendLine("END:VEVENT");
        }

        sb.AppendLine("END:VCALENDAR");
        return sb.ToString();
    }

    private static string EscapeIcsText(string input) =>
        input.Replace("\\", "\\\\").Replace(";", "\\;").Replace(",", "\\,");

    private static int ParseMinutes(string hhmm)
    {
        var parts = hhmm.Split(':');
        if (parts.Length != 2) return 0;
        if (!int.TryParse(parts[0], out int h) || !int.TryParse(parts[1], out int m)) return 0;
        return Math.Clamp(h, 0, 23) * 60 + Math.Clamp(m, 0, 59);
    }
}
