using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record AlertResponse(
    int Id,
    string Type,
    string Message,
    DateTime CreatedAt,
    bool IsRead,
    int? RelatedEntityId);

public record MarkAlertsReadRequest(
    [Required] List<int> AlertIds);
