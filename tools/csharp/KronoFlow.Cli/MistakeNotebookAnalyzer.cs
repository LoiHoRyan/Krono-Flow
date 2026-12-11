namespace KronoFlow.Cli;

public sealed class MistakeHotspot
{
    public string SubjectName { get; init; } = "";
    public int UnresolvedCount { get; init; }
}

public sealed class MistakeNotebookSummary
{
    public int TotalMistakes { get; init; }
    public int ResolvedCount { get; init; }
    public int UnresolvedCount { get; init; }
    public double ResolutionRatePercent { get; init; }
    public IReadOnlyList<MistakeHotspot> Hotspots { get; init; } = [];
}

public static class MistakeNotebookAnalyzer
{
    public static MistakeNotebookSummary Analyze(BackupDocument doc)
    {
        var subjectMap = doc.Subjects.ToDictionary(
            s => s.Id,
            s => string.IsNullOrWhiteSpace(s.Name) ? "General" : s.Name.Trim(),
            StringComparer.Ordinal
        );

        int total = doc.Mistakes.Count;
        int resolved = doc.Mistakes.Count(m => m.Resolved);
        int unresolved = total - resolved;
        double rate = total > 0 ? Math.Round((resolved * 100.0) / total, 1) : 100.0;

        var hotspotCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var m in doc.Mistakes)
        {
            if (m.Resolved) continue;
            string label = !string.IsNullOrWhiteSpace(m.SubjectId) && subjectMap.TryGetValue(m.SubjectId, out string? name)
                ? name
                : "General";
            hotspotCounts[label] = hotspotCounts.GetValueOrDefault(label) + 1;
        }

        var hotspots = hotspotCounts
            .Select(kv => new MistakeHotspot { SubjectName = kv.Key, UnresolvedCount = kv.Value })
            .OrderByDescending(h => h.UnresolvedCount)
            .ThenBy(h => h.SubjectName, StringComparer.Ordinal)
            .ToList();

        return new MistakeNotebookSummary
        {
            TotalMistakes = total,
            ResolvedCount = resolved,
            UnresolvedCount = unresolved,
            ResolutionRatePercent = rate,
            Hotspots = hotspots,
        };
    }
}
