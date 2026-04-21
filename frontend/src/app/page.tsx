import { redirect } from "next/navigation";

// The root URL just redirects — actual pages live under /dashboard and /auth
export default function Home() {
  redirect("/dashboard");
}
