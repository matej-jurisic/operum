namespace Operum.Model.DTOs.Admin
{
    public class AdminUserDto
    {
        public string Id { get; set; } = string.Empty;
        public string? UserName { get; set; }
        public string? Email { get; set; }
        public string[] Roles { get; set; } = [];
        public bool MailConfirmed { get; set; }
        public DateTime? CreatedAt { get; set; }
        public DateTime? LastSeenAt { get; set; }
        public int TrackerCount { get; set; }
        public int EntryCount { get; set; }
    }
}
