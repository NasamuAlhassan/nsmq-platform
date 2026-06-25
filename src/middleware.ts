import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { STUDENT_SESSION_COOKIE } from "@/lib/student-session-constants";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const isPublicAdmin =
      pathname === "/admin/login" || pathname === "/admin/signup";

    const { response, user, configured } = await updateSession(request);

    if (!configured) {
      if (!isPublicAdmin) {
        return NextResponse.redirect(new URL("/admin/login", request.url));
      }
      return response;
    }

    if (!user && !isPublicAdmin) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    if (user && isPublicAdmin) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    return response;
  }

  if (
    pathname.startsWith("/contest/ready") ||
    pathname.startsWith("/contest/play")
  ) {
    const token = request.cookies.get(STUDENT_SESSION_COOKIE)?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/contest", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/contest/ready", "/contest/play"],
};
