using System.Text.Json.Serialization;

namespace KronoFlow.Cli;

public sealed class BackupDocument
{
    [JsonPropertyName("exportedAt")]
    public string? ExportedAt { get; set; }

    [JsonPropertyName("user")]
    public UserProfileDto? User { get; set; }

    [JsonPropertyName("subjects")]
    public List<SubjectDto> Subjects { get; set; } = [];

    [JsonPropertyName("todos")]
    public List<TodoDto> Todos { get; set; } = [];

    [JsonPropertyName("sessions")]
    public List<SessionDto> Sessions { get; set; } = [];

    [JsonPropertyName("notes")]
    public List<NoteDto> Notes { get; set; } = [];

    [JsonPropertyName("flashcards")]
    public List<FlashcardDto> Flashcards { get; set; } = [];

    [JsonPropertyName("exams")]
    public List<ExamDto> Exams { get; set; } = [];

    [JsonPropertyName("slots")]
    public List<ScheduleSlotDto> Slots { get; set; } = [];

    [JsonPropertyName("grades")]
    public List<GradeDto> Grades { get; set; } = [];

    [JsonPropertyName("expenses")]
    public List<ExpenseDto> Expenses { get; set; } = [];

    [JsonPropertyName("mistakes")]
    public List<MistakeDto> Mistakes { get; set; } = [];

    [JsonPropertyName("habits")]
    public List<HabitDto> Habits { get; set; } = [];
}

public sealed class UserProfileDto
{
    [JsonPropertyName("id")]
    public string? Id { get; set; }

    [JsonPropertyName("name")]
    public string Name { get; set; } = "Learner";

    [JsonPropertyName("dailyGoalMinutes")]
    public int DailyGoalMinutes { get; set; } = 120;

    [JsonPropertyName("frozenDates")]
    public string? FrozenDates { get; set; }
}

public sealed class SubjectDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("name")]
    public string Name { get; set; } = "";

    [JsonPropertyName("targetHours")]
    public int TargetHours { get; set; } = 20;
}

public sealed class TodoDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [JsonPropertyName("priority")]
    public string Priority { get; set; } = "medium";

    [JsonPropertyName("isCompleted")]
    public bool IsCompleted { get; set; }

    [JsonPropertyName("dueDate")]
    public string? DueDate { get; set; }
}

public sealed class SessionDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("subjectId")]
    public string? SubjectId { get; set; }

    [JsonPropertyName("status")]
    public string Status { get; set; } = "completed";

    [JsonPropertyName("actualMinutes")]
    public int ActualMinutes { get; set; }

    [JsonPropertyName("startedAt")]
    public string StartedAt { get; set; } = "";
}

public sealed class NoteDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [JsonPropertyName("content")]
    public string Content { get; set; } = "";

    [JsonPropertyName("pinned")]
    public bool Pinned { get; set; }
}

public sealed class FlashcardDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("front")]
    public string Front { get; set; } = "";

    [JsonPropertyName("back")]
    public string Back { get; set; } = "";

    [JsonPropertyName("mastery")]
    public int Mastery { get; set; }

    [JsonPropertyName("lastReviewedAt")]
    public string? LastReviewedAt { get; set; }

    [JsonPropertyName("updatedAt")]
    public string? UpdatedAt { get; set; }

    [JsonPropertyName("createdAt")]
    public string? CreatedAt { get; set; }

    [JsonPropertyName("nextReviewAt")]
    public string? NextReviewAt { get; set; }
}

public sealed class ExamDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [JsonPropertyName("examDate")]
    public string ExamDate { get; set; } = "";
}

public sealed class ScheduleSlotDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("dayOfWeek")]
    public int DayOfWeek { get; set; }

    [JsonPropertyName("startTime")]
    public string StartTime { get; set; } = "08:00";

    [JsonPropertyName("endTime")]
    public string EndTime { get; set; } = "10:00";

    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [JsonPropertyName("location")]
    public string? Location { get; set; }
}

public sealed class GradeDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("courseName")]
    public string CourseName { get; set; } = "";

    [JsonPropertyName("credits")]
    public int Credits { get; set; } = 3;

    [JsonPropertyName("score10")]
    public double Score10 { get; set; }

    [JsonPropertyName("semester")]
    public string Semester { get; set; } = "HK1";
}

public sealed class ExpenseDto
{
    [JsonPropertyName("amount")]
    public double Amount { get; set; }

    [JsonPropertyName("kind")]
    public string Kind { get; set; } = "expense";

    [JsonPropertyName("category")]
    public string Category { get; set; } = "Other";
}

public sealed class MistakeDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("subjectId")]
    public string? SubjectId { get; set; }

    [JsonPropertyName("question")]
    public string Question { get; set; } = "";

    [JsonPropertyName("resolved")]
    public bool Resolved { get; set; }
}

public sealed class HabitDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = "";

    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [JsonPropertyName("dates")]
    public List<string> Dates { get; set; } = [];
}
