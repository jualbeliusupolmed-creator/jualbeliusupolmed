/**
 * Client-side Canvas Poster Generator (PNG 1080x1350 — IG Feed & WhatsApp Status friendly).
 */

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        for (let j = i + 1; j < words.length; j += 1) {
          const nextTest = `${current} ${words[j]}`;
          if (ctx.measureText(`${nextTest}…`).width <= maxWidth) {
            current = nextTest;
          } else {
            current = `${current}…`;
            break;
          }
        }
        break;
      }
    }
  }
  if (lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

export async function generatePromoPosterPng({
  badge = "KAMPUS KITA",
  title = "",
  priceText = "",
  metaLine = "",
  sellerName = "",
  imageUrl = "",
  linkText = "kampuskita.my.id",
} = {}) {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung browser.");

  // Background gradient (Emerald Forest)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#071e14");
  bg.addColorStop(0.55, "#0d3624");
  bg.addColorStop(1, "#134e35");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow
  ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
  ctx.beginPath();
  ctx.arc(width - 100, 140, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(120, height - 160, 220, 0, Math.PI * 2);
  ctx.fill();

  // Top Header: Brand + Badge
  ctx.fillStyle = "#134e35";
  roundRectPath(ctx, 64, 58, 54, 54, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 231, 183, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#6ee7b7";
  ctx.font = "900 30px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("K", 81, 86);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Kampus Kita", 134, 86);

  if (badge) {
    ctx.font = "800 20px system-ui, -apple-system, sans-serif";
    const badgeW = Math.min(360, ctx.measureText(badge.toUpperCase()).width + 44);
    ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
    roundRectPath(ctx, width - 64 - badgeW, 63, badgeW, 44, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(110, 231, 183, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#6ee7b7";
    ctx.textAlign = "center";
    ctx.fillText(badge.toUpperCase(), width - 64 - badgeW / 2, 86);
    ctx.textAlign = "left";
  }

  // Main Image Card
  const imgX = 64;
  const imgY = 146;
  const imgW = width - 128;
  const imgH = 620;

  ctx.save();
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 32);
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fill();
  ctx.clip();

  const loadedImg = await loadImage(imageUrl);
  if (loadedImg) {
    const scale = Math.max(imgW / loadedImg.width, imgH / loadedImg.height);
    const drawW = loadedImg.width * scale;
    const drawH = loadedImg.height * scale;
    ctx.drawImage(
      loadedImg,
      imgX + (imgW - drawW) / 2,
      imgY + (imgH - drawH) / 2,
      drawW,
      drawH
    );
  } else {
    // Clean placeholder when no photo or blocked
    ctx.fillStyle = "rgba(19, 78, 53, 0.65)";
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = "rgba(110, 231, 183, 0.85)";
    ctx.font = "800 42px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KAMPUS KITA", width / 2, imgY + imgH / 2 - 12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillText("Marketplace & Komunitas Mahasiswa", width / 2, imgY + imgH / 2 + 34);
    ctx.textAlign = "left";
  }
  ctx.restore();

  // Image Border
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 32);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Text Content Below Image
  let cursorY = 825;
  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 48px system-ui, -apple-system, sans-serif";
  const titleLines = wrapText(ctx, title || "Produk Kampus Kita", width - 128, 2);
  for (const line of titleLines) {
    ctx.fillText(line, 64, cursorY);
    cursorY += 60;
  }

  if (priceText) {
    cursorY += 12;
    ctx.fillStyle = "#6ee7b7";
    ctx.font = "900 54px system-ui, -apple-system, sans-serif";
    ctx.fillText(priceText, 64, cursorY);
    cursorY += 72;
  }

  if (metaLine) {
    cursorY += 6;
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.font = "600 26px system-ui, -apple-system, sans-serif";
    const metaLines = wrapText(ctx, metaLine, width - 128, 2);
    for (const line of metaLines) {
      ctx.fillText(line, 64, cursorY);
      cursorY += 36;
    }
  }

  if (sellerName) {
    cursorY += 8;
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Oleh: ${sellerName}`, 64, cursorY);
  }

  // Bottom CTA Bar
  const barY = height - 134;
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  roundRectPath(ctx, 64, barY, width - 128, 76, 22);
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 231, 183, 0.3)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(linkText, 92, barY + 38);

  ctx.fillStyle = "#6ee7b7";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Cek sekarang →", width - 92, barY + 38);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Gagal membuat gambar poster."));
        resolve(blob);
      },
      "image/png",
      0.95
    );
  });
}
