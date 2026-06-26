using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using ComplianceEvidenceApi.Data;
using ComplianceEvidenceApi.Dtos;
using ComplianceEvidenceApi.Hubs;
using ComplianceEvidenceApi.Models;

namespace ComplianceEvidenceApi.Services;

public class NotificationService(AppDbContext context, IHubContext<NotificationHub> hubContext) : INotificationService
{
    public async Task<PagedResponse<AlertResponse>> GetAlertsAsync(int userId, int page, int pageSize)
    {
        var query = context.Alerts
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.CreatedAt);

        var total = await query.CountAsync();

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AlertResponse(
                a.Id,
                a.Type,
                a.Message,
                a.CreatedAt,
                a.IsRead,
                a.RelatedEntityId))
            .ToListAsync();

        return new PagedResponse<AlertResponse>(items, total, page, pageSize);
    }

    public async Task MarkAsReadAsync(List<int> alertIds, int userId)
    {
        var alerts = await context.Alerts
            .Where(a => alertIds.Contains(a.Id) && a.UserId == userId)
            .ToListAsync();

        foreach (var alert in alerts)
        {
            alert.IsRead = true;
        }

        await context.SaveChangesAsync();
    }

    public async Task CreateAlertAsync(int userId, string type, string message, int? relatedEntityId = null)
    {
        var alert = new Alert
        {
            UserId = userId,
            Type = type,
            Message = message,
            CreatedAt = DateTime.UtcNow,
            IsRead = false,
            RelatedEntityId = relatedEntityId
        };

        context.Alerts.Add(alert);
        await context.SaveChangesAsync();

        var alertResponse = new AlertResponse(
            alert.Id,
            alert.Type,
            alert.Message,
            alert.CreatedAt,
            alert.IsRead,
            alert.RelatedEntityId);

        await hubContext.Clients.User(userId.ToString())
            .SendAsync("ReceiveAlert", alertResponse);
    }
}
