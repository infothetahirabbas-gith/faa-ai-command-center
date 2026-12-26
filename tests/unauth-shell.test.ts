import {describe,it,expect} from "vitest";
import {readFileSync} from "fs";
describe("password protection removed by owner order",()=>{
 it("shell opens dashboard directly, gate dormant default off",()=>{const s=readFileSync("components/Shell.tsx","utf8");expect(s).toContain("password protection removed");expect(s).toContain("avada-auth-gate-v2");expect(s).toContain("setLoggedIn(true)");expect(s).not.toContain('label: "Secure Login"');});
 it("tahir and login redirect home, no password screen",()=>{for(const f of ["app/tahir/page.tsx","app/login/page.tsx"]){const p=readFileSync(f,"utf8");expect(p).toContain('redirect("/")');expect(p).not.toContain("LoginPanel");}const c=readFileSync("middleware.ts","utf8");expect(c).toContain('url.pathname = "/"');expect(c).toContain("/tahir");expect(c).toContain("/login");});
 it("accounts toggle remains for later re-enable",()=>{const s=readFileSync("components/AuthPanel.tsx","utf8");expect(s).toContain("Turn password protection ON");expect(s).toContain("dashboard opens directly");expect(s).not.toContain("Create Super Admin");});
});
