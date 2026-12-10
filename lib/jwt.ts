import { SignJWT, jwtVerify } from "jose";
import type { JWTPayload as JoseJWTPayload } from "jose";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

const secretKey = new TextEncoder().encode(JWT_SECRET);

// ============================================================
// JWT PAYLOAD TYPES
// ============================================================

export interface JwtPayload extends JoseJWTPayload {
  id: string;
  email: string;
  role: string;
}

export interface VerifiedJwtPayload extends JwtPayload {
  exp: number;
  iat: number;
}

// ============================================================
// SIGN TOKEN
// ============================================================

export async function signToken(
  payload: JwtPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

// ============================================================
// VERIFY TOKEN
// ============================================================

export async function verifyToken(
  token: string
): Promise<VerifiedJwtPayload> {
  const { payload } = await jwtVerify(
    token,
    secretKey,
    {
      algorithms: ["HS256"],
      requiredClaims: [
        "id",
        "email",
        "role",
        "iat",
        "exp",
      ],
    }
  );

  if (
    typeof payload.id !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.role !== "string" ||
    typeof payload.exp !== "number" ||
    typeof payload.iat !== "number"
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    ...payload,
    id: payload.id,
    email: payload.email,
    role: payload.role,
    exp: payload.exp,
    iat: payload.iat,
  };
}