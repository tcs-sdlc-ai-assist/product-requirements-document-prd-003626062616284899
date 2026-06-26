using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IExceptionService
{
    Task<PagedResponse<ExceptionResponse>> ListAsync(int page, int pageSize, string? status = null);
    Task<ExceptionResponse?> GetByIdAsync(int id);
    Task<ExceptionResponse?> ApproveAsync(int id, string reviewerId);
    Task<ExceptionResponse?> OverrideAsync(int id, string justification, string reviewerId);
    Task<ExceptionResponse?> RejectAsync(int id, string reason, string reviewerId);
    Task<(int Pending, int Approved, int Overridden, int Rejected, int SLABreaches)> GetStatsAsync();
}
