using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public interface ITokenService
{
    string GenerateToken(AppUser user);
}
