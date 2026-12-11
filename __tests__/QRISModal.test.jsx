import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import QRISModal from "@/components/QRISModal";

afterEach(() => vi.unstubAllGlobals());

describe("receipt review messaging", () => {
  it("keeps the user on the pending flow after a receipt is accepted for review", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, pendingReview: true }), { status: 202 })));
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(<QRISModal qrisUrl="/qris.png" fee={1000} transactionId="test-order" onClose={onClose} onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText(/Sudah transfer/), { target: { files: [new File(["receipt"], "receipt.jpg", { type: "image/jpeg" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim & Verifikasi Struk" }));
    expect(await screen.findByText(/Menunggu admin memeriksa dana masuk/)).toBeVisible();
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce(), { timeout: 3000 });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("calls the paid flow after automatic approval", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, alreadyPaid: false }))));
    const onSuccess = vi.fn();
    const onClose = vi.fn();
    render(<QRISModal qrisUrl="/qris.png" fee={1000} transactionId="test-order" onClose={onClose} onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText(/Sudah transfer/), { target: { files: [new File(["receipt"], "receipt.jpg", { type: "image/jpeg" })] } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim & Verifikasi Struk" }));
    expect(await screen.findByText(/Pembayaran disetujui dan layanan sudah aktif/)).toBeVisible();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce(), { timeout: 3000 });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus inside the payment dialog and restores page scrolling", () => {
    const onClose = vi.fn();
    const originalOverflow = document.body.style.overflow;
    const { unmount } = render(<QRISModal qrisUrl="/qris.png" onClose={onClose} />);
    expect(screen.getByRole("dialog")).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("button", { name: "Nanti Saja" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(screen.getByRole("button", { name: "Tutup pembayaran" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
    unmount();
    expect(document.body.style.overflow).toBe(originalOverflow);
  });

  it("rejects unsupported files before uploading them", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<QRISModal qrisUrl="/qris.png" fee={1000} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/Sudah transfer/), { target: { files: [new File(["text"], "receipt.txt", { type: "text/plain" })] } });
    expect(screen.getByText(/Pilih struk JPG/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Kirim & Verifikasi Struk" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
