using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/auditlogs")]
[Authorize]
public class AuditLogsController(IAuditLogService auditLogService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<AuditLogResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? entity = null)
    {
        var result = await auditLogService.ListLogsAsync(page, pageSize, entity);
        return Ok(result);
    }
}
