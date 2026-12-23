import "server-only";

import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";

import {
  verifyToken,
  type VerifiedJwtPayload,
} from "@/lib/jwt";

export async function requireAdmin(): Promise<VerifiedJwtPayload> {
  const cookieStore = await cookies();

  const token = cookieStore.get("admin_token")?.value;

  if (!token) {
    redirect("/login");
  }

  const admin = await verifyToken(token).catch(() => null);

  if (!admin) {
    redirect("/login");
  }

  // Allow superadmin only
  if (admin.role !== "superadmin") {
    notFound();
  }

  return admin;
}