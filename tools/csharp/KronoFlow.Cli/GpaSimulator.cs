namespace KronoFlow.Cli;

public sealed record GpaSummary(
    int TotalCredits,
    double Gpa10,
    double Gpa4,
    string Standing
);

public static class GpaSimulator
{
    public static (double Gpa4, string Letter) Convert10To4(double score10) => score10 switch
    {
        >= 9.0 => (4.0, "A+"),
        >= 8.5 => (4.0, "A"),
        >= 8.0 => (3.5, "B+"),
        >= 7.0 => (3.0, "B"),
        >= 6.5 => (2.5, "C+"),
        >= 5.5 => (2.0, "C"),
        >= 5.0 => (1.5, "D+"),
        >= 4.0 => (1.0, "D"),
        _ => (0.0, "F"),
    };

    public static GpaSummary Compute(IEnumerable<GradeDto> grades)
    {
        int totalCredits = 0;
        double sum10 = 0.0;
        double sum4 = 0.0;

        foreach (var g in grades)
        {
            if (g.Credits <= 0) continue;
            double clamped = Math.Clamp(g.Score10, 0.0, 10.0);
            var (g4, _) = Convert10To4(clamped);
            totalCredits += g.Credits;
            sum10 += clamped * g.Credits;
            sum4 += g4 * g.Credits;
        }

        if (totalCredits == 0)
            return new GpaSummary(0, 0.0, 0.0, "No grades");

        double gpa10 = Math.Round(sum10 / totalCredits, 2);
        double gpa4 = Math.Round(sum4 / totalCredits, 2);

        string standing = gpa4 switch
        {
            >= 3.60 => "Excellent (Xuat sac)",
            >= 3.20 => "Very Good (Gioi)",
            >= 2.50 => "Good (Kha)",
            >= 2.00 => "Average (Trung binh)",
            _ => "Academic Warning",
        };

        return new GpaSummary(totalCredits, gpa10, gpa4, standing);
    }

    public static double? RequiredGpa4ForTarget(
        double currentGpa4,
        int completedCredits,
        int remainingCredits,
        double targetCumulativeGpa4
    )
    {
        if (remainingCredits <= 0) return null;
        double totalCredits = completedCredits + remainingCredits;
        double neededPoints = targetCumulativeGpa4 * totalCredits - currentGpa4 * completedCredits;
        return Math.Round(neededPoints / remainingCredits, 2);
    }
}
