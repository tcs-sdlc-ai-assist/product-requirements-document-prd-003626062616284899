using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IProgramService
{
    Task<PagedResponse<ProgramResponse>> GetAllAsync(int page, int pageSize, string? search = null);
    Task<ProgramResponse?> GetByIdAsync(int id);
    Task<ProgramResponse> CreateAsync(CreateProgramRequest request, string userId);
    Task<ProgramResponse?> UpdateAsync(int id, UpdateProgramRequest request, string userId);
    Task<bool> DeleteAsync(int id, string userId);
}
