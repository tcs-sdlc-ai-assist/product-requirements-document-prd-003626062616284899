using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/policies")]
[Authorize]
public class PoliciesController(IPolicyService policyService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<PolicyResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] int? programId = null,
        [FromQuery] string? search = null)
    {
        var result = await policyService.GetAllAsync(page, pageSize, programId, search);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PolicyResponse>> GetById(int id)
    {
        var policy = await policyService.GetByIdAsync(id);

        if (policy is null)
        {
            return NotFound(new ErrorResponse(404, "Policy not found"));
        }

        return Ok(policy);
    }

    [HttpPost]
    public async Task<ActionResult<PolicyResponse>> Create([FromBody] CreatePolicyRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var policy = await policyService.CreateAsync(request, userId);
        return CreatedAtAction(nameof(GetById), new { id = policy.Id }, policy);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<PolicyResponse>> Update(int id, [FromBody] UpdatePolicyRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var policy = await policyService.UpdateAsync(id, request, userId);

        if (policy is null)
        {
            return NotFound(new ErrorResponse(404, "Policy not found"));
        }

        return Ok(policy);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var deleted = await policyService.DeleteAsync(id, userId);

        if (!deleted)
        {
            return NotFound(new ErrorResponse(404, "Policy not found"));
        }

        return NoContent();
    }

    [HttpGet("{id:int}/versions")]
    public async Task<ActionResult<List<PolicyVersionResponse>>> GetVersions(int id)
    {
        var policy = await policyService.GetByIdAsync(id);

        if (policy is null)
        {
            return NotFound(new ErrorResponse(404, "Policy not found"));
        }

        var versions = await policyService.GetVersionsAsync(id);
        return Ok(versions);
    }
}
