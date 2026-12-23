import { cookies } from "next/headers";

import { verifyToken } from "@/lib/jwt";

import AdminNavbarClient from "./AdminNavbarClient";

export default async function AdminNavbar() {
  const cookieStore = await cookies();

  const token =
    cookieStore.get("admin_token")?.value;

  if (!token) {
    return null;
  }

  try {
    const admin = await verifyToken(token);

    return (
      <AdminNavbarClient
        email={admin.email}
        role={admin.role}
      />
    );
  } catch {
    return null;
  }
}