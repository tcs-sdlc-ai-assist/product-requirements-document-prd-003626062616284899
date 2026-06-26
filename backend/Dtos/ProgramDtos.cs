using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record CreateProgramRequest(
    [Required, MaxLength(200)] string Name,
    string? Description,
    DateTime? StartDate,
    DateTime? EndDate);

public record UpdateProgramRequest(
    [Required, MaxLength(200)] string Name,
    string? Description,
    DateTime? StartDate,
    DateTime? EndDate);

public record ProgramResponse(
    int Id,
    string Name,
    string? Description,
    DateTime? StartDate,
    DateTime? EndDate,
    string CreatedBy,
    DateTime CreatedAt,
    string? UpdatedBy,
    DateTime? UpdatedAt);
