using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public class ProgramService(AppDbContext context, IAuditLogService auditLogService) : IProgramService
{
    public async Task<PagedResponse<ProgramResponse>> GetAllAsync(int page, int pageSize, string? search = null)
    {
        var query = context.Programs
            .AsNoTracking()
            .Where(p => !p.IsDeleted);

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(p => p.Name.Contains(search));
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProgramResponse(
                p.Id,
                p.Name,
                p.Description,
                p.StartDate,
                p.EndDate,
                p.CreatedBy,
                p.CreatedAt,
                p.UpdatedBy,
                p.UpdatedAt))
            .ToListAsync();

        return new PagedResponse<ProgramResponse>(items, total, page, pageSize);
    }

    public async Task<ProgramResponse?> GetByIdAsync(int id)
    {
        var program = await context.Programs
            .AsNoTracking()
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (program is null)
        {
            return null;
        }

        return new ProgramResponse(
            program.Id,
            program.Name,
            program.Description,
            program.StartDate,
            program.EndDate,
            program.CreatedBy,
            program.CreatedAt,
            program.UpdatedBy,
            program.UpdatedAt);
    }

    public async Task<ProgramResponse> CreateAsync(CreateProgramRequest request, string userId)
    {
        var program = new Models.Program
        {
            Name = request.Name,
            Description = request.Description ?? string.Empty,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            CreatedBy = userId,
            CreatedAt = DateTime.UtcNow
        };

        context.Programs.Add(program);
        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Program", program.Id.ToString(), "Created", userId);

        return new ProgramResponse(
            program.Id,
            program.Name,
            program.Description,
            program.StartDate,
            program.EndDate,
            program.CreatedBy,
            program.CreatedAt,
            program.UpdatedBy,
            program.UpdatedAt);
    }

    public async Task<ProgramResponse?> UpdateAsync(int id, UpdateProgramRequest request, string userId)
    {
        var program = await context.Programs
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (program is null)
        {
            return null;
        }

        program.Name = request.Name;
        program.Description = request.Description ?? string.Empty;
        program.StartDate = request.StartDate;
        program.EndDate = request.EndDate;
        program.UpdatedBy = userId;
        program.UpdatedAt = DateTime.UtcNow;

        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Program", program.Id.ToString(), "Updated", userId);

        return new ProgramResponse(
            program.Id,
            program.Name,
            program.Description,
            program.StartDate,
            program.EndDate,
            program.CreatedBy,
            program.CreatedAt,
            program.UpdatedBy,
            program.UpdatedAt);
    }

    public async Task<bool> DeleteAsync(int id, string userId)
    {
        var program = await context.Programs
            .Where(p => p.Id == id && !p.IsDeleted)
            .FirstOrDefaultAsync();

        if (program is null)
        {
            return false;
        }

        program.IsDeleted = true;
        await context.SaveChangesAsync();

        await auditLogService.LogChangeAsync("Program", program.Id.ToString(), "Deleted", userId);

        return true;
    }
}
