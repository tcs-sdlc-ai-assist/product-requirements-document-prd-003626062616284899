using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record EvidenceUploadRequest(
    int ProgramId,
    int PolicyId,
    [Required] string CsvData);

public record EvidenceUploadResponse(
    int Uploaded,
    int Duplicates,
    List<int> EvidenceIds);

public record EvidenceValidateRequest(
    [Required] List<int> EvidenceIds);

public record EvidenceValidateResponse(
    int Validated,
    int ExceptionsCreated);

public record EvidenceResponse(
    int Id,
    string EvidenceKey,
    int ProgramId,
    int PolicyId,
    string? Fields,
    string UploadedBy,
    DateTime UploadedAt,
    bool Validated,
    decimal? ValidationScore,
    int? ExceptionId);
