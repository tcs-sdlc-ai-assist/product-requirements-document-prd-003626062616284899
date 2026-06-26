using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ComplianceEvidenceApi.Models;

public class Alert
{
    [Key]
    public int Id { get; set; }

    public int UserId { get; set; }

    [ForeignKey(nameof(UserId))]
    public virtual AppUser? User { get; set; }

    [Required]
    [MaxLength(100)]
    public required string Type { get; set; }

    [Required]
    [MaxLength(1000)]
    public required string Message { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public bool IsRead { get; set; } = false;

    public int? RelatedEntityId { get; set; }
}
