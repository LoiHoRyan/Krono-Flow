using System.Diagnostics;
using System.Globalization;
using System.Text.Json;

namespace KronoFlow.Cli;

internal static class Program
{
    public static int Main(string[] args)
    {
        if (args.Contains("--self-test"))
        {
            return RunSelfTest();
        }

        if (args.Length < 2)
        {
            PrintUsage();
            return 2;
        }

        string command = args[0].ToLowerInvariant();
        string inputPath = args[1];

        if (!File.Exists(inputPath))
        {
            Console.Error.WriteLine($"Error: file not found '{inputPath}'.");
            return 1;
        }

        BackupDocument? doc;
        try
        {
            string raw = File.ReadAllText(inputPath);
            doc = JsonSerializer.Deserialize<BackupDocument>(raw);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Error parsing backup JSON: {ex.Message}");
            return 1;
        }

        if (doc is null)
        {
            Console.Error.WriteLine("Error: empty JSON document.");
            return 1;
        }

        return command switch
        {
            "audit" => HandleAudit(doc),
            "gpa" => HandleGpa(doc, args.Skip(2).ToArray()),
            "ics" => HandleIcs(doc, args.Skip(2).ToArray()),
            "streak" => HandleStreak(doc),
            "report" => HandleReport(doc, args.Skip(2).ToArray()),
            "plan" => HandlePlan(doc, args.Skip(2).ToArray()),
            "budget" => HandleBudget(doc, args.Skip(2).ToArray()),
            "focus" => HandleFocus(doc),
            "mistakes" => HandleMistakes(doc),
            "anki" => HandleAnki(doc, args.Skip(2).ToArray()),
            "consistency" => HandleConsistency(doc),
            "project" => HandleProject(doc, args.Skip(2).ToArray()),
            "diff" => HandleDiff(doc, args.Skip(2).ToArray()),
            "heat" => HandleHeat(doc),
            "habits" => HandleHabits(doc, args.Skip(2).ToArray()),
            "burnout" => HandleBurnout(doc),
            "retention" => HandleRetention(doc),
            "velocity" => HandleVelocity(doc),
            _ => UnknownCommand(command),
        };
    }

    private static int HandleAudit(BackupDocument doc)
    {
        var report = BackupAuditService.Validate(doc);
        Console.WriteLine($"User: {doc.User?.Name ?? "Unknown"} | Records: {report.TotalRecords}");
        Console.WriteLine($"Timetable conflicts: {report.TimetableConflicts}");
        Console.WriteLine($"Errors: {report.Errors.Count} | Warnings: {report.Warnings.Count}");

        foreach (var err in report.Errors)
            Console.WriteLine($"  [ERR]  {err}");
        foreach (var warn in report.Warnings)
            Console.WriteLine($"  [WARN] {warn}");

        return report.IsHealthy ? 0 : 1;
    }

    private static int HandleGpa(BackupDocument doc, string[] extraArgs)
    {
        var summary = GpaSimulator.Compute(doc.Grades);
        Console.WriteLine($"Total Credits: {summary.TotalCredits}");
        Console.WriteLine($"Cumulative GPA: {summary.Gpa10:F2}/10 · {summary.Gpa4:F2}/4.0 ({summary.Standing})");

        foreach (var sem in doc.Grades.GroupBy(g => g.Semester).OrderBy(g => g.Key))
        {
            var s = GpaSimulator.Compute(sem);
            Console.WriteLine($"  - {sem.Key}: {s.TotalCredits} credits | {s.Gpa10:F2}/10 | {s.Gpa4:F2}/4.0");
        }

        if (extraArgs.Length >= 2 &&
            double.TryParse(extraArgs[0], out double targetGpa4) &&
            int.TryParse(extraArgs[1], out int remainingCredits))
        {
            double? required = GpaSimulator.RequiredGpa4ForTarget(
                summary.Gpa4,
                summary.TotalCredits,
                remainingCredits,
                targetGpa4
            );
            if (required.HasValue)
            {
                string feasible = required.Value <= 4.0 ? "Achievable" : "Exceeds 4.0";
                Console.WriteLine($"Required GPA over next {remainingCredits} credits for {targetGpa4:F2}: {required.Value:F2} ({feasible})");
            }
        }
        return 0;
    }

