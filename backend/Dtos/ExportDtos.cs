using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Dtos;

public record ExportRequest(
    [Required] string Entity,
    [Required] string Format);
