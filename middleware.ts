import { NextResponse, type NextRequest } from "next/server";

// Owner order 26 Dec 2026 21:38 PKT: password protection removed.
// Legacy login URLs open the dashboard directly, no password screen.
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/login", "/login/", "/tahir", "/tahir/"] };
