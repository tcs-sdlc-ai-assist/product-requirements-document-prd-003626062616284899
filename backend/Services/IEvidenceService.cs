using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IEvidenceService
{
    Task<EvidenceUploadResponse> UploadAsync(EvidenceUploadRequest request, string userId);
    Task<EvidenceValidateResponse> ValidateAsync(EvidenceValidateRequest request, string userId);
    Task<PagedResponse<EvidenceResponse>> ListAsync(int page, int pageSize, int? programId = null, int? policyId = null, bool? validated = null);
    Task<EvidenceResponse?> GetByIdAsync(int id);
    Task<(int Total, int Validated)> GetStatsAsync();
}