    private static int HandleIcs(BackupDocument doc, string[] extraArgs)
    {
        string ics = BackupAuditService.ExportIcsCalendar(doc.Slots);
        if (extraArgs.Length >= 1)
        {
            File.WriteAllText(extraArgs[0], ics);
            Console.WriteLine($"Exported {doc.Slots.Count} timetable slots to {extraArgs[0]}");
        }
        else
        {
            Console.Write(ics);
        }
        return 0;
    }

    private static int HandleStreak(BackupDocument doc)
    {
        var report = StreakAnalyzer.Analyze(doc);
        Console.WriteLine($"User: {doc.User?.Name ?? "Learner"}");
        Console.WriteLine($"Focus Total: {report.TotalFocusMinutes} min ({report.CompletedSessions} completed sessions)");
        Console.WriteLine($"Streak: {report.CurrentStreakDays} day(s) current · {report.LongestStreakDays} day(s) longest");
        Console.WriteLine($"Peak Focus Window (UTC+7): {report.PeakBucket}");
        return 0;
    }

    private static int HandleReport(BackupDocument doc, string[] extraArgs)
    {
        string md = MarkdownReportExporter.Generate(doc);
        if (extraArgs.Length >= 1)
        {
            File.WriteAllText(extraArgs[0], md);
            Console.WriteLine($"Exported Markdown study report to {extraArgs[0]}");
        }
        else
        {
            Console.Write(md);
        }
        return 0;
    }

    private static int HandlePlan(BackupDocument doc, string[] extraArgs)
    {
        int totalHours = extraArgs.Length >= 1 && int.TryParse(extraArgs[0], out int h) && h > 0 ? h : 10;
        var items = ExamPrepPlanner.Plan(doc, totalHours * 60);
        if (items.Count == 0)
        {
            Console.WriteLine("No upcoming exams found in backup.");
            return 0;
        }

        Console.WriteLine($"Exam Study Plan ({totalHours}h = {totalHours * 60} min):");
        foreach (var item in items)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  - {item.ExamTitle} ({item.ExamDate:yyyy-MM-dd}, T-{item.DaysRemaining}d): {item.AllocatedMinutes} min ({item.SharePercent:F1}%)"
            ));
        }
        return 0;
    }

    private static int HandleBudget(BackupDocument doc, string[] extraArgs)
    {
        double? capOverride = null;
        if (extraArgs.Length >= 1 &&
            double.TryParse(extraArgs[0], NumberStyles.Float, CultureInfo.InvariantCulture, out double parsed) &&
            parsed > 0)
        {
            capOverride = parsed;
        }

        var report = ExpenseBudgetAnalyzer.Analyze(doc, capOverride);
        Console.WriteLine(ExpenseBudgetAnalyzer.FormatSummary(report));
        if (report.TotalIncomeVnd > 0)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  Net Balance: {report.NetBalanceVnd:N0} VND | Savings Rate: {report.SavingsRatePercent:F1}%"
            ));
        }
        foreach (var cat in report.Categories)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  - {cat.Category}: {cat.TotalVnd:N0} VND ({cat.SharePercent:F1}%)"
            ));
        }
        return report.OverBudget ? 1 : 0;
    }

    private static int HandleFocus(BackupDocument doc)
    {
        var items = FocusTargetAuditor.AuditSubjects(doc);
        if (items.Count == 0)
        {
            Console.WriteLine("No subjects found in backup.");
            return 0;
        }
        Console.WriteLine($"Subject Focus Targets ({items.Count}):");
        foreach (var item in items)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  - {item.SubjectName}: {item.CompletedHours:F2}h / {item.TargetHours}h ({item.CompletionPercent:F1}%, {item.RemainingHours:F2}h remaining)"
            ));
        }
        return 0;
    }

    private static int HandleMistakes(BackupDocument doc)
    {
        var rep = MistakeNotebookAnalyzer.Analyze(doc);
        Console.WriteLine(FormattableString.Invariant(
            $"Mistakes: {rep.TotalMistakes} total | {rep.ResolvedCount} resolved ({rep.ResolutionRatePercent:F1}%) | {rep.UnresolvedCount} pending"
        ));
        foreach (var h in rep.Hotspots)
        {
            Console.WriteLine($"  - {h.SubjectName}: {h.UnresolvedCount} unresolved");
        }
        return 0;
    }

    private static int HandleAnki(BackupDocument doc, string[] extraArgs)
    {
        bool weakOnly = extraArgs.Contains("--due-only", StringComparer.OrdinalIgnoreCase);
        string? outPath = extraArgs.FirstOrDefault(a => !a.StartsWith("--", StringComparison.Ordinal));
        string tsv = FlashcardAnkiExporter.ExportTsv(doc, weakOnly);
        if (!string.IsNullOrWhiteSpace(outPath))
        {
            File.WriteAllText(outPath, tsv);
            Console.WriteLine($"Exported Anki TSV deck to {outPath}");
        }
        else
        {
            Console.Write(tsv);
        }
        return 0;
    }

    private static int HandleConsistency(BackupDocument doc)
    {
        var rep = WeeklyConsistencyAnalyzer.Analyze(doc);
        Console.WriteLine(FormattableString.Invariant(
            $"Consistency Score: {rep.ConsistencyScore}/100 | Active Days: {rep.ActiveDays} | Total: {rep.TotalMinutes} min"
        ));
        Console.WriteLine(FormattableString.Invariant(
            $"  Weekday: {rep.WeekdayMinutes} min | Weekend: {rep.WeekendMinutes} min | Busiest: {rep.BusiestDayOfWeek}"
        ));
        return 0;
    }

    private static int HandleProject(BackupDocument doc, string[] extraArgs)
    {
        int? overrideMins = extraArgs.Length >= 1 && int.TryParse(extraArgs[0], out int m) && m > 0 ? m : null;
        var items = SubjectGoalProjector.Project(doc, overrideMins);
        if (items.Count == 0)
        {
            Console.WriteLine("No subjects found in backup.");
            return 0;
        }
        Console.WriteLine($"Subject Goal Projections ({items.Count}):");
        foreach (var item in items)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  - {item.SubjectName}: {item.RemainingMinutes}m left ({item.RemainingPomodoros} Pomodoros, ~{item.EstimatedDays} day(s))"
            ));
        }
        return 0;
    }

    private static int HandleDiff(BackupDocument before, string[] extraArgs)
    {
        if (extraArgs.Length < 1 || !File.Exists(extraArgs[0]))
        {
            Console.Error.WriteLine("Usage: KronoFlow.Cli diff <before.json> <after.json>");
            return 2;
        }
        var after = JsonSerializer.Deserialize<BackupDocument>(File.ReadAllText(extraArgs[0]));
        if (after is null)
        {
            Console.Error.WriteLine("Error: empty comparison JSON document.");
            return 1;
        }
        var d = BackupDiffService.Compare(before, after);
        Console.WriteLine("Backup Progress Diff:");
        Console.WriteLine($"  Subjects:           {BackupDiffService.FormatSigned(d.DeltaSubjects)}");
        Console.WriteLine($"  Completed Sessions: {BackupDiffService.FormatSigned(d.DeltaCompletedSessions)}");
        Console.WriteLine($"  Focus Minutes:      {BackupDiffService.FormatSigned(d.DeltaFocusMinutes)}");
        Console.WriteLine($"  Completed Todos:    {BackupDiffService.FormatSigned(d.DeltaCompletedTodos)}");
        Console.WriteLine($"  Flashcards:         {BackupDiffService.FormatSigned(d.DeltaFlashcards)}");
        Console.WriteLine($"  Notes:              {BackupDiffService.FormatSigned(d.DeltaNotes)}");
        Console.WriteLine($"  Grades:             {BackupDiffService.FormatSigned(d.DeltaGrades)}");
        return 0;
    }

    private static int HandleHeat(BackupDocument doc)
    {
        var rep = FocusHeatMatrixAnalyzer.Analyze(doc);
        Console.WriteLine($"Focus Heatmatrix: {rep.TotalMinutes} min total | Peak: {rep.PeakDay} {rep.PeakBucket} ({rep.PeakMinutes}m)");
        return 0;
    }

    private static int HandleHabits(BackupDocument doc, string[] extraArgs)
    {
        DateOnly? refDate = null;
        if (extraArgs.Length >= 1 && !string.IsNullOrWhiteSpace(extraArgs[0]))
        {
            if (!DateOnly.TryParseExact(
                    extraArgs[0].Trim(),
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var parsed))
            {
                Console.Error.WriteLine($"Error: invalid date '{extraArgs[0]}' (expected yyyy-MM-dd).");
                return 2;
            }
            refDate = parsed;
        }

        var rep = HabitAdherenceAnalyzer.Analyze(doc, refDate);
        Console.WriteLine(HabitAdherenceAnalyzer.FormatSummary(rep));
        foreach (var h in rep.Habits)
        {
            Console.WriteLine(FormattableString.Invariant(
                $"  - {h.Title}: streak={h.CurrentStreak}d (best {h.LongestStreak}d) | 7d={h.Adherence7dPercent:F1}% | 30d={h.Adherence30dPercent:F1}% ({h.TotalCheckins} logs)"
            ));
        }
        return 0;
    }

    private static int HandleBurnout(BackupDocument doc)
    {
        var summary = BurnoutRiskAnalyzer.Analyze(doc);
        Console.WriteLine($"Burnout Risk: {summary.RiskLevel} ({summary.BurnoutScore}/100)");
        Console.WriteLine($"  Sessions : {summary.TotalSessions} (aborted: {summary.AbortedSessions})");
        Console.WriteLine($"  LateNight: {summary.LateNightMinutes}m | OverloadDays: {summary.OverloadDays}");
        return 0;
    }

    private static int HandleRetention(BackupDocument doc)
    {
        var rep = RetentionForecastAnalyzer.Analyze(doc);
        Console.WriteLine(FormattableString.Invariant(
            $"Retention Forecast: {rep.AvgRetentionPercent:F1}% avg | Risk={rep.RiskTier} | AtRisk={rep.AtRiskCount}/{rep.TotalCards} | Due7d={rep.DueNext7Days}"
        ));
        return 0;
    }

    private static int HandleVelocity(BackupDocument doc)
    {
        var rep = GoalVelocityAnalyzer.Analyze(doc);
        Console.WriteLine($"Goal Velocity ({rep.WindowDays}d): {rep.OnTrackCount}/{rep.TotalSubjects} on-track | Stalled={rep.StalledCount}");
        foreach (var item in rep.Subjects)
        {
            var etaText = item.EtaDays == 0 ? "done" : (item.EtaDays is null ? "stalled" : $"{item.EtaDays}d");
            Console.WriteLine(FormattableString.Invariant(
                $"  - [{item.Status}] {item.Subject}: rem={item.RemainingMinutes}m | pace={item.DailyVelocityMinutes:F1}m/d | ETA={etaText}"
            ));
        }
        return 0;
    }

    private static int UnknownCommand(string cmd)
    {
        Console.Error.WriteLine($"Unknown command '{cmd}'.");
        PrintUsage();
        return 2;
    }

    private static void PrintUsage()
    {
        Console.WriteLine("KronoFlow.Cli — Backup Auditor, GPA Simulator & ICS Exporter");
        Console.WriteLine("Usage:");
        Console.WriteLine("  KronoFlow.Cli audit <backup.json>");
        Console.WriteLine("  KronoFlow.Cli gpa <backup.json> [targetGpa4 remainingCredits]");
        Console.WriteLine("  KronoFlow.Cli ics <backup.json> [output.ics]");
        Console.WriteLine("  KronoFlow.Cli streak <backup.json>");
        Console.WriteLine("  KronoFlow.Cli report <backup.json> [report.md]");
        Console.WriteLine("  KronoFlow.Cli plan <backup.json> [totalHours]");
        Console.WriteLine("  KronoFlow.Cli budget <backup.json> [monthlyCapVnd]");
        Console.WriteLine("  KronoFlow.Cli focus <backup.json>");
        Console.WriteLine("  KronoFlow.Cli mistakes <backup.json>");
        Console.WriteLine("  KronoFlow.Cli anki <backup.json> [deck.tsv] [--due-only]");
        Console.WriteLine("  KronoFlow.Cli consistency <backup.json>");
        Console.WriteLine("  KronoFlow.Cli project <backup.json> [dailyMinutes]");
        Console.WriteLine("  KronoFlow.Cli diff <before.json> <after.json>");
        Console.WriteLine("  KronoFlow.Cli heat <backup.json>");
        Console.WriteLine("  KronoFlow.Cli habits <backup.json> [yyyy-MM-dd]");
        Console.WriteLine("  KronoFlow.Cli burnout <backup.json>");
        Console.WriteLine("  KronoFlow.Cli retention <backup.json>");
        Console.WriteLine("  KronoFlow.Cli velocity <backup.json>");
        Console.WriteLine("  KronoFlow.Cli --self-test");
    }

    private static int RunSelfTest()
    {
        var sample = new BackupDocument
        {
            User = new UserProfileDto { Name = "Tester", DailyGoalMinutes = 120 },
            Subjects = [new SubjectDto { Id = "sub-1", Name = "Algorithms", TargetHours = 30 }],
            Grades =
            [
                new GradeDto { CourseName = "DSA", Credits = 4, Score10 = 9.0, Semester = "HK1" },
                new GradeDto { CourseName = "OS", Credits = 3, Score10 = 8.0, Semester = "HK1" },
            ],
            Slots =
            [
                new ScheduleSlotDto { Id = "sl-1", DayOfWeek = 1, StartTime = "08:00", EndTime = "10:00", Title = "DSA", Location = "A101" },
                new ScheduleSlotDto { Id = "sl-2", DayOfWeek = 1, StartTime = "09:30", EndTime = "11:00", Title = "OS", Location = "B202" },
            ],
            Flashcards = [new FlashcardDto { Id = "fc-1", Front = "LIFO?", Back = "Stack", Mastery = 4 }],
            Habits =
            [
                new HabitDto { Id = "hb-1", Title = "Read 20 pages", Dates = ["2026-12-08", "2026-12-09", "2026-12-10"] },
                new HabitDto { Id = "hb-2", Title = "Algorithm drill", Dates = ["2026-12-09"] },
            ],
        };

        var audit = BackupAuditService.Validate(sample);
        Trace.Assert(audit.IsHealthy);
        Trace.Assert(audit.TimetableConflicts == 1);

        var gpa = GpaSimulator.Compute(sample.Grades);
        Trace.Assert(gpa.TotalCredits == 7);
        Trace.Assert(Math.Abs(gpa.Gpa4 - 3.79) < 0.02);

        string ics = BackupAuditService.ExportIcsCalendar(sample.Slots, new DateOnly(2026, 12, 7));
        Trace.Assert(ics.Contains("BEGIN:VCALENDAR") && ics.Contains("SUMMARY:DSA"));

        var habitReport = HabitAdherenceAnalyzer.Analyze(sample, new DateOnly(2026, 12, 10));
        Trace.Assert(habitReport.TotalHabits == 2 && habitReport.WeakestHabit == "Algorithm drill");
        Trace.Assert(habitReport.Habits[0].CurrentStreak == 3 && habitReport.Habits[1].CurrentStreak == 1);

        Console.WriteLine("KronoFlow.Cli self-test passed.");
        return 0;
    }
}
