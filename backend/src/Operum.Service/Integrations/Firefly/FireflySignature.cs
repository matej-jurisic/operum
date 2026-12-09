using Org.BouncyCastle.Crypto.Digests;
using Org.BouncyCastle.Crypto.Macs;
using Org.BouncyCastle.Crypto.Parameters;
using System.Text;

namespace Operum.Service.Integrations.Firefly
{
    // Firefly III signs with HMAC-SHA3-256 (see WebhookSignature for the header layout).
    // BouncyCastle is used instead of .NET's HMACSHA3_256, which reports IsSupported == false
    // on Windows before 24H2.
    public static class FireflySignature
    {
        public const string HeaderName = WebhookSignature.HeaderName;

        public static TimeSpan MaxAge => WebhookSignature.MaxAge;

        public static WebhookSignature.Outcome Verify(string? header, string rawBody, string secret, DateTime utcNow) =>
            WebhookSignature.Verify(header, utcNow, timestamp => Compute(timestamp, rawBody, secret));

        public static byte[] Compute(long timestamp, string rawBody, string secret)
        {
            var payload = Encoding.UTF8.GetBytes($"{timestamp}.{rawBody}");

            var hmac = new HMac(new Sha3Digest(256));
            hmac.Init(new KeyParameter(Encoding.UTF8.GetBytes(secret)));
            hmac.BlockUpdate(payload, 0, payload.Length);

            var digest = new byte[hmac.GetMacSize()];
            hmac.DoFinal(digest, 0);
            return digest;
        }

        public static string ComputeHex(long timestamp, string rawBody, string secret) =>
            Convert.ToHexString(Compute(timestamp, rawBody, secret)).ToLowerInvariant();
    }
}
