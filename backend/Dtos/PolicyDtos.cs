using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record CreatePolicyRequest(
    [Required] string Name,
    string? Description,
    int ProgramId,
    [Required] string Content);

public record UpdatePolicyRequest(
    [Required] string Name,
    string? Description,
    [Required] string Content);

public record PolicyResponse(
    int Id,
    string Name,
    string? Description,
    int ProgramId,
    string? ProgramName,
    string CreatedBy,
    DateTime CreatedAt,
    string? UpdatedBy,
    DateTime? UpdatedAt,
    int? CurrentVersion);

public record PolicyVersionResponse(
    int Id,
    int Version,
    string Content,
    string CreatedBy,
    DateTime CreatedAt);
