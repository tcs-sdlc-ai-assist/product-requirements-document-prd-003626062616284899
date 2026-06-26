using System.Text;
using System.Text.Json;
using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public class ExportService(
    IProgramService programService,
    IPolicyService policyService,
    IEvidenceService evidenceService,
    IExceptionService exceptionService,
    IAuditLogService auditLogService) : IExportService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public async Task<byte[]> ExportAsync(ExportRequest request, string userId)
    {
        var entity = request.Entity.ToLowerInvariant();
        var format = request.Format.ToLowerInvariant();

        object items = entity switch
        {
            "programs" => (await programService.GetAllAsync(1, 10000)).Items,
            "policies" => (await policyService.GetAllAsync(1, 10000)).Items,
            "evidence" => (await evidenceService.ListAsync(1, 10000)).Items,
            "exceptions" => (await exceptionService.ListAsync(1, 10000)).Items,
            "auditlogs" => (await auditLogService.ListLogsAsync(1, 10000)).Items,
            _ => throw new ArgumentException($"Unsupported export entity: {request.Entity}")
        };

        var bytes = format switch
        {
            "csv" => GenerateCsv(entity, items),
            "json" => GenerateJson(items),
            _ => throw new ArgumentException($"Unsupported export format: {request.Format}")
        };

        await auditLogService.LogChangeAsync(
            "Export",
            entity,
            $"Exported {entity} as {format}",
            userId);

        return bytes;
    }

    private static byte[] GenerateJson(object items)
    {
        var json = JsonSerializer.Serialize(items, JsonOptions);
        return Encoding.UTF8.GetBytes(json);
    }

    private static byte[] GenerateCsv(string entity, object items)
    {
        var sb = new StringBuilder();

        switch (entity)
        {
            case "programs":
                WriteProgramsCsv(sb, (List<ProgramResponse>)items);
                break;
            case "policies":
                WritePoliciesCsv(sb, (List<PolicyResponse>)items);
                break;
            case "evidence":
                WriteEvidenceCsv(sb, (List<EvidenceResponse>)items);
                break;
            case "exceptions":
                WriteExceptionsCsv(sb, (List<ExceptionResponse>)items);
                break;
            case "auditlogs":
                WriteAuditLogsCsv(sb, (List<AuditLogResponse>)items);
                break;
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }

    private static void WriteProgramsCsv(StringBuilder sb, List<ProgramResponse> items)
    {
        sb.AppendLine("Id,Name,Description,StartDate,EndDate,CreatedBy,CreatedAt,UpdatedBy,UpdatedAt");
        foreach (var p in items)
        {
            sb.AppendLine(string.Join(",",
                Escape(p.Id),
                Escape(p.Name),
                Escape(p.Description),
                Escape(p.StartDate),
                Escape(p.EndDate),
                Escape(p.CreatedBy),
                Escape(p.CreatedAt),
                Escape(p.UpdatedBy),
                Escape(p.UpdatedAt)));
        }
    }

    private static void WritePoliciesCsv(StringBuilder sb, List<PolicyResponse> items)
    {
        sb.AppendLine("Id,Name,Description,ProgramId,ProgramName,CreatedBy,CreatedAt,UpdatedBy,UpdatedAt,CurrentVersion");
        foreach (var p in items)
        {
            sb.AppendLine(string.Join(",",
                Escape(p.Id),
                Escape(p.Name),
                Escape(p.Description),
                Escape(p.ProgramId),
                Escape(p.ProgramName),
                Escape(p.CreatedBy),
                Escape(p.CreatedAt),
                Escape(p.UpdatedBy),
                Escape(p.UpdatedAt),
                Escape(p.CurrentVersion)));
        }
    }

    private static void WriteEvidenceCsv(StringBuilder sb, List<EvidenceResponse> items)
    {
        sb.AppendLine("Id,EvidenceKey,ProgramId,PolicyId,Fields,UploadedBy,UploadedAt,Validated,ValidationScore,ExceptionId");
        foreach (var e in items)
        {
            sb.AppendLine(string.Join(",",
                Escape(e.Id),
                Escape(e.EvidenceKey),
                Escape(e.ProgramId),
                Escape(e.PolicyId),
                Escape(e.Fields),
                Escape(e.UploadedBy),
                Escape(e.UploadedAt),
                Escape(e.Validated),
                Escape(e.ValidationScore),
                Escape(e.ExceptionId)));
        }
    }

    private static void WriteExceptionsCsv(StringBuilder sb, List<ExceptionResponse> items)
    {
        sb.AppendLine("Id,EvidenceId,EvidenceKey,ExceptionType,Status,ReviewerId,Justification,Reason,CreatedAt,ResolvedAt,SLADeadline,IsOverdue");
        foreach (var ex in items)
        {
            sb.AppendLine(string.Join(",",
                Escape(ex.Id),
                Escape(ex.EvidenceId),
                Escape(ex.EvidenceKey),
                Escape(ex.ExceptionType),
                Escape(ex.Status),
                Escape(ex.ReviewerId),
                Escape(ex.Justification),
                Escape(ex.Reason),
                Escape(ex.CreatedAt),
                Escape(ex.ResolvedAt),
                Escape(ex.SLADeadline),
                Escape(ex.IsOverdue)));
        }
    }

    private static void WriteAuditLogsCsv(StringBuilder sb, List<AuditLogResponse> items)
    {
        sb.AppendLine("Id,Entity,EntityId,Action,Timestamp,UserId,Details");
        foreach (var a in items)
        {
            sb.AppendLine(string.Join(",",
                Escape(a.Id),
                Escape(a.Entity),
                Escape(a.EntityId),
                Escape(a.Action),
                Escape(a.Timestamp),
                Escape(a.UserId),
                Escape(a.Details)));
        }
    }

    private static string Escape(object? value)
    {
        if (value is null)
        {
            return string.Empty;
        }

        var str = value.ToString() ?? string.Empty;

        if (str.Contains(',') || str.Contains('"') || str.Contains('\n'))
        {
            return $"\"{str.Replace("\"", "\"\"")}\"";
        }

        return str;
    }
}
