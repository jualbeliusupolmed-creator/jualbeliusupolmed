export async function POST(req) {
  try {
    const raw = await req.text();
    if (raw && raw.length <= 16_384) {
      const report = JSON.parse(raw);
      const details = report?.["csp-report"] || report;
      console.warn("[CSP Violation]", {
        blockedUri: details?.["blocked-uri"] || details?.blockedURL || "",
        violatedDirective: details?.["violated-directive"] || details?.effectiveDirective || "",
        documentUri: details?.["document-uri"] || details?.documentURL || "",
      });
    }
  } catch {
    // Abaikan payload laporan CSP yang tidak valid
  }
  return new Response(null, { status: 204 });
}
