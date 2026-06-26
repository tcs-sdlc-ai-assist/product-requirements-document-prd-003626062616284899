namespace ComplianceEvidenceApi.Dtos;

public record DashboardMetricsResponse(
    decimal ComplianceRate,
    int TotalEvidence,
    int ValidatedEvidence,
    int PendingExceptions,
    int SLABreaches,
    List<ExceptionTrendItem> ExceptionTrends);

public record ExceptionTrendItem(
    string Month,
    int Count);

public record BacklogItemResponse(
    int Id,
    string? EvidenceKey,
    string ExceptionType,
    string Status,
    DateTime CreatedAt,
    DateTime SLADeadline,
    bool IsOverdue);

public record BacklogResponse(
    List<BacklogItemResponse> Items,
    int Total);
