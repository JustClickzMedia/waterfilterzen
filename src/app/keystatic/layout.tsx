import { notFound } from "next/navigation";
import KeystaticApp from "./keystatic.tsx";

export const metadata = { robots: { index: false, follow: false } };

/** The editor is reachable in dev, or in production only when KEYSTATIC_ENABLED=true (with GitHub storage). */
export default function Layout() {
  if (process.env.NODE_ENV === "production" && process.env.KEYSTATIC_ENABLED !== "true") notFound();
  return <KeystaticApp />;
}
