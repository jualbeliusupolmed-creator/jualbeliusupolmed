// Kompres + konversi gambar ke WebP (atau JPEG pada browser Safari/iOS yang tidak support WebP encode)
// di sisi browser sebelum upload.

export const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB input tolerance
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"];

export function validateImageFile(file) {
  if (!file) return "File tidak ada.";
  if (file.type && !file.type.startsWith("image/") && !ACCEPTED.includes(file.type)) {
    return "Format harus JPG, PNG, atau WebP.";
  }
  return null;
}

function encodeCanvasBlob(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob(
      (webpBlob) => {
        // Safari/iOS WebKit tidak mendukung canvas.toBlob("image/webp") dan diam-diam mengembalikan image/png.
        // Jika hasil bukan webp, encode ulang sebagai JPEG agar ukurannya tetap kecil (~150KB, bukan 4MB PNG).
        if (webpBlob && webpBlob.type === "image/webp") {
          resolve({ blob: webpBlob, ext: "webp", mime: "image/webp" });
          return;
        }
        canvas.toBlob(
          (jpegBlob) => {
            if (jpegBlob) {
              resolve({ blob: jpegBlob, ext: "jpg", mime: jpegBlob.type || "image/jpeg" });
            } else if (webpBlob) {
              resolve({ blob: webpBlob, ext: "png", mime: webpBlob.type || "image/png" });
            } else {
              resolve(null);
            }
          },
          "image/jpeg",
          Math.min(0.92, Math.max(0.75, quality + 0.04))
        );
      },
      "image/webp",
      quality
    );
  });
}

function fitDimensions(width, height, maxSizePx) {
  let w = width;
  let h = height;
  if (w > maxSizePx || h > maxSizePx) {
    if (w > h) {
      h = Math.round((h / w) * maxSizePx);
      w = maxSizePx;
    } else {
      w = Math.round((w / h) * maxSizePx);
      h = maxSizePx;
    }
  }
  return { width: Math.max(1, w), height: Math.max(1, h) };
}

// Resize ke maks 1200px sisi terpanjang lalu encode WebP (atau JPEG di Safari/iOS) secara cepat & ringan.
export async function compressImage(
  file,
  { maxSizePx = 1200, quality = 0.78 } = {}
) {
  if (typeof window === "undefined") return file;

  // 1. Jalur cepat: createImageBitmap (hardware-accelerated)
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      const { width, height } = fitDimensions(bitmap.width, bitmap.height, maxSizePx);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close?.();

        const encoded = await encodeCanvasBlob(canvas, quality);
        if (encoded?.blob) {
          const baseName = (file.name || "foto").replace(/\.[^/.]+$/, "");
          return new File([encoded.blob], `${baseName}.${encoded.ext}`, { type: encoded.mime });
        }
      } else {
        bitmap.close?.();
      }
    } catch {
      // Fallback ke Image element jika createImageBitmap gagal (mis. HEIC/Safari)
    }
  }

  // 2. Jalur fallback: Image element standar
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(url);
      try {
        const { width, height } = fitDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxSizePx);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { alpha: false });
        if (ctx) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
        }
        const encoded = await encodeCanvasBlob(canvas, quality);
        if (!encoded?.blob) return resolve(file);
        const baseName = (file.name || "foto").replace(/\.[^/.]+$/, "");
        resolve(new File([encoded.blob], `${baseName}.${encoded.ext}`, { type: encoded.mime }));
      } catch {
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}
