using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ComplianceEvidenceApi.Models;

public enum ExceptionStatus
{
    Pending,
    Approved,
    Overridden,
    Rejected
}

public class ExceptionRecord
{
    [Key]
    public int Id { get; set; }

    public int EvidenceId { get; set; }

    [ForeignKey(nameof(EvidenceId))]
    public virtual Evidence? Evidence { get; set; }

    [Required]
    [MaxLength(100)]
    public required string ExceptionType { get; set; }

    public ExceptionStatus Status { get; set; } = ExceptionStatus.Pending;

    public string? ReviewerId { get; set; }

    public string? Justification { get; set; }

    public string? Reason { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ResolvedAt { get; set; }

    public DateTime SLADeadline { get; set; }
}
