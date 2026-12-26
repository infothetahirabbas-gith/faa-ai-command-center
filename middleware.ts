import { NextResponse, type NextRequest } from "next/server";

// Legacy login URLs land on the clean /tahir login URL.
// /login?setup=super-admin -> /tahir (no query shown to the user).
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const invite = url.searchParams.get("invite");
  url.pathname = "/tahir";
  url.search = invite ? `?invite=${encodeURIComponent(invite)}` : "";
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/login", "/login/"] };
