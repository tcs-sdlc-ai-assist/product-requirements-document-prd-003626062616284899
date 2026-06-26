using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/programs")]
[Authorize]
public class ProgramsController(IProgramService programService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<ProgramResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? search = null)
    {
        var result = await programService.GetAllAsync(page, pageSize, search);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProgramResponse>> GetById(int id)
    {
        var program = await programService.GetByIdAsync(id);

        if (program is null)
        {
            return NotFound(new ErrorResponse(404, "Program not found"));
        }

        return Ok(program);
    }

    [HttpPost]
    public async Task<ActionResult<ProgramResponse>> Create([FromBody] CreateProgramRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var program = await programService.CreateAsync(request, userId);
        return CreatedAtAction(nameof(GetById), new { id = program.Id }, program);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProgramResponse>> Update(int id, [FromBody] UpdateProgramRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var program = await programService.UpdateAsync(id, request, userId);

        if (program is null)
        {
            return NotFound(new ErrorResponse(404, "Program not found"));
        }

        return Ok(program);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        var deleted = await programService.DeleteAsync(id, userId);

        if (!deleted)
        {
            return NotFound(new ErrorResponse(404, "Program not found"));
        }

        return NoContent();
    }
}
