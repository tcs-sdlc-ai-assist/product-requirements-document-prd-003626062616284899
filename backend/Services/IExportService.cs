using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface IExportService
{
    Task<byte[]> ExportAsync(ExportRequest request, string userId);
}
