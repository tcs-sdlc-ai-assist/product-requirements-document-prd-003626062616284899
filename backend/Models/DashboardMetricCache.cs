using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Models;

public class DashboardMetricCache
{
    [Key]
    public int Id { get; set; }

    public int UserId { get; set; }

    [Required]
    public required string Role { get; set; }

    [Required]
    public required string MetricsJson { get; set; }

    public DateTime CachedAt { get; set; } = DateTime.UtcNow;

    public int TtlSeconds { get; set; } = 300;
}
