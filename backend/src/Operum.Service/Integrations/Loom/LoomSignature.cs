using System.Security.Cryptography;
using System.Text;

namespace Operum.Service.Integrations.Loom
{
    // Loom signs with HMAC-SHA256 (see WebhookSignature for the header layout).
    public static class LoomSignature
    {
        public static WebhookSignature.Outcome Verify(string? header, string rawBody, string secret, DateTime utcNow) =>
            WebhookSignature.Verify(header, utcNow, timestamp => Compute(timestamp, rawBody, secret));

        public static byte[] Compute(long timestamp, string rawBody, string secret) =>
            HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{timestamp}.{rawBody}"));

        public static string ComputeHex(long timestamp, string rawBody, string secret) =>
            Convert.ToHexString(Compute(timestamp, rawBody, secret)).ToLowerInvariant();
    }
}
