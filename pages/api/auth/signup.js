import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { fullName, phone, email, password, adminCode } = req.body || {};
  if (!fullName || !phone || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const expected =
    process.env.ADMIN_CODE ||
    process.env.NEXT_PUBLIC_ADMIN_CODE ||
    "JSP@ADMIN2024";
  const isAdmin = adminCode === expected;

  if (!isAdmin) {
    return res.status(403).json({ error: "Invalid admin code" });
  }

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const { data, error } = await anon.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone, role: "admin" } },
  });

  if (error) return res.status(400).json({ error: error.message });
  if (!data.user) {
    return res.status(400).json({ error: "Signup failed" });
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const service = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    await service.from("profiles").upsert({
      id: data.user.id,
      email,
      full_name: fullName,
      phone,
      role: "admin",
    });
  }

  return res.status(200).json({ ok: true, role: "admin" });
}
