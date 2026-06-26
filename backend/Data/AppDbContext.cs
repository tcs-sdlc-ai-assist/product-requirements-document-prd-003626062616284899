using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users { get; set; }
    public DbSet<Models.Program> Programs { get; set; }
    public DbSet<Policy> Policies { get; set; }
    public DbSet<PolicyVersion> PolicyVersions { get; set; }
    public DbSet<Evidence> Evidences { get; set; }
    public DbSet<ExceptionRecord> ExceptionRecords { get; set; }
    public DbSet<AuditLog> AuditLogs { get; set; }
    public DbSet<Alert> Alerts { get; set; }
    public DbSet<DashboardMetricCache> DashboardMetricCaches { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Unique index on AppUser.Email
        modelBuilder.Entity<AppUser>()
            .HasIndex(u => u.Email)
            .IsUnique();

        // Unique index on Program.Name
        modelBuilder.Entity<Models.Program>()
            .HasIndex(p => p.Name)
            .IsUnique();

        // Composite unique index on Evidence (EvidenceKey, ProgramId, PolicyId)
        modelBuilder.Entity<Evidence>()
            .HasIndex(e => new { e.EvidenceKey, e.ProgramId, e.PolicyId })
            .IsUnique();

        // Composite unique index on PolicyVersion (PolicyId, Version)
        modelBuilder.Entity<PolicyVersion>()
            .HasIndex(pv => new { pv.PolicyId, pv.Version })
            .IsUnique();

        // Store ExceptionRecord.Status as string
        modelBuilder.Entity<ExceptionRecord>()
            .Property(er => er.Status)
            .HasConversion<string>();

        // Decimal precision for Evidence.ValidationScore
        modelBuilder.Entity<Evidence>()
            .Property(e => e.ValidationScore)
            .HasPrecision(18, 2);

        // Set all FK DeleteBehavior to Restrict
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var fk in entityType.GetForeignKeys())
            {
                fk.DeleteBehavior = DeleteBehavior.Restrict;
            }
        }
    }
}
