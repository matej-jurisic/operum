using FluentValidation;
using Operum.Model.Constants;

namespace Operum.Model.DTOs.Dashboard.Requests
{
    // Puts an item on, or takes it off, one layout without touching the others.
    public class SetDashboardItemVisibilityDto
    {
        public string Variant { get; set; } = string.Empty;
        public bool Visible { get; set; }
    }

    public class SetDashboardItemVisibilityDtoValidator : AbstractValidator<SetDashboardItemVisibilityDto>
    {
        public SetDashboardItemVisibilityDtoValidator()
        {
            RuleFor(x => x.Variant)
                .Must(DashboardLayoutVariants.IsValid).WithMessage(x => Messages.Invalid("layout variant"));
        }
    }
}
