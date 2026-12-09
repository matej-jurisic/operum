namespace Operum.Model.DTOs.Admin.Requests
{
    public class AdminListQueryDto
    {
        public string? Search { get; set; }
        public string? Filter { get; set; }
        public string? Sort { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 25;
    }
}
