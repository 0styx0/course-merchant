import type { ProblemDetails, Result } from "@/lib/types";
import { getCourseImageAsAdmin } from "@/features/admin-courses/api/admin-courses.api";
import { readAdminSessionToken } from "@/features/admin-auth/session-cookie/admin-session-cookie";
import { isUuid } from "@/lib/ids/is-uuid";

type CourseImageRouteContext = {
  params: Promise<{ courseId: string }>;
};

function isImageMissingCode(code: string): boolean {
  return code === "COURSE_NOT_FOUND" || code === "COURSE_IMAGE_NOT_FOUND";
}

function statusOfImageProblem(problem: ProblemDetails): number {
  if (problem.code === "UNAUTHORIZED") return 401;
  return isImageMissingCode(problem.code) ? 404 : 502;
}

// The type is set here, not copied, so the API can't serve another type from this origin.
function imageResponseFromResult(
  result: Result<ArrayBuffer, ProblemDetails>,
): Response {
  if (result.state === "success") {
    return new Response(result.data, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-cache",
      },
    });
  }
  return new Response(null, { status: statusOfImageProblem(result.error) });
}

export async function GET(
  _request: Request,
  { params }: CourseImageRouteContext,
): Promise<Response> {
  const token = await readAdminSessionToken();
  if (token === undefined) {
    return new Response(null, { status: 401 });
  }
  const { courseId } = await params;
  if (!isUuid(courseId)) {
    return new Response(null, { status: 404 });
  }
  return imageResponseFromResult(
    await getCourseImageAsAdmin({ token }, courseId),
  );
}
