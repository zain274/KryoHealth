import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "./session";

export function getAppOrigin(reqUrl: string) {
  return (process.env.APP_URL || new URL(reqUrl).origin).replace(/\/$/, "");
}

/**
 * Finds an existing customer by email or creates a new one, then creates a standard KryoHealth session cookie.
 */
export async function loginOrCreateOAuthUser(profile: { email: string; name: string }) {
  const email = profile.email.trim().toLowerCase();
  const name = profile.name.trim() || email.split("@")[0];

  let user = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (user) {
    if (user.deletedAt || user.status !== "ACTIVE") {
      throw new Error("Account is disabled. Please contact support.");
    }
  } else {
    const randomPass = randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(randomPass, 10);
    user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        status: "ACTIVE",
      },
      include: { role: true },
    });
  }

  await createSession({
    id: user.id,
    roleKey: user.role?.key ?? null,
    passwordHash: user.passwordHash,
  });

  return user;
}
