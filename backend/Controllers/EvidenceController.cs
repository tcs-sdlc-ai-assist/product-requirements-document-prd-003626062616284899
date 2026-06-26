using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/evidence")]
[Authorize]
public class EvidenceController(IEvidenceService evidenceService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<EvidenceResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] int? programId = null,
        [FromQuery] int? policyId = null,
        [FromQuery] bool? validated = null)
    {
        var result = await evidenceService.ListAsync(page, pageSize, programId, policyId, validated);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EvidenceResponse>> GetById(int id)
    {
        var evidence = await evidenceService.GetByIdAsync(id);

        if (evidence is null)
        {
            return NotFound(new ErrorResponse(404, "Evidence not found"));
        }

        return Ok(evidence);
    }

    [HttpPost("upload")]
    public async Task<ActionResult<EvidenceUploadResponse>> Upload([FromBody] EvidenceUploadRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var result = await evidenceService.UploadAsync(request, userId);
        return Ok(result);
    }

    [HttpPost("validate")]
    public async Task<ActionResult<EvidenceValidateResponse>> Validate([FromBody] EvidenceValidateRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var result = await evidenceService.ValidateAsync(request, userId);
        return Ok(result);
    }
}
