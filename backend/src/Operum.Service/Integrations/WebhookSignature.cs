using System.Security.Cryptography;

namespace Operum.Service.Integrations
{
    // Shared "Signature: t=<unix seconds>,v1=<hex>" check over "<t>.<raw body>". Providers differ only in the MAC.
    public static class WebhookSignature
    {
        public const string HeaderName = "Signature";

        // Bounds how long a captured request stays replayable.
        public static readonly TimeSpan MaxAge = TimeSpan.FromMinutes(5);

        public enum Outcome { Valid, Malformed, Expired, Mismatch }

        public static Outcome Verify(string? header, DateTime utcNow, Func<long, byte[]> computeExpected)
        {
            if (!TryParse(header, out var timestamp, out var providedHex))
                return Outcome.Malformed;

            var signedAt = DateTimeOffset.FromUnixTimeSeconds(timestamp).UtcDateTime;
            if (Math.Abs((utcNow - signedAt).TotalSeconds) > MaxAge.TotalSeconds)
                return Outcome.Expired;

            var expected = computeExpected(timestamp);

            // Fixed-time comparison so a wrong signature cannot be refined a byte at a time.
            var provided = FromHex(providedHex);
            if (provided == null || provided.Length != expected.Length)
                return Outcome.Mismatch;

            return CryptographicOperations.FixedTimeEquals(provided, expected)
                ? Outcome.Valid
                : Outcome.Mismatch;
        }

        private static bool TryParse(string? header, out long timestamp, out string signature)
        {
            timestamp = 0;
            signature = string.Empty;

            if (string.IsNullOrWhiteSpace(header))
                return false;

            foreach (var part in header.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            {
                var separator = part.IndexOf('=');
                if (separator <= 0)
                    continue;

                var name = part[..separator];
                var value = part[(separator + 1)..];

                if (name == "t")
                    long.TryParse(value, out timestamp);
                else if (name == "v1")
                    signature = value;
            }

            return timestamp > 0 && signature.Length > 0;
        }

        private static byte[]? FromHex(string value)
        {
            try
            {
                return Convert.FromHexString(value);
            }
            catch (FormatException)
            {
                return null;
            }
        }
    }
}
