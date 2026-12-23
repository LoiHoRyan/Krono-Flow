using System.Diagnostics;
using KronoFlow.Cli;

static void AssertTrue(bool condition, string message)
{
    if (!condition)
        throw new InvalidOperationException($"Assertion failed: {message}");
}

static void TestGpaConversionsAndTarget()
{
    AssertTrue(GpaSimulator.Convert10To4(9.2) == (4.0, "A+"), "9.2 should be A+");
    AssertTrue(GpaSimulator.Convert10To4(8.5) == (4.0, "A"), "8.5 should be A");
    AssertTrue(GpaSimulator.Convert10To4(8.0) == (3.5, "B+"), "8.0 should be B+");
    AssertTrue(GpaSimulator.Convert10To4(7.2) == (3.0, "B"), "7.2 should be B");
    AssertTrue(GpaSimulator.Convert10To4(3.9) == (0.0, "F"), "3.9 should be F");

    var summary = GpaSimulator.Compute([
        new GradeDto { CourseName = "Algorithms", Credits = 4, Score10 = 9.0, Semester = "HK1" },
        new GradeDto { CourseName = "Databases", Credits = 3, Score10 = 7.5, Semester = "HK1" },
        new GradeDto { CourseName = "IgnoredInvalid", Credits = 0, Score10 = 2.0, Semester = "HK1" },
    ]);

    AssertTrue(summary.TotalCredits == 7, "Total credits should ignore zero-credit entry");
    AssertTrue(summary.Gpa10 == 8.36, $"Unexpected GPA10: {summary.Gpa10}");
    AssertTrue(summary.Gpa4 == 3.57, $"Unexpected GPA4: {summary.Gpa4}");

    double? needed = GpaSimulator.RequiredGpa4ForTarget(3.30, 80, 40, 3.50);
    AssertTrue(needed == 3.90, $"Expected required GPA4 3.90, got {needed}");
    AssertTrue(GpaSimulator.RequiredGpa4ForTarget(3.5, 120, 0, 3.6) is null, "0 remaining credits must return null");
}

static void TestBackupAuditValidationAndConflicts()
{
    var healthyDoc = new BackupDocument
    {
        Subjects = [new SubjectDto { Id = "sub-1", Name = "OS", TargetHours = 30 }],
        Sessions = [new SessionDto { Id = "s1", SubjectId = "sub-1", ActualMinutes = 50, Status = "completed" }],
        Flashcards = [new FlashcardDto { Id = "f1", Front = "Mutex", Back = "Mutual exclusion", Mastery = 4 }],
        Exams = [new ExamDto { Id = "e1", Title = "OS Final", ExamDate = "2026-12-20T09:00:00Z" }],
        Grades = [new GradeDto { Id = "g1", CourseName = "OS", Credits = 3, Score10 = 8.8 }],
        Slots =
        [
            new ScheduleSlotDto { Id = "sl1", DayOfWeek = 1, StartTime = "08:00", EndTime = "09:30", Title = "OS" },
            new ScheduleSlotDto { Id = "sl2", DayOfWeek = 1, StartTime = "09:30", EndTime = "11:00", Title = "CN" },
        ],
    };

    var okReport = BackupAuditService.Validate(healthyDoc);
    AssertTrue(okReport.IsHealthy, "Healthy backup should pass validation");
    AssertTrue(okReport.TimetableConflicts == 0, "Adjacent slots should not conflict");

    var brokenDoc = new BackupDocument
    {
        Subjects = [new SubjectDto { Id = "sub-1", Name = "   ", TargetHours = 0 }],
        Sessions = [new SessionDto { Id = "s1", SubjectId = "missing", ActualMinutes = -5 }],
        Flashcards = [new FlashcardDto { Id = "f1", Front = "Q", Back = "", Mastery = 7 }],
        Exams = [new ExamDto { Id = "e1", Title = "BadDate", ExamDate = "invalid-date" }],
        Grades = [new GradeDto { Id = "g1", CourseName = "Bad", Credits = 0, Score10 = 11.5 }],
        Slots =
        [
            new ScheduleSlotDto { Id = "sl1", DayOfWeek = 3, StartTime = "08:00", EndTime = "10:00", Title = "A" },
            new ScheduleSlotDto { Id = "sl2", DayOfWeek = 3, StartTime = "09:15", EndTime = "11:00", Title = "B" },
        ],
    };

    var badReport = BackupAuditService.Validate(brokenDoc);
    AssertTrue(!badReport.IsHealthy, "Broken document must have validation errors");
    AssertTrue(badReport.Errors.Count >= 6, $"Expected >= 6 errors, got {badReport.Errors.Count}");
    AssertTrue(badReport.TimetableConflicts == 1, $"Expected 1 conflict, got {badReport.TimetableConflicts}");
}

