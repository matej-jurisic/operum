using Operum.Model.Constants;
using FluentValidation;

namespace Operum.Model.DTOs.Integrations.Requests
{
    public class ConnectIntegrationDto
    {
        public required string Provider { get; set; }

        /// <summary>
        /// API key or token. Verified with the provider before anything is stored, so a bad
        /// one is refused at the point it was typed rather than at the first sync.
        /// </summary>
        public string? Credential { get; set; }

        /// <summary>The user's own instance, for self-hosted providers.</summary>
        public string? BaseUrl { get; set; }
    }

    public class ConnectIntegrationDtoValidator : AbstractValidator<ConnectIntegrationDto>
    {
        public ConnectIntegrationDtoValidator()
        {
            RuleFor(x => x.Provider).NotEmpty();
            RuleFor(x => x.BaseUrl).MaximumLength(500);
            RuleFor(x => x.Credential).MaximumLength(500);
        }
    }

    public class SaveIntegrationTargetDto
    {
        public required string TrackerId { get; set; }
        public required string ResourceType { get; set; }

        /// <summary>"Pull" or "Push"; must be something the provider supports.</summary>
        public string? Mode { get; set; }

        public bool IsEnabled { get; set; } = true;
        public DateOnly? BackfillFrom { get; set; }
        public List<FieldMappingDto> Mappings { get; set; } = [];
        public List<FieldRuleDto> Rules { get; set; } = [];

        /// <summary>
        /// For a push provider that mints its own secret (Firefly III): the value copied from
        /// the provider. Optional here, the webhook URL is needed first to create the webhook
        /// there, so it is usually set afterward through the secret endpoint. Ignored for a
        /// provider Operum generates the secret for.
        /// </summary>
        public string? WebhookSecret { get; set; }
    }

    public class SaveIntegrationTargetDtoValidator : AbstractValidator<SaveIntegrationTargetDto>
    {
        public SaveIntegrationTargetDtoValidator()
        {
            RuleFor(x => x.TrackerId).NotEmpty();
            RuleFor(x => x.ResourceType).NotEmpty();
            RuleFor(x => x.WebhookSecret).MaximumLength(500);

            RuleFor(x => x).Must(x => x.Mappings.Count + x.Rules.Count > 0)
                .WithMessage("A target needs at least one field mapping.");

            RuleForEach(x => x.Mappings).ChildRules(mapping =>
            {
                mapping.RuleFor(m => m.SourceKey).NotEmpty();
                mapping.RuleFor(m => m.FieldId).NotEmpty();
            });

            RuleForEach(x => x.Rules).ChildRules(rule =>
            {
                rule.RuleFor(r => r.FieldId).NotEmpty();
                rule.RuleFor(r => r.FallbackValue).MaximumLength(500);
                rule.RuleFor(r => r.Cases).Must(c => c.Count <= DataLimits.MaxIntegrationRuleCaseCount)
                    .WithMessage($"A field can have at most {DataLimits.MaxIntegrationRuleCaseCount} conditional values.");
                rule.RuleForEach(r => r.Cases).ChildRules(c =>
                {
                    c.RuleFor(x => x.Value).NotEmpty().MaximumLength(500);
                    c.RuleFor(x => x.Filters).NotEmpty()
                        .Must(f => f.Count <= DataLimits.MaxIntegrationRuleFilterCount)
                        .WithMessage($"A conditional value can have at most {DataLimits.MaxIntegrationRuleFilterCount} conditions.");
                    c.RuleForEach(x => x.Filters).ChildRules(f =>
                    {
                        f.RuleFor(x => x.SourceKey).NotEmpty();
                        f.RuleFor(x => x.Operator).NotEmpty();
                        f.RuleFor(x => x.Value).MaximumLength(500);
                    });
                });
            });
        }
    }

    public class SetWebhookSecretDto
    {
        /// <summary>
        /// The secret from the provider. Required for a provider that mints its own; for one
        /// Operum generates the secret for, leave it null and a fresh Operum secret is issued.
        /// </summary>
        public string? Secret { get; set; }
    }

    public class SetWebhookSecretDtoValidator : AbstractValidator<SetWebhookSecretDto>
    {
        public SetWebhookSecretDtoValidator()
        {
            RuleFor(x => x.Secret).MaximumLength(500);
        }
    }
}
