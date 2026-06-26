using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IPolicyService
{
    Task<PagedResponse<PolicyResponse>> GetAllAsync(int page, int pageSize, int? programId = null, string? search = null);
    Task<PolicyResponse?> GetByIdAsync(int id);
    Task<PolicyResponse> CreateAsync(CreatePolicyRequest request, string userId);
    Task<PolicyResponse?> UpdateAsync(int id, UpdatePolicyRequest request, string userId);
    Task<bool> DeleteAsync(int id, string userId);
    Task<List<PolicyVersionResponse>> GetVersionsAsync(int policyId);
}
