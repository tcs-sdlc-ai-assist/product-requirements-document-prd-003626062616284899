using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class ValidationService(AppDbContext context, IAuditLogService auditLogService) : IValidationService
{
    public async Task<EvidenceValidateResponse> ValidateAsync(List<int> evidenceIds, string userId)
    {
        var validatedCount = 0;
        var exceptionsCreated = 0;

        foreach (var evidenceId in evidenceIds)
        {
            var evidence = await context.Evidences
                .FirstOrDefaultAsync(e => e.Id == evidenceId);

            if (evidence is null)
            {
                continue;
            }

            // Simulate AI validation with a random score 0-100
            var score = Random.Shared.Next(0, 101);

            evidence.Validated = true;
            evidence.ValidationScore = score;

            // If score < 70, create an ExceptionRecord
            if (score < 70)
            {
                var exceptionRecord = new ExceptionRecord
                {
                    EvidenceId = evidence.Id,
                    ExceptionType = "LowConfidence",
                    Status = ExceptionStatus.Pending,
                    SLADeadline = DateTime.UtcNow.AddHours(48),
                    CreatedAt = DateTime.UtcNow
                };

                context.ExceptionRecords.Add(exceptionRecord);
                await context.SaveChangesAsync();

                evidence.ExceptionId = exceptionRecord.Id;
                exceptionsCreated++;
            }

            await context.SaveChangesAsync();
            validatedCount++;

            await auditLogService.LogChangeAsync(
                "Evidence",
                evidence.Id.ToString(),
                "Validated",
                userId,
                $"Score: {score}, Exception: {(score < 70 ? "Yes" : "No")}");
        }

        return new EvidenceValidateResponse(validatedCount, exceptionsCreated);
    }
}
