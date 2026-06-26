using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/exceptions")]
[Authorize]
public class ExceptionsController(IExceptionService exceptionService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<ExceptionResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? status = null)
    {
        var result = await exceptionService.ListAsync(page, pageSize, status);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ExceptionResponse>> GetById(int id)
    {
        var exception = await exceptionService.GetByIdAsync(id);

        if (exception is null)
        {
            return NotFound(new ErrorResponse(404, "Exception not found"));
        }

        return Ok(exception);
    }

    [HttpPut("{id:int}/approve")]
    public async Task<ActionResult<ExceptionResponse>> Approve(int id)
    {
        var existing = await exceptionService.GetByIdAsync(id);

        if (existing is null)
        {
            return NotFound(new ErrorResponse(404, "Exception not found"));
        }

        if (!string.Equals(existing.Status, "Pending", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new ErrorResponse(400, "Exception is not in Pending status"));
        }

        var reviewerId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var result = await exceptionService.ApproveAsync(id, reviewerId);

        return Ok(result);
    }

    [HttpPut("{id:int}/override")]
    public async Task<ActionResult<ExceptionResponse>> Override(int id, [FromBody] OverrideExceptionRequest request)
    {
        var existing = await exceptionService.GetByIdAsync(id);

        if (existing is null)
        {
            return NotFound(new ErrorResponse(404, "Exception not found"));
        }

        if (!string.Equals(existing.Status, "Pending", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new ErrorResponse(400, "Exception is not in Pending status"));
        }

        var reviewerId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var result = await exceptionService.OverrideAsync(id, request.Justification, reviewerId);

        return Ok(result);
    }

    [HttpPut("{id:int}/reject")]
    public async Task<ActionResult<ExceptionResponse>> Reject(int id, [FromBody] RejectExceptionRequest request)
    {
        var existing = await exceptionService.GetByIdAsync(id);

        if (existing is null)
        {
            return NotFound(new ErrorResponse(404, "Exception not found"));
        }

        if (!string.Equals(existing.Status, "Pending", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new ErrorResponse(400, "Exception is not in Pending status"));
        }

        var reviewerId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var result = await exceptionService.RejectAsync(id, request.Reason, reviewerId);

        return Ok(result);
    }
}
