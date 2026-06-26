using System.ComponentModel.DataAnnotations;

namespace ComplianceEvidenceApi.Models;

public class AppUser
{
    [Key]
    public int Id { get; set; }

    [Required]
    [EmailAddress]
    public required string Email { get; set; }

    [Required]
    public required string PasswordHash { get; set; }

    [Required]
    public required string Role { get; set; }

    [Required]
    public required string FullName { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
