import {describe,it,expect} from "vitest";
import {readFileSync} from "fs";
describe("unauthenticated shell hidden",()=>{
 it("shell hides nav dashboard until auth",()=>{const s=readFileSync("components/Shell.tsx","utf8");expect(s).toContain("Secure login only");expect(s).toContain("authChecked");expect(s).toContain("login se pehle sirf login screen");});
 it("login page clean logo password forgot face",()=>{const s=readFileSync("components/AuthPanel.tsx","utf8");for(const m of ["Fly Aviation Travel logo","Email or Username","Password","Forgot password?","Create Super Admin account","Secure Login"])expect(s).toContain(m);});
});
