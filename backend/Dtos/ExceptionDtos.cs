using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record ExceptionResponse(
    int Id,
    int EvidenceId,
    string? EvidenceKey,
    string ExceptionType,
    string Status,
    string? ReviewerId,
    string? Justification,
    string? Reason,
    DateTime CreatedAt,
    DateTime? ResolvedAt,
    DateTime SLADeadline,
    bool IsOverdue);

public record OverrideExceptionRequest(
    [Required] string Justification);

public record RejectExceptionRequest(
    [Required] string Reason);
