namespace ComplianceEvidenceApi.Dtos;

public record AuditLogResponse(
    int Id,
    string Entity,
    string EntityId,
    string Action,
    DateTime Timestamp,
    string UserId,
    string? Details);
