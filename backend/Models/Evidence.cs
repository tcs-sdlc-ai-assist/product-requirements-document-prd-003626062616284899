using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ComplianceEvidenceApi.Models;

public class Evidence
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(500)]
    public required string EvidenceKey { get; set; }

    public int ProgramId { get; set; }

    [ForeignKey(nameof(ProgramId))]
    public virtual Program? Program { get; set; }

    public int PolicyId { get; set; }

    [ForeignKey(nameof(PolicyId))]
    public virtual Policy? Policy { get; set; }

    public string Fields { get; set; } = string.Empty;

    [Required]
    public required string UploadedBy { get; set; }

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

    public bool Validated { get; set; } = false;

    [Precision(18, 2)]
    public decimal? ValidationScore { get; set; }

    public int? ExceptionId { get; set; }

    [ForeignKey(nameof(ExceptionId))]
    public virtual ExceptionRecord? Exception { get; set; }
}
