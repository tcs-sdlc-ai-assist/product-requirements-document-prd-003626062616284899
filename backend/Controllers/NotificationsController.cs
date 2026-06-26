using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/notifications")]
[Authorize]
public class NotificationsController(INotificationService notificationService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResponse<AlertResponse>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0";

        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new ErrorResponse(401, "Invalid user identity"));
        }

        var result = await notificationService.GetAlertsAsync(userId, page, pageSize);
        return Ok(result);
    }

    [HttpPost("read")]
    public async Task<IActionResult> MarkAsRead([FromBody] MarkAlertsReadRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0";

        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new ErrorResponse(401, "Invalid user identity"));
        }

        await notificationService.MarkAsReadAsync(request.AlertIds, userId);
        return NoContent();
    }
}
