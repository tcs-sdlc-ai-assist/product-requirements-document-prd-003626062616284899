using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext context)
    {
        if (context.Users.Any())
        {
            return;
        }

        var adminUser = new AppUser
        {
            Email = "admin@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
            Role = "Admin",
            FullName = "System Admin",
            CreatedAt = DateTime.UtcNow
        };

        var managerUser = new AppUser
        {
            Email = "manager@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Manager123!"),
            Role = "ComplianceManager",
            FullName = "Compliance Manager",
            CreatedAt = DateTime.UtcNow
        };

        context.Users.AddRange(adminUser, managerUser);
        await context.SaveChangesAsync();

        var program = new Models.Program
        {
            Name = "SOX Compliance Program",
            Description = "SOX compliance program for regulatory requirements",
            CreatedBy = adminUser.Id.ToString(),
            CreatedAt = DateTime.UtcNow
        };

        context.Programs.Add(program);
        await context.SaveChangesAsync();

        var policy = new Policy
        {
            Name = "Data Retention Policy",
            Description = "Policy governing data retention requirements",
            ProgramId = program.Id,
            CreatedBy = adminUser.Id.ToString(),
            CreatedAt = DateTime.UtcNow
        };

        context.Policies.Add(policy);
        await context.SaveChangesAsync();

        var policyVersion = new PolicyVersion
        {
            PolicyId = policy.Id,
            Version = 1,
            Content = "Initial version of the Data Retention Policy.",
            CreatedBy = adminUser.Id.ToString(),
            CreatedAt = DateTime.UtcNow
        };

        context.PolicyVersions.Add(policyVersion);
        await context.SaveChangesAsync();
    }
}
