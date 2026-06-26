using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class ExceptionService(AppDbContext context, IAuditLogService auditLogService) : IExceptionService
{
    public async Task<PagedResponse<ExceptionResponse>> ListAsync(int page, int pageSize, string? status = null)
    {
        var query = context.ExceptionRecords
            .AsNoTracking()
            .Include(e => e.Evidence)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ExceptionStatus>(status, ignoreCase: true, out var parsedStatus))
        {
            query = query.Where(e => e.Status == parsedStatus);
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(e => e.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var mapped = items.Select(MapToResponse).ToList();

        return new PagedResponse<ExceptionResponse>(mapped, total, page, pageSize);
    }

    public async Task<ExceptionResponse?> GetByIdAsync(int id)
    {
        var record = await context.ExceptionRecords
            .AsNoTracking()
            .Include(e => e.Evidence)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (record is null)
        {
            return null;
        }

        return MapToResponse(record);
    }

    public async Task<ExceptionResponse?> ApproveAsync(int id, string reviewerId)
    {
        var record = await context.ExceptionRecords
            .Include(e => e.Evidence)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (record is null || record.Status != ExceptionStatus.Pending)
        {
            return null;
        }

        record.Status = ExceptionStatus.Approved;
        record.ReviewerId = reviewerId;
        record.ResolvedAt = DateTime.UtcNow;

        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("ExceptionRecord", record.Id.ToString(), "Approved", reviewerId);

        return MapToResponse(record);
    }

    public async Task<ExceptionResponse?> OverrideAsync(int id, string justification, string reviewerId)
    {
        var record = await context.ExceptionRecords
            .Include(e => e.Evidence)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (record is null || record.Status != ExceptionStatus.Pending)
        {
            return null;
        }

        record.Status = ExceptionStatus.Overridden;
        record.Justification = justification;
        record.ReviewerId = reviewerId;
        record.ResolvedAt = DateTime.UtcNow;

        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("ExceptionRecord", record.Id.ToString(), "Overridden", reviewerId);

        return MapToResponse(record);
    }

    public async Task<ExceptionResponse?> RejectAsync(int id, string reason, string reviewerId)
    {
        var record = await context.ExceptionRecords
            .Include(e => e.Evidence)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (record is null || record.Status != ExceptionStatus.Pending)
        {
            return null;
        }

        record.Status = ExceptionStatus.Rejected;
        record.Reason = reason;
        record.ReviewerId = reviewerId;
        record.ResolvedAt = DateTime.UtcNow;

        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("ExceptionRecord", record.Id.ToString(), "Rejected", reviewerId);

        return MapToResponse(record);
    }

    public async Task<(int Pending, int Approved, int Overridden, int Rejected, int SLABreaches)> GetStatsAsync()
    {
        var now = DateTime.UtcNow;

        var pending = await context.ExceptionRecords.AsNoTracking().CountAsync(e => e.Status == ExceptionStatus.Pending);
        var approved = await context.ExceptionRecords.AsNoTracking().CountAsync(e => e.Status == ExceptionStatus.Approved);
        var overridden = await context.ExceptionRecords.AsNoTracking().CountAsync(e => e.Status == ExceptionStatus.Overridden);
        var rejected = await context.ExceptionRecords.AsNoTracking().CountAsync(e => e.Status == ExceptionStatus.Rejected);
        var slaBreaches = await context.ExceptionRecords.AsNoTracking()
            .CountAsync(e => e.Status == ExceptionStatus.Pending && e.SLADeadline < now);

        return (pending, approved, overridden, rejected, slaBreaches);
    }

    private static ExceptionResponse MapToResponse(ExceptionRecord record)
    {
        return new ExceptionResponse(
            record.Id,
            record.EvidenceId,
            record.Evidence?.EvidenceKey,
            record.ExceptionType,
            record.Status.ToString(),
            record.ReviewerId,
            record.Justification,
            record.Reason,
            record.CreatedAt,
            record.ResolvedAt,
            record.SLADeadline,
            IsOverdue: DateTime.UtcNow > record.SLADeadline && record.Status == ExceptionStatus.Pending);
    }
}
