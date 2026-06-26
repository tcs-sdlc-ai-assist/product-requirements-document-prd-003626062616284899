using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IDashboardService
{
    Task<DashboardMetricsResponse> GetMetricsAsync();
    Task<BacklogResponse> GetBacklogAsync();
}
