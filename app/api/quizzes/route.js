
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch(
      "https://getknowify.com/api/quiz",
      {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      console.error(
        "Quiz API returned non-JSON response:",
        response.status
      );

      return Response.json(
        {
          success: false,
          error: "Main quiz API did not return JSON",
          quizzes: [],
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Main quiz API failed:",
        response.status,
        data
      );

      return Response.json(
        {
          success: false,
          error:
            data?.error ||
            `Main quiz API returned ${response.status}`,
          quizzes: [],
        },
        { status: response.status }
      );
    }

    // Support common quiz listing response formats.
    const quizzes = Array.isArray(data)
      ? data
      : Array.isArray(data?.quizzes)
        ? data.quizzes
        : Array.isArray(data?.data)
          ? data.data
          : null;

    if (!quizzes) {
      console.error(
        "Unexpected quiz API response format:",
        data
      );

      return Response.json(
        {
          success: false,
          error: "Unexpected quiz API response format",
          quizzes: [],
        },
        { status: 502 }
      );
    }

    return Response.json(
      {
        success: true,
        quizzes,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin quiz proxy error:", error);

    return Response.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to fetch quizzes",
        quizzes: [],
      },
      { status: 500 }
    );
  }
}
