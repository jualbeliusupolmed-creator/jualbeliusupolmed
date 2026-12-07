import { notFound } from "next/navigation";
import { getAdminActor, hasAdminPermission } from "@/lib/admin-access";
import { getAdminClient } from "@/lib/supabaseAdmin";
import BlogEditor from "./BlogEditor";

export const dynamic = "force-dynamic";

export default async function AdminBlogEditPage({ params }) {
  const actor = await getAdminActor();
  if (!actor || !hasAdminPermission(actor, "content", "read")) notFound();

  const { id } = await params;
  let blog = null;

  if (id !== "new") {
    const supa = getAdminClient();
    const { data } = await supa.from("blogs").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    blog = data;
  }

  return <BlogEditor initialBlog={blog} />;
}