static void TestIcsExportEscaping()
{
    var ics = BackupAuditService.ExportIcsCalendar(
        [
            new ScheduleSlotDto
            {
                Id = "slot-9",
                DayOfWeek = 2,
                StartTime = "13:30",
                EndTime = "15:15",
                Title = "Math; Linear, Algebra",
                Location = "Room A1, Floor 2",
            },
        ],
        new DateOnly(2026, 12, 8)
    );

    AssertTrue(ics.Contains("BEGIN:VCALENDAR", StringComparison.Ordinal), "Missing calendar header");
    AssertTrue(ics.Contains("RRULE:FREQ=WEEKLY;BYDAY=TU", StringComparison.Ordinal), "Day 2 should map to TU");
    AssertTrue(ics.Contains("SUMMARY:Math\\; Linear\\, Algebra", StringComparison.Ordinal), "ICS title escaping failed");
    AssertTrue(ics.Contains("LOCATION:Room A1\\, Floor 2", StringComparison.Ordinal), "ICS location escaping failed");
}

static void TestStreakAnalyzerWithFrozenDates()
{
    var doc = new BackupDocument
    {
        User = new UserProfileDto { Name = "Loi", FrozenDates = "[\"2026-12-07\"]" },
        Sessions =
        [
            new SessionDto { Id = "1", Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-08T13:00:00Z" },
            new SessionDto { Id = "2", Status = "completed", ActualMinutes = 40, StartedAt = "2026-12-06T02:00:00Z" },
            new SessionDto { Id = "3", Status = "aborted", ActualMinutes = 15, StartedAt = "2026-12-05T10:00:00Z" },
        ],
    };

    var rep = StreakAnalyzer.Analyze(doc, new DateOnly(2026, 12, 8));
    AssertTrue(rep.CompletedSessions == 2, "Aborted sessions should be excluded");
    AssertTrue(rep.TotalFocusMinutes == 90, $"Expected 90 total focus mins, got {rep.TotalFocusMinutes}");
    AssertTrue(rep.CurrentStreakDays == 3, $"Expected 3-day streak with frozen bridge, got {rep.CurrentStreakDays}");
    AssertTrue(rep.LongestStreakDays == 3, $"Expected longest streak 3, got {rep.LongestStreakDays}");
    AssertTrue(rep.PeakBucket == "Evening (18-22)", $"Expected Evening peak, got {rep.PeakBucket}");
}

static void TestMarkdownReportExporter()
{
    var doc = new BackupDocument
    {
        User = new UserProfileDto { Name = "Loi", FrozenDates = "[\"2026-12-08\"]" },
        Sessions = [new SessionDto { Id = "s1", Status = "completed", ActualMinutes = 45, StartedAt = "2026-12-09T12:00:00Z" }],
        Flashcards =
        [
            new FlashcardDto { Id = "f1", Front = "Q1", Back = "A1", Mastery = 4 },
            new FlashcardDto { Id = "f2", Front = "Q2", Back = "A2", Mastery = 1 },
        ],
        Grades = [new GradeDto { CourseName = "Compilers", Credits = 4, Score10 = 9.0, Semester = "HK1" }],
        Todos =
        [
            new TodoDto { Title = "Finish parser", Priority = "high", IsCompleted = false, DueDate = "2026-12-10T12:00:00Z" },
            new TodoDto { Title = "Done item", Priority = "low", IsCompleted = true },
        ],
    };

    string md = MarkdownReportExporter.Generate(doc, new DateOnly(2026, 12, 9));
    AssertTrue(md.Contains("# KronoFlow Study Report — Loi", StringComparison.Ordinal), "Missing report title");
    AssertTrue(md.Contains("Flashcards Mastered (>=3): 1 / 2", StringComparison.Ordinal), "Wrong mastered flashcard count");
    AssertTrue(md.Contains("Cumulative GPA: 4.00/4.0", StringComparison.Ordinal), "Missing cumulative GPA");
    AssertTrue(md.Contains("[HIGH] Finish parser (2026-12-10)", StringComparison.Ordinal), "Missing open high-priority todo");
    AssertTrue(!md.Contains("Done item", StringComparison.Ordinal), "Completed todo should be omitted");
}

static void TestExamPrepPlanner()
{
    var doc = new BackupDocument
    {
        Grades = [new GradeDto { CourseName = "Operating Systems", Credits = 4, Score10 = 6.0 }],
        Exams =
        [
            new ExamDto { Title = "Past Exam", ExamDate = "2026-12-01T08:00:00Z" },
            new ExamDto { Title = "Operating Systems Final", ExamDate = "2026-12-12T08:00:00Z" },
            new ExamDto { Title = "History Final", ExamDate = "2026-12-25T08:00:00Z" },
        ],
    };

    var plan = ExamPrepPlanner.Plan(doc, 600, new DateOnly(2026, 12, 10));
    AssertTrue(plan.Count == 2, "Past exam must be skipped");
    AssertTrue(plan.Sum(x => x.AllocatedMinutes) == 600, "Total allocated minutes must equal budget 600");
    AssertTrue(plan[0].ExamTitle == "Operating Systems Final", "Closer/weaker exam must rank first");
    AssertTrue(plan[0].AllocatedMinutes > plan[1].AllocatedMinutes, "Closer exam must get more hours");
}

static void TestExpenseBudgetAnalyzer()
{
    var doc = new BackupDocument
    {
        Expenses =
        [
            new ExpenseDto { Amount = 6_000_000, Kind = "income", Category = "Allowance" },
            new ExpenseDto { Amount = 1_500_000, Kind = "expense", Category = "Food" },
            new ExpenseDto { Amount = 500_000, Kind = "expense", Category = "Food" },
            new ExpenseDto { Amount = 1_000_000, Kind = "expense", Category = "Study" },
            new ExpenseDto { Amount = -200, Kind = "expense", Category = "Noise" },
        ],
    };

    var rep = ExpenseBudgetAnalyzer.Analyze(doc, 4_000_000);
    AssertTrue(Math.Abs(rep.TotalIncomeVnd - 6_000_000) < 0.01, "Income must total 6,000,000 VND");
    AssertTrue(Math.Abs(rep.TotalExpenseVnd - 3_000_000) < 0.01, "Expense must total 3,000,000 VND");
    AssertTrue(Math.Abs(rep.UtilizationPercent - 75.0) < 0.01, "Utilization must be 75%");
    AssertTrue(!rep.OverBudget, "Expense under cap must not be flagged over budget");
    AssertTrue(rep.Categories.Count == 2 && rep.Categories[0].Category == "Food", "Top category must be Food");

    var over = ExpenseBudgetAnalyzer.Analyze(doc, 2_500_000);
    AssertTrue(over.OverBudget, "Expense above cap must flag OverBudget");
}

static void TestFocusTargetAuditor()
{
    var doc = new BackupDocument
    {
        Subjects =
        [
            new SubjectDto { Id = "s1", Name = "DSA", TargetHours = 10 },
            new SubjectDto { Id = "s2", Name = "Database", TargetHours = 4 },
        ],
        Sessions =
        [
            new SessionDto { SubjectId = "s1", Status = "completed", ActualMinutes = 120 },
            new SessionDto { SubjectId = "s1", Status = "aborted", ActualMinutes = 50 },
            new SessionDto { SubjectId = "s2", Status = "completed", ActualMinutes = 240 },
        ],
    };

    var rows = FocusTargetAuditor.AuditSubjects(doc);
    AssertTrue(rows.Count == 2, "Must audit 2 subjects");
    AssertTrue(rows[0].SubjectName == "DSA", "Lowest completion must sort first");
    AssertTrue(Math.Abs(rows[0].CompletedHours - 2.0) < 0.01, "DSA completed must ignore aborted sessions");
    AssertTrue(Math.Abs(rows[1].CompletionPercent - 100.0) < 0.01, "Database must be 100%");
}

static void TestMistakeNotebookAnalyzer()
{
    var doc = new BackupDocument
    {
        Subjects = [new SubjectDto { Id = "s1", Name = "Linear Algebra" }],
        Mistakes =
        [
            new MistakeDto { Id = "m1", SubjectId = "s1", Question = "Eigenvalue sign flip", Resolved = false },
            new MistakeDto { Id = "m2", SubjectId = "s1", Question = "Rank-nullity check", Resolved = false },
            new MistakeDto { Id = "m3", SubjectId = null, Question = "Time off-by-one", Resolved = true },
        ],
    };

    var rep = MistakeNotebookAnalyzer.Analyze(doc);
    AssertTrue(rep.TotalMistakes == 3 && rep.UnresolvedCount == 2, "Must count 2 unresolved mistakes");
    AssertTrue(Math.Abs(rep.ResolutionRatePercent - 33.3) < 0.2, "Resolution rate must be ~33.3%");
    AssertTrue(rep.Hotspots.Count == 1 && rep.Hotspots[0].SubjectName == "Linear Algebra", "Top hotspot must be Linear Algebra");
}

static void TestFlashcardAnkiExporter()
{
    var doc = new BackupDocument
    {
        Flashcards =
        [
            new FlashcardDto { Front = "Line1\nLine2\tX", Back = "Answer", Mastery = 1 },
            new FlashcardDto { Front = "Mastered Card", Back = "Done", Mastery = 5 },
        ],
    };

    string allTsv = FlashcardAnkiExporter.ExportTsv(doc, weakOnly: false);
    AssertTrue(allTsv.Contains("Line1<br>Line2 X\tAnswer\tkronoflow mastery-box-1", StringComparison.Ordinal), "Must sanitize newlines and tabs");
    AssertTrue(allTsv.Contains("Mastered Card", StringComparison.Ordinal), "All mode must include mastered card");

    string weakTsv = FlashcardAnkiExporter.ExportTsv(doc, weakOnly: true);
    AssertTrue(!weakTsv.Contains("Mastered Card", StringComparison.Ordinal), "Weak-only mode must skip mastery > 2");
}

static void TestWeeklyConsistencyAnalyzer()
{
    var doc = new BackupDocument
    {
        Sessions =
        [
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-07T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-08T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-09T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-10T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-11T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-12T08:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-13T08:00:00Z" },
            new SessionDto { Status = "aborted", ActualMinutes = 90, StartedAt = "2026-12-13T09:00:00Z" },
        ],
    };

    var rep = WeeklyConsistencyAnalyzer.Analyze(doc);
    AssertTrue(rep.CompletedSessions == 7 && rep.ActiveDays == 7, "Must count 7 completed active days");
    AssertTrue(rep.TotalMinutes == 350, "Must ignore aborted sessions");
    AssertTrue(rep.ConsistencyScore >= 95, "Even 7-day spread must score >= 95");
}

static void TestSubjectGoalProjector()
{
    var doc = new BackupDocument
    {
        User = new UserProfileDto { DailyGoalMinutes = 100 },
        Subjects =
        [
            new SubjectDto { Id = "s1", Name = "Algorithms", TargetHours = 10 },
            new SubjectDto { Id = "s2", Name = "SQL", TargetHours = 2 },
        ],
        Sessions =
        [
            new SessionDto { SubjectId = "s1", Status = "completed", ActualMinutes = 100 },
            new SessionDto { SubjectId = "s2", Status = "completed", ActualMinutes = 120 },
        ],
    };

    var rows = SubjectGoalProjector.Project(doc);
    AssertTrue(rows.Count == 2, "Must project 2 subjects");
    AssertTrue(rows[0].SubjectName == "Algorithms" && rows[0].RemainingMinutes == 500, "Algorithms must have 500m remaining");
    AssertTrue(rows[0].RemainingPomodoros == 20 && rows[0].EstimatedDays == 5, "Algorithms must project 20 Pomodoros / 5 days");
    AssertTrue(rows[1].RemainingMinutes == 0, "SQL must be complete");
}

static void TestBackupDiffService()
{
    var before = new BackupDocument
    {
        Subjects = [new SubjectDto { Id = "s1", Name = "DSA" }],
        Sessions = [new SessionDto { Status = "completed", ActualMinutes = 25 }],
        Todos = [new TodoDto { IsCompleted = false }],
        Flashcards = [new FlashcardDto { Front = "Q1", Back = "A1" }],
    };
    var after = new BackupDocument
    {
        Subjects = [new SubjectDto { Id = "s1", Name = "DSA" }, new SubjectDto { Id = "s2", Name = "OS" }],
        Sessions =
        [
            new SessionDto { Status = "completed", ActualMinutes = 25 },
            new SessionDto { Status = "completed", ActualMinutes = 45 },
            new SessionDto { Status = "aborted", ActualMinutes = 15 },
        ],
        Todos = [new TodoDto { IsCompleted = true }],
        Flashcards = [new FlashcardDto { Front = "Q1", Back = "A1" }, new FlashcardDto { Front = "Q2", Back = "A2" }],
        Notes = [new NoteDto { Title = "Summary", Content = "..." }],
    };

    var d = BackupDiffService.Compare(before, after);
    AssertTrue(d.DeltaSubjects == 1 && d.DeltaCompletedSessions == 1, "Must track +1 subject and +1 completed session");
    AssertTrue(d.DeltaFocusMinutes == 45 && d.DeltaCompletedTodos == 1, "Must track +45 focus min and +1 todo");
    AssertTrue(d.DeltaFlashcards == 1 && d.DeltaNotes == 1, "Must track +1 flashcard and +1 note");
}

static void TestFocusHeatMatrixAnalyzer()
{
    var doc = new BackupDocument
    {
        Sessions =
        [
            new SessionDto { Status = "completed", ActualMinutes = 50, StartedAt = "2026-12-07T02:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 40, StartedAt = "2026-12-07T03:00:00Z" },
            new SessionDto { Status = "completed", ActualMinutes = 35, StartedAt = "2026-12-09T13:00:00Z" },
            new SessionDto { Status = "aborted", ActualMinutes = 90, StartedAt = "2026-12-09T14:00:00Z" },
        ],
    };

    var rep = FocusHeatMatrixAnalyzer.Analyze(doc);
    AssertTrue(rep.TotalMinutes == 125, "Must sum 125 completed minutes");
    AssertTrue(rep.PeakDay == "Monday" && rep.PeakBucket == "Morning", "Peak must be Monday Morning");
    AssertTrue(rep.PeakMinutes == 90, "Peak slot must equal 90 minutes");
}

static void TestHabitAdherenceAnalyzer()
{
    var doc = new BackupDocument
    {
        Habits =
        [
            new HabitDto
            {
                Id = "h1",
                Title = "Read 20 pages",
                Dates = ["2024-02-27", "2024-02-28", "2024-02-29", "2024-03-01", "2024-03-01", "invalid"],
            },
            new HabitDto
            {
                Id = "h2",
                Title = "Morning workout",
                Dates = ["2024-02-10", "2024-02-28", "2024-02-29"],
            },
        ],
    };

    var rep = HabitAdherenceAnalyzer.Analyze(doc, new DateOnly(2024, 3, 1));
    AssertTrue(rep.TotalHabits == 2, "Must audit 2 habits");
    AssertTrue(rep.Habits[0].TotalCheckins == 4, "Duplicate and invalid dates must be filtered");
    AssertTrue(rep.Habits[0].CurrentStreak == 4 && rep.Habits[0].LongestStreak == 4, "Leap-year streak must be 4 days");
    AssertTrue(Math.Abs(rep.Habits[0].Adherence7dPercent - 57.1) < 0.05, "7d adherence must be 57.1%");
    AssertTrue(Math.Abs(rep.Habits[0].Adherence30dPercent - 13.3) < 0.05, "30d adherence must be 13.3%");
    AssertTrue(rep.Habits[1].CurrentStreak == 2 && rep.Habits[1].LongestStreak == 2, "Grace day yesterday must keep 2-day streak alive");
    AssertTrue(rep.WeakestHabit == "Morning workout", "Weakest habit must be Morning workout");
    AssertTrue(rep.OverallScore > 0.0, "Overall score must be positive");

    string summary = HabitAdherenceAnalyzer.FormatSummary(rep);
    AssertTrue(summary.Contains("2024-03-01", StringComparison.Ordinal) && summary.Contains("Weakest: Morning workout", StringComparison.Ordinal), "Summary formatting mismatch");

    var empty = HabitAdherenceAnalyzer.Analyze(new BackupDocument(), new DateOnly(2026, 12, 10));
    AssertTrue(empty.TotalHabits == 0 && empty.OverallScore == 0.0 && empty.WeakestHabit is null, "Empty habits must return zero summary");
}

TestGpaConversionsAndTarget();
TestBackupAuditValidationAndConflicts();
TestIcsExportEscaping();
TestStreakAnalyzerWithFrozenDates();
TestMarkdownReportExporter();
TestExamPrepPlanner();
TestExpenseBudgetAnalyzer();
TestFocusTargetAuditor();
TestMistakeNotebookAnalyzer();
TestFlashcardAnkiExporter();
TestWeeklyConsistencyAnalyzer();
TestSubjectGoalProjector();
TestBackupDiffService();
TestFocusHeatMatrixAnalyzer();
TestHabitAdherenceAnalyzer();
TestBurnoutRiskAnalyzer();
TestRetentionForecastAnalyzer();
TestGoalVelocityAnalyzer();

Console.WriteLine("KronoFlow.Cli.Tests passed (18 suites).");
Debug.Assert(true);

static void TestRetentionForecastAnalyzer()
{
    var empty = RetentionForecastAnalyzer.Analyze(new BackupDocument(), new DateOnly(2026, 12, 20));
    Debug.Assert(empty.TotalCards == 0);
    Debug.Assert(empty.AvgRetentionPercent == 100.0);
    Debug.Assert(empty.RiskTier == "LOW");

    var doc = new BackupDocument
    {
        Flashcards =
        [
            new FlashcardDto { Front = "Binary Search", Mastery = 4, LastReviewedAt = "2026-12-19" },
            new FlashcardDto { Front = "AVL Rotation", Mastery = 0, LastReviewedAt = "2026-12-17" }
        ]
    };
    var rep = RetentionForecastAnalyzer.Analyze(doc, new DateOnly(2026, 12, 20));
    Debug.Assert(rep.TotalCards == 2);
    Debug.Assert(rep.AtRiskCount == 1);
    Debug.Assert(rep.RiskTier == "HIGH");
}

static void TestGoalVelocityAnalyzer()
{
    var empty = GoalVelocityAnalyzer.Analyze(new BackupDocument(), new DateOnly(2026, 12, 20), 14);
    Debug.Assert(empty.TotalSubjects == 0);
    Debug.Assert(empty.StalledCount == 0);

    var doc = new BackupDocument
    {
        Subjects =
        [
            new SubjectDto { Id = "s1", Name = "Algorithms", TargetHours = 10 },
            new SubjectDto { Id = "s2", Name = "Databases", TargetHours = 5 }
        ],
        Sessions =
        [
            new SessionDto { SubjectId = "s1", Status = "completed", ActualMinutes = 280, StartedAt = "2026-12-18T10:00:00+07:00" }
        ]
    };
    var rep = GoalVelocityAnalyzer.Analyze(doc, new DateOnly(2026, 12, 20), 14);
    Debug.Assert(rep.TotalSubjects == 2);
    Debug.Assert(rep.OnTrackCount == 1);
    Debug.Assert(rep.StalledCount == 1);
    Debug.Assert(rep.Subjects[0].EtaDays == 16);
}

static void TestBurnoutRiskAnalyzer()
{
    var empty = BurnoutRiskAnalyzer.Analyze(new BackupDocument());
    Debug.Assert(empty.BurnoutScore == 0);
    Debug.Assert(empty.RiskLevel == "LOW");

    var doc = new BackupDocument
    {
        User = new UserProfileDto { DailyGoalMinutes = 60 },
        Sessions =
        [
            new SessionDto { Status = "aborted", ActualMinutes = 5, StartedAt = "2026-12-10T14:00:00+07:00" },
            new SessionDto { Status = "aborted", ActualMinutes = 5, StartedAt = "2026-12-10T15:00:00+07:00" },
            new SessionDto { Status = "completed", ActualMinutes = 120, StartedAt = "2026-12-10T23:30:00+07:00" }
        ]
    };
    var summary = BurnoutRiskAnalyzer.Analyze(doc);
    Debug.Assert(summary.AbortedSessions == 2);
    Debug.Assert(summary.LateNightMinutes == 120);
    Debug.Assert(summary.OverloadDays == 1);
    Debug.Assert(summary.BurnoutScore >= 60);
    Debug.Assert(summary.RiskLevel == "HIGH");
}
