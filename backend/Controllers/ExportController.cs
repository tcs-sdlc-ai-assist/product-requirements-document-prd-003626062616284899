using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/export")]
[Authorize]
public class ExportController(IExportService exportService) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Export([FromBody] ExportRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var bytes = await exportService.ExportAsync(request, userId);

        var format = request.Format.ToLowerInvariant();
        var contentType = format == "csv" ? "text/csv" : "application/json";
        var fileName = $"{request.Entity.ToLowerInvariant()}_export.{format}";

        return File(bytes, contentType, fileName);
    }
}
