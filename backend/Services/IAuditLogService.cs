using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IAuditLogService
{
    Task LogChangeAsync(string entity, string entityId, string action, string userId, string? details = null);
    Task<PagedResponse<AuditLogResponse>> ListLogsAsync(int page, int pageSize, string? entityFilter = null);
}
