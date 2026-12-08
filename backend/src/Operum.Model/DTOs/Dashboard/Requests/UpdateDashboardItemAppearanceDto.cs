using FluentValidation;
using Operum.Model.Constants;
using Operum.Model.Enums;

namespace Operum.Model.DTOs.Dashboard.Requests
{
    // Null leaves a property unchanged. Surface applies to Analytic/Entries, Pinned to
    // Filter/QuickAdd, Dividers to Container, AutoHeight to Note/Entries; setting one on any
    // other type is refused.
    public class UpdateDashboardItemAppearanceDto
    {
        public DashboardItemSurface? Surface { get; set; }
        public bool? Pinned { get; set; }
        public bool? Dividers { get; set; }
        public bool? AutoHeight { get; set; }
    }

    public class UpdateDashboardItemAppearanceDtoValidator : AbstractValidator<UpdateDashboardItemAppearanceDto>
    {
        public UpdateDashboardItemAppearanceDtoValidator()
        {
            RuleFor(x => x.Surface)
                .IsInEnum().WithMessage(x => Messages.Invalid("surface"))
                .When(x => x.Surface.HasValue);
        }
    }
}
