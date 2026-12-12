using System.Text;

namespace KronoFlow.Cli;

public static class FlashcardAnkiExporter
{
    private static string SanitizeField(string raw)
    {
        if (string.IsNullOrEmpty(raw)) return "";
        return raw
            .Replace("\r\n", "<br>", StringComparison.Ordinal)
            .Replace("\n", "<br>", StringComparison.Ordinal)
            .Replace("\t", " ", StringComparison.Ordinal)
            .Trim();
    }

    public static string ExportTsv(BackupDocument doc, bool weakOnly = false)
    {
        var sb = new StringBuilder();
        foreach (var card in doc.Flashcards)
        {
            int mastery = Math.Clamp(card.Mastery, 0, 5);
            if (weakOnly && mastery > 2) continue;

            string front = SanitizeField(card.Front);
            string back = SanitizeField(card.Back);
            if (string.IsNullOrEmpty(front) || string.IsNullOrEmpty(back)) continue;

            sb.Append(front)
              .Append('\t')
              .Append(back)
              .Append('\t')
              .Append(FormattableString.Invariant($"kronoflow mastery-box-{mastery}"))
              .Append('\n');
        }
        return sb.ToString();
    }
}
