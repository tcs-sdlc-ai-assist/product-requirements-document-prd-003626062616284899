namespace ComplianceEvidenceApi.Dtos;

public record PagedResponse<T>(
    List<T> Items,
    int Total,
    int Page,
    int PageSize);

public record ErrorResponse(
    int Status,
    string Message);
