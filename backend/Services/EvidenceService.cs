using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class EvidenceService(AppDbContext context, IAuditLogService auditLogService, IValidationService validationService) : IEvidenceService
{
    public async Task<EvidenceUploadResponse> UploadAsync(EvidenceUploadRequest request, string userId)
    {
        var lines = request.CsvData
            .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        if (lines.Length < 2)
        {
            return new EvidenceUploadResponse(0, 0, new List<int>());
        }

        var headers = lines[0].Split(',').Select(h => h.Trim()).ToArray();
        var uploadedIds = new List<int>();
        var duplicates = 0;

        for (var i = 1; i < lines.Length; i++)
        {
            var values = lines[i].Split(',').Select(v => v.Trim()).ToArray();
            if (values.Length == 0 || string.IsNullOrWhiteSpace(values[0]))
            {
                continue;
            }

            var evidenceKey = values[0];

            // Deduplicate by checking existing records with same EvidenceKey + ProgramId + PolicyId
            var exists = await context.Evidences
                .AsNoTracking()
                .AnyAsync(e => e.EvidenceKey == evidenceKey
                    && e.ProgramId == request.ProgramId
                    && e.PolicyId == request.PolicyId);

            if (exists)
            {
                duplicates++;
                continue;
            }

            // Build a dictionary of header -> value for JSON serialization
            var fieldsDict = new Dictionary<string, string>();
            for (var j = 0; j < headers.Length; j++)
            {
                fieldsDict[headers[j]] = j < values.Length ? values[j] : string.Empty;
            }

            var evidence = new Evidence
            {
                EvidenceKey = evidenceKey,
                ProgramId = request.ProgramId,
                PolicyId = request.PolicyId,
                Fields = JsonSerializer.Serialize(fieldsDict),
                UploadedBy = userId,
                UploadedAt = DateTime.UtcNow,
                Validated = false
            };

            context.Evidences.Add(evidence);
            await context.SaveChangesAsync();

            uploadedIds.Add(evidence.Id);
        }

        await auditLogService.LogChangeAsync(
            "Evidence",
            string.Join(",", uploadedIds),
            "Uploaded",
            userId,
            $"Uploaded {uploadedIds.Count} records, {duplicates} duplicates skipped");

        return new EvidenceUploadResponse(uploadedIds.Count, duplicates, uploadedIds);
    }

    public async Task<EvidenceValidateResponse> ValidateAsync(EvidenceValidateRequest request, string userId)
    {
        return await validationService.ValidateAsync(request.EvidenceIds, userId);
    }

    public async Task<PagedResponse<EvidenceResponse>> ListAsync(int page, int pageSize, int? programId = null, int? policyId = null, bool? validated = null)
    {
        var query = context.Evidences.AsNoTracking().AsQueryable();

        if (programId.HasValue)
        {
            query = query.Where(e => e.ProgramId == programId.Value);
        }

        if (policyId.HasValue)
        {
            query = query.Where(e => e.PolicyId == policyId.Value);
        }

        if (validated.HasValue)
        {
            query = query.Where(e => e.Validated == validated.Value);
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(e => e.UploadedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new EvidenceResponse(
                e.Id,
                e.EvidenceKey,
                e.ProgramId,
                e.PolicyId,
                e.Fields,
                e.UploadedBy,
                e.UploadedAt,
                e.Validated,
                e.ValidationScore,
                e.ExceptionId))
            .ToListAsync();

        return new PagedResponse<EvidenceResponse>(items, total, page, pageSize);
    }

    public async Task<EvidenceResponse?> GetByIdAsync(int id)
    {
        var evidence = await context.Evidences
            .AsNoTracking()
            .Where(e => e.Id == id)
            .FirstOrDefaultAsync();

        if (evidence is null)
        {
            return null;
        }

        return new EvidenceResponse(
            evidence.Id,
            evidence.EvidenceKey,
            evidence.ProgramId,
            evidence.PolicyId,
            evidence.Fields,
            evidence.UploadedBy,
            evidence.UploadedAt,
            evidence.Validated,
            evidence.ValidationScore,
            evidence.ExceptionId);
    }

    public async Task<(int Total, int Validated)> GetStatsAsync()
    {
        var total = await context.Evidences.AsNoTracking().CountAsync();
        var validated = await context.Evidences.AsNoTracking().CountAsync(e => e.Validated);

        return (total, validated);
    }
}
