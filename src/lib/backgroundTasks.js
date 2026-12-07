export async function registerBackgroundTask(task) {
  if (process.env.NODE_ENV !== "production") return;

  if (process.env.VERCEL === "1") {
    const { waitUntil } = await import("@vercel/functions");
    waitUntil(task);
    return;
  }

  if (process.env.NEXTJS_ENV !== "production") return;

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const cf = getCloudflareContext();
    if (typeof cf?.ctx?.waitUntil === "function") {
      cf.ctx.waitUntil(task);
    }
  } catch (err) {
    console.warn("[backgroundTasks] waitUntil skipped:", err?.message || err);
  }
}
