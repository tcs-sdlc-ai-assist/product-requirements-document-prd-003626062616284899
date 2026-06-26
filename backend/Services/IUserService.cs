using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public interface IUserService
{
    Task<AppUser?> ValidateCredentialsAsync(string email, string password);
    Task<AppUser?> GetByIdAsync(int id);
}
