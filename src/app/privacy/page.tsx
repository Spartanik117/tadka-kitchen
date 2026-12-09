import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FDF5EE] text-[#18181B] px-5 py-10">
      <div className="max-w-2xl mx-auto bg-white rounded-[28px] p-7 sm:p-10 border border-black/[0.06] shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-4">
          <span className="px-3 py-1 rounded-full bg-[#FF5200]/10 text-[#FF5200] text-xs font-extrabold uppercase tracking-wider">
            Data Handling &amp; Privacy
          </span>
          <Link
            href="/"
            className="text-xs font-bold text-[#0050FF] hover:underline"
          >
            ← Back to Tadka
          </Link>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Tadka Kitchen OS — Privacy &amp; Swiggy MCP Security
          </h1>
          <p className="text-sm text-[#64748B]">
            Last updated: December 2026 • Contact: security@anvillabs.in
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-[#3F3F46]">
          <h2 className="text-base font-bold text-[#18181B]">1. Authentication &amp; Credentials</h2>
          <p>
            Tadka connects to Swiggy Instamart exclusively through Swiggy&apos;s official OAuth 2.0 + PKCE flow
            (<code className="px-1.5 py-0.5 rounded bg-[#FDF5EE] text-xs">mcp.swiggy.com/im</code>). Tadka never asks for,
            reads, or stores your Swiggy password or OTP.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#3F3F46]">
          <h2 className="text-base font-bold text-[#18181B]">2. Per-Session Encrypted Token Isolation</h2>
          <p>
            Each user browser receives an isolated, HMAC-signed <code className="px-1.5 py-0.5 rounded bg-[#FDF5EE] text-xs">HttpOnly</code>{" "}
            session cookie. Swiggy OAuth tokens are encrypted at rest with AES-256-GCM and scoped strictly to that session—never shared across users.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#3F3F46]">
          <h2 className="text-base font-bold text-[#18181B]">3. Minimal Data &amp; Instant Revocation</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Recipe preferences, meal plans, and Home Pantry items stay locally on your device.</li>
            <li>Saved delivery addresses and Instamart product searches are fetched live only during active cart matching and are not archived in Tadka&apos;s database.</li>
            <li>You can disconnect your Swiggy session at any time, which immediately deletes your encrypted OAuth token.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
