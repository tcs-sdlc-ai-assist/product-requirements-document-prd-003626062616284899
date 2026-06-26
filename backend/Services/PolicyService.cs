using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class PolicyService(AppDbContext context, IAuditLogService auditLogService) : IPolicyService
{
    public async Task<PagedResponse<PolicyResponse>> GetAllAsync(int page, int pageSize, int? programId = null, string? search = null)
    {
        var query = context.Policies
            .AsNoTracking()
            .Include(p => p.Program)
            .Where(p => !p.IsDeleted);

        if (programId.HasValue)
        {
            query = query.Where(p => p.ProgramId == programId.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(p => p.Name.Contains(search) || p.Description.Contains(search));
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PolicyResponse(
                p.Id,
                p.Name,
                p.Description,
                p.ProgramId,
                p.Program != null ? p.Program.Name : null,
                p.CreatedBy,
                p.CreatedAt,
                p.UpdatedBy,
                p.UpdatedAt,
                p.Versions.Any() ? p.Versions.Max(v => v.Version) : null))
            .ToListAsync();

        return new PagedResponse<PolicyResponse>(items, total, page, pageSize);
    }

    public async Task<PolicyResponse?> GetByIdAsync(int id)
    {
        var policy = await context.Policies
            .AsNoTracking()
            .Include(p => p.Program)
            .Include(p => p.Versions)
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (policy is null)
        {
            return null;
        }

        var currentVersion = policy.Versions.Any()
            ? policy.Versions.Max(v => v.Version)
            : (int?)null;

        return new PolicyResponse(
            policy.Id,
            policy.Name,
            policy.Description,
            policy.ProgramId,
            policy.Program?.Name,
            policy.CreatedBy,
            policy.CreatedAt,
            policy.UpdatedBy,
            policy.UpdatedAt,
            currentVersion);
    }

    public async Task<PolicyResponse> CreateAsync(CreatePolicyRequest request, string userId)
    {
        var policy = new Policy
        {
            Name = request.Name,
            Description = request.Description ?? string.Empty,
            ProgramId = request.ProgramId,
            CreatedBy = userId,
            CreatedAt = DateTime.UtcNow
        };

        context.Policies.Add(policy);
        await context.SaveChangesAsync();

        var version = new PolicyVersion
        {
            PolicyId = policy.Id,
            Version = 1,
            Content = request.Content,
            CreatedBy = userId,
            CreatedAt = DateTime.UtcNow
        };

        context.PolicyVersions.Add(version);
        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Policy", policy.Id.ToString(), "Created", userId);

        var program = await context.Programs
            .AsNoTracking()
            .Where(pr => pr.Id == policy.ProgramId)
            .FirstOrDefaultAsync();

        return new PolicyResponse(
            policy.Id,
            policy.Name,
            policy.Description,
            policy.ProgramId,
            program?.Name,
            policy.CreatedBy,
            policy.CreatedAt,
            policy.UpdatedBy,
            policy.UpdatedAt,
            1);
    }

    public async Task<PolicyResponse?> UpdateAsync(int id, UpdatePolicyRequest request, string userId)
    {
        var policy = await context.Policies
            .Include(p => p.Versions)
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (policy is null)
        {
            return null;
        }

        policy.Name = request.Name;
        policy.Description = request.Description ?? string.Empty;
        policy.UpdatedBy = userId;
        policy.UpdatedAt = DateTime.UtcNow;

        var nextVersion = policy.Versions.Any()
            ? policy.Versions.Max(v => v.Version) + 1
            : 1;

        var version = new PolicyVersion
        {
            PolicyId = policy.Id,
            Version = nextVersion,
            Content = request.Content,
            CreatedBy = userId,
            CreatedAt = DateTime.UtcNow
        };

        context.PolicyVersions.Add(version);
        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Policy", policy.Id.ToString(), "Updated", userId);

        var program = await context.Programs
            .AsNoTracking()
            .Where(pr => pr.Id == policy.ProgramId)
            .FirstOrDefaultAsync();

        return new PolicyResponse(
            policy.Id,
            policy.Name,
            policy.Description,
            policy.ProgramId,
            program?.Name,
            policy.CreatedBy,
            policy.CreatedAt,
            policy.UpdatedBy,
            policy.UpdatedAt,
            nextVersion);
    }

    public async Task<bool> DeleteAsync(int id, string userId)
    {
        var policy = await context.Policies
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (policy is null)
        {
            return false;
        }

        policy.IsDeleted = true;
        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Policy", policy.Id.ToString(), "Deleted", userId);

        return true;
    }

    public async Task<List<PolicyVersionResponse>> GetVersionsAsync(int policyId)
    {
        var versions = await context.PolicyVersions
            .AsNoTracking()
            .Where(v => v.PolicyId == policyId)
            .OrderByDescending(v => v.Version)
            .Select(v => new PolicyVersionResponse(
                v.Id,
                v.Version,
                v.Content,
                v.CreatedBy,
                v.CreatedAt))
            .ToListAsync();

        return versions;
    }
}
