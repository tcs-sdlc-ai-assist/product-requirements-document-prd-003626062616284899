using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Models;

public class AuditLog
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(100)]
    public required string Entity { get; set; }

    [Required]
    public required string EntityId { get; set; }

    [Required]
    [MaxLength(100)]
    public required string Action { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    [Required]
    public required string UserId { get; set; }

    public string? Details { get; set; }
}
