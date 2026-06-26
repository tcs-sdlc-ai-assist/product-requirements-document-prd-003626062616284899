using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Services;

namespace ComplianceEvidenceApi.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IUserService userService, ITokenService tokenService) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request)
    {
        var user = await userService.ValidateCredentialsAsync(request.Email, request.Password);

        if (user is null)
        {
            return Unauthorized(new ErrorResponse(401, "Invalid credentials"));
        }

        var token = tokenService.GenerateToken(user);

        return Ok(new LoginResponse(token));
    }
}
