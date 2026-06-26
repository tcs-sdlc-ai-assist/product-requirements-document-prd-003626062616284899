using ComplianceEvidenceApi.Dtos;

namespace ComplianceEvidenceApi.Services;

public interface INotificationService
{
    Task<PagedResponse<AlertResponse>> GetAlertsAsync(int userId, int page, int pageSize);
    Task MarkAsReadAsync(List<int> alertIds, int userId);
    Task CreateAlertAsync(int userId, string type, string message, int? relatedEntityId = null);
}
