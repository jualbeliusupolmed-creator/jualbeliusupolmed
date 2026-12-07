import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { parseListingFromText } from "@/lib/gemini";
import { getSettings } from "@/lib/settings";
import { mergeSavedAiKeys } from "@/lib/aiConfig";
import { jawabGalat } from "@/lib/jawabGalat";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { text, aiConfig } = await req.json();
    if (!text) return NextResponse.json({ error: "Text is required" }, { status: 400 });

    const settings = await getSettings().catch(() => ({}));
    const mergedConfig = mergeSavedAiKeys(settings?.ai_config || {}, aiConfig || {});
    const extracted = await parseListingFromText(text, mergedConfig);
    return NextResponse.json(extracted);
  } catch (err) {
    return jawabGalat(err);
  }
}
