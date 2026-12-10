namespace KronoFlow.Cli;

public sealed class CategorySpendSummary
{
    public string Category { get; init; } = "";
    public double TotalVnd { get; init; }
    public double SharePercent { get; init; }
}

public sealed class BudgetReport
{
    public double TotalIncomeVnd { get; init; }
    public double TotalExpenseVnd { get; init; }
    public double NetBalanceVnd { get; init; }
    public double MonthlyBudgetVnd { get; init; }
    public double UtilizationPercent { get; init; }
    public double SavingsRatePercent { get; init; }
    public bool OverBudget { get; init; }
    public IReadOnlyList<CategorySpendSummary> Categories { get; init; } = [];
}

public static class ExpenseBudgetAnalyzer
{
    public static BudgetReport Analyze(BackupDocument doc, double? monthlyBudgetOverrideVnd = null)
    {
        double income = 0;
        double expense = 0;
        var byCategory = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase);

        foreach (var item in doc.Expenses)
        {
            if (item.Amount <= 0 || double.IsNaN(item.Amount) || double.IsInfinity(item.Amount))
                continue;

            if (string.Equals(item.Kind, "income", StringComparison.OrdinalIgnoreCase))
            {
                income += item.Amount;
            }
            else
            {
                expense += item.Amount;
                string cat = string.IsNullOrWhiteSpace(item.Category) ? "Other" : item.Category.Trim();
                byCategory[cat] = byCategory.GetValueOrDefault(cat) + item.Amount;
            }
        }

        double budgetCap = monthlyBudgetOverrideVnd is > 0
            ? monthlyBudgetOverrideVnd.Value
            : (income > 0 ? income : 5_000_000);

        double utilization = budgetCap > 0 ? (expense / budgetCap) * 100.0 : 0.0;
        double savingsRate = income > 0 ? ((income - expense) / income) * 100.0 : 0.0;

        var categories = byCategory
            .Select(kv => new CategorySpendSummary
            {
                Category = kv.Key,
                TotalVnd = kv.Value,
                SharePercent = expense > 0 ? (kv.Value / expense) * 100.0 : 0.0,
            })
            .OrderByDescending(c => c.TotalVnd)
            .ThenBy(c => c.Category, StringComparer.Ordinal)
            .ToList();

        return new BudgetReport
        {
            TotalIncomeVnd = income,
            TotalExpenseVnd = expense,
            NetBalanceVnd = income - expense,
            MonthlyBudgetVnd = budgetCap,
            UtilizationPercent = Math.Round(utilization, 1),
            SavingsRatePercent = Math.Round(savingsRate, 1),
            OverBudget = budgetCap > 0 && expense > budgetCap,
            Categories = categories,
        };
    }

    public static string FormatSummary(BudgetReport report)
    {
        string status = report.OverBudget ? "OVER_BUDGET" : "WITHIN_BUDGET";
        return FormattableString.Invariant(
            $"[{status}] Income: {report.TotalIncomeVnd:N0} VND | Expense: {report.TotalExpenseVnd:N0} VND | Cap: {report.MonthlyBudgetVnd:N0} VND ({report.UtilizationPercent:F1}%)"
        );
    }
}
