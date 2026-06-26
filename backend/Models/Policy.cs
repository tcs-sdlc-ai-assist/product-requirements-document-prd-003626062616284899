using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ComplianceEvidenceApi.Models;

public class Policy
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public required string Name { get; set; }

    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    public int ProgramId { get; set; }

    [ForeignKey(nameof(ProgramId))]
    public virtual Program? Program { get; set; }

    [Required]
    public required string CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public string? UpdatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public bool IsDeleted { get; set; } = false;

    public virtual ICollection<PolicyVersion> Versions { get; set; } = new List<PolicyVersion>();
}
