import {describe,it,expect} from "vitest";
import {readFileSync} from "fs";
describe("unauthenticated shell hidden",()=>{
 it("shell hides nav dashboard until auth",()=>{const s=readFileSync("components/Shell.tsx","utf8");expect(s).toContain("Secure login only");expect(s).toContain("authChecked");expect(s).toContain("login se pehle sirf login screen");expect(s).toContain('"/tahir/"');expect(s).not.toContain("setup=super-admin");});
 it("tahir route and legacy login redirect",()=>{const p=readFileSync("app/tahir/page.tsx","utf8");expect(p).toContain("LoginPanel");const c=readFileSync("next.config.ts","utf8");expect(c).toContain('source: "/login"');expect(c).toContain('destination: "/tahir"');expect(c).toContain("super-admin");});
 it("login page clean logo password forgot face",()=>{const s=readFileSync("components/AuthPanel.tsx","utf8");for(const m of ["Fly Aviation Travel logo","Email or Username","Password","Create Super Admin account","Secure Login"])expect(s).toContain(m);expect(s).not.toContain("mode === \"setup\" || store.accounts.length === 0");expect(s).not.toContain(">Fly Aviation Travel</p>");});
});
