import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";
import { connectDB } from "@/lib/db";
import Admin from "@/models/Admin";

const API_URL =
  process.env.ADS_API_URL ||
  "https://www.getknowify.com/api/ads";

const allowedRoles = ["admin", "superadmin"];

function json(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}



async function verifyAdmin(request: NextRequest) {
  try {
    const token = request.cookies.get("admin_token")?.value;

    if (!token) return false;

    const payload = await verifyToken(token);

    if (
  !payload ||
  typeof payload.id !== "string" ||
  typeof payload.exp !== "number" ||
  payload.exp <= Date.now() / 1000 ||
  !/^[a-f0-9]{24}$/i.test(payload.id)
) {
  return false;
}

    await connectDB();

    const admin = await Admin.findById(payload.id)
      .select("role");

    if (!admin) return false;

    return allowedRoles.includes(admin.role);
  } catch {
    return false;
  }
}

export async function proxyAds(
  request: NextRequest,
  method: "GET" | "POST" | "PUT" | "DELETE",
  id?: string
) {
  try {
    // Verify logged-in administrator
    if (!(await verifyAdmin(request))) {
      return json(
        {
          success: false,
          message: "Unauthorized access",
        },
        401
      );
    }

    // Protect against cross-origin write requests
    if (method !== "GET") {
      const allowedOrigin =
        process.env.ADMIN_ORIGIN ||
        "https://admin.getknowify.com";

      if (request.headers.get("origin") !== allowedOrigin) {
        return json(
          {
            success: false,
            message: "Invalid request origin",
          },
          403
        );
      }
    }

    const secret = process.env.ADS_ADMIN_SECRET;

    if (!secret) {
      return json(
        {
          success: false,
          message: "Server configuration error",
        },
        500
      );
    }

    // Validate advertisement ID
    if (
      id !== undefined &&
      !/^[a-f0-9]{24}$/i.test(id)
    ) {
      return json(
        {
          success: false,
          message: "Invalid advertisement ID",
        },
        400
      );
    }

    const url = id
      ? `${API_URL}/${id}`
      : API_URL;

    const options: RequestInit = {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      cache: "no-store",
      redirect: "error",
    };

    if (method === "POST" || method === "PUT") {
      try {
        options.body = JSON.stringify(
          await request.json()
        );
      } catch {
        return json(
          {
            success: false,
            message: "Invalid request body",
          },
          400
        );
      }
    }

    console.log("ADS REQUEST:", {
  url,
  method,
});

const response = await fetch(url, options);

const data = await response.json();

if (!response.ok) {
  console.error("ADS BACKEND ERROR:", {
    url,
    method,
    status: response.status,
    response: data,
  });
}

return json(data, response.status);
  } catch (error) {
    console.error("ADS PROXY ERROR:", error);

    return json(
      {
        success: false,
        message: "Advertisement service unavailable",
      },
      502
    );
  }
}