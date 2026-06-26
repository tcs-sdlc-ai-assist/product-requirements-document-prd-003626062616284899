using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IValidationService
{
    Task<EvidenceValidateResponse> ValidateAsync(List<int> evidenceIds, string userId);
}
