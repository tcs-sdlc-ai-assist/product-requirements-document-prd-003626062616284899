using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/dashboard")]
[Authorize]
public class DashboardController(IDashboardService dashboardService) : ControllerBase
{
    [HttpGet("metrics")]
    public async Task<ActionResult<DashboardMetricsResponse>> GetMetrics()
    {
        var result = await dashboardService.GetMetricsAsync();
        return Ok(result);
    }

    [HttpGet("backlog")]
    public async Task<ActionResult<BacklogResponse>> GetBacklog()
    {
        var result = await dashboardService.GetBacklogAsync();
        return Ok(result);
    }
}
