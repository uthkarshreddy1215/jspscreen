import { createClient } from "@supabase/supabase-js";

async function assertAdmin(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!url || !anon || !token) return null;

  const supabase = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return null;
  return user;
}

export default async function handler(req, res) {
  const admin = await assertAdmin(req);
  if (!admin) return res.status(401).json({ error: "Unauthorized" });

  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  if (req.method === "POST") {
    const email = `screening+${Date.now()}@jsp.internal`;
    const password =
      globalThis.crypto?.randomUUID?.() +
        globalThis.crypto?.randomUUID?.() || `${Date.now()}-jsp`;

    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "", role: "candidate" },
    });

    if (error || !data.user) {
      return res.status(400).json({ error: error?.message || "Create failed" });
    }
    return res.status(200).json({ id: data.user.id });
  }

  if (req.method === "DELETE") {
    const id = req.query.id;
    if (!id) return res.status(400).json({ error: "Missing id" });
    const { error } = await service.auth.admin.deleteUser(id);
    if (error) return res.status(400).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.setHeader("Allow", "POST, DELETE");
  return res.status(405).json({ error: "Method not allowed" });
}
