using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ComplianceEvidenceApi.Models;

public class PolicyVersion
{
    [Key]
    public int Id { get; set; }

    public int PolicyId { get; set; }

    [ForeignKey(nameof(PolicyId))]
    public virtual Policy? Policy { get; set; }

    public int Version { get; set; }

    [Required]
    public required string Content { get; set; }

    [Required]
    public required string CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
