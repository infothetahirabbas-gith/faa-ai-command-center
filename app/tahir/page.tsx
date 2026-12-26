import { redirect } from "next/navigation";
export const metadata = { title: "AVADA", robots: { index: false, follow: false } };
export default function Page() { redirect("/"); }
