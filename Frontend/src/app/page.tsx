// Client-rendered console behind a session gate.
export const instant = false;

import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard");
}
