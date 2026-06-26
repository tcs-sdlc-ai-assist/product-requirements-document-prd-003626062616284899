using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class AuditLogService(AppDbContext context) : IAuditLogService
{
    public async Task LogChangeAsync(string entity, string entityId, string action, string userId, string? details = null)
    {
        var log = new AuditLog
        {
            Entity = entity,
            EntityId = entityId,
            Action = action,
            Timestamp = DateTime.UtcNow,
            UserId = userId,
            Details = details
        };

        context.AuditLogs.Add(log);
        await context.SaveChangesAsync();
    }

    public async Task<PagedResponse<AuditLogResponse>> ListLogsAsync(int page, int pageSize, string? entityFilter = null)
    {
        var query = context.AuditLogs.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(entityFilter))
        {
            query = query.Where(a => a.Entity == entityFilter);
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(a => a.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AuditLogResponse(
                a.Id,
                a.Entity,
                a.EntityId,
                a.Action,
                a.Timestamp,
                a.UserId,
                a.Details))
            .ToListAsync();

        return new PagedResponse<AuditLogResponse>(items, total, page, pageSize);
    }
}
