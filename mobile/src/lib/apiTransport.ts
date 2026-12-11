// No automatic retries: repeating a mutation could create a second order/payment.
export async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 20_000,
): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, timeoutMs);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    let data: any;
    try {
      data = await response.json();
    } catch {
      if (controller.signal.aborted) throw new Error("Permintaan terhenti. Periksa status terakhir sebelum mencoba lagi.");
      throw new Error("Respons server tidak dapat dibaca. Coba lagi nanti.");
    }
    if (!response.ok) {
      throw new Error(data?.error || data?.message || `Permintaan gagal (${response.status}).`);
    }
    if (data === null || typeof data !== "object") {
      throw new Error("Respons server tidak valid. Coba lagi nanti.");
    }
    return data as T;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("Permintaan terhenti. Periksa status terakhir sebelum mencoba lagi.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internet.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", cancel);
  }
}
