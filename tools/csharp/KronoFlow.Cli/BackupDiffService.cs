namespace KronoFlow.Cli;

public sealed class BackupDeltaReport
{
    public int DeltaSubjects { get; init; }
    public int DeltaCompletedSessions { get; init; }
    public int DeltaFocusMinutes { get; init; }
    public int DeltaCompletedTodos { get; init; }
    public int DeltaFlashcards { get; init; }
    public int DeltaNotes { get; init; }
    public int DeltaGrades { get; init; }
}

public static class BackupDiffService
{
    public static BackupDeltaReport Compare(BackupDocument before, BackupDocument after)
    {
        int beforeSessions = before.Sessions.Count(s => string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase));
        int afterSessions = after.Sessions.Count(s => string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase));

        int beforeMinutes = before.Sessions
            .Where(s => string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase))
            .Sum(s => Math.Max(0, s.ActualMinutes));
        int afterMinutes = after.Sessions
            .Where(s => string.Equals(s.Status, "completed", StringComparison.OrdinalIgnoreCase))
            .Sum(s => Math.Max(0, s.ActualMinutes));

        int beforeTodos = before.Todos.Count(t => t.IsCompleted);
        int afterTodos = after.Todos.Count(t => t.IsCompleted);

        return new BackupDeltaReport
        {
            DeltaSubjects = after.Subjects.Count - before.Subjects.Count,
            DeltaCompletedSessions = afterSessions - beforeSessions,
            DeltaFocusMinutes = afterMinutes - beforeMinutes,
            DeltaCompletedTodos = afterTodos - beforeTodos,
            DeltaFlashcards = after.Flashcards.Count - before.Flashcards.Count,
            DeltaNotes = after.Notes.Count - before.Notes.Count,
            DeltaGrades = after.Grades.Count - before.Grades.Count,
        };
    }

    public static string FormatSigned(int value) => value >= 0
        ? FormattableString.Invariant($"+{value}")
        : FormattableString.Invariant($"{value}");
}
