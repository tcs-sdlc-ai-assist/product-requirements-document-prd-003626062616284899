using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class DashboardService(AppDbContext context) : IDashboardService
{
    public async Task<DashboardMetricsResponse> GetMetricsAsync()
    {
        var totalEvidence = await context.Evidences.AsNoTracking().CountAsync();
        var validatedEvidence = await context.Evidences.AsNoTracking().CountAsync(e => e.Validated);

        var complianceRate = totalEvidence > 0
            ? Math.Round((decimal)validatedEvidence / totalEvidence * 100, 2)
            : 0m;

        var pendingExceptions = await context.ExceptionRecords
            .AsNoTracking()
            .CountAsync(er => er.Status == ExceptionStatus.Pending);

        var slaBreaches = await context.ExceptionRecords
            .AsNoTracking()
            .CountAsync(er => er.Status == ExceptionStatus.Pending && er.SLADeadline < DateTime.UtcNow);

        var sixMonthsAgo = DateTime.UtcNow.AddMonths(-6);

        var trendData = await context.ExceptionRecords
            .AsNoTracking()
            .Where(er => er.CreatedAt >= sixMonthsAgo)
            .GroupBy(er => new { er.CreatedAt.Year, er.CreatedAt.Month })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Count = g.Count()
            })
            .ToListAsync();

        var exceptionTrends = trendData
            .OrderBy(t => t.Year)
            .ThenBy(t => t.Month)
            .Select(t => new ExceptionTrendItem(
                $"{t.Year}-{t.Month:D2}",
                t.Count))
            .ToList();

        return new DashboardMetricsResponse(
            complianceRate,
            totalEvidence,
            validatedEvidence,
            pendingExceptions,
            slaBreaches,
            exceptionTrends);
    }

    public async Task<BacklogResponse> GetBacklogAsync()
    {
        var query = context.ExceptionRecords
            .AsNoTracking()
            .Include(er => er.Evidence)
            .Where(er => er.Status == ExceptionStatus.Pending)
            .OrderBy(er => er.SLADeadline);

        var total = await query.CountAsync();

        var items = await query
            .Select(er => new BacklogItemResponse(
                er.Id,
                er.Evidence != null ? er.Evidence.EvidenceKey : null,
                er.ExceptionType,
                er.Status.ToString(),
                er.CreatedAt,
                er.SLADeadline,
                er.SLADeadline < DateTime.UtcNow))
            .ToListAsync();

        return new BacklogResponse(items, total);
    }
}
