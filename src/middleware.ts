import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { decodeStudentSession, STUDENT_SESSION_COOKIE } from "@/lib/student-session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const isPublicAdmin =
      pathname === "/admin/login" || pathname === "/admin/signup";
    const supabaseResponse = await updateSession(request);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      if (!isPublicAdmin) {
        return NextResponse.redirect(new URL("/admin/login", request.url));
      }
      return supabaseResponse;
    }

    const { createServerClient } = await import("@supabase/ssr");
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {},
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && !isPublicAdmin) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    if (user && isPublicAdmin) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    return supabaseResponse;
  }

  if (
    pathname.startsWith("/contest/ready") ||
    pathname.startsWith("/contest/play")
  ) {
    const token = request.cookies.get(STUDENT_SESSION_COOKIE)?.value;
    const session = token ? decodeStudentSession(token) : null;

    if (!session) {
      return NextResponse.redirect(new URL("/contest", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/contest/ready", "/contest/play"],
};