using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;

namespace ComplianceEvidenceApi.Hubs;

public class NotificationHub(ILogger<NotificationHub> logger) : Hub
{
    public override async Task OnConnectedAsync()
    {
        logger.LogInformation("Client connected: {ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }
}
