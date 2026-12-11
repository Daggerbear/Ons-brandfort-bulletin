// src/app/profile/hunter/page.js
// The Hunter page now lives inside Glitch Cafe. This keeps old links and feed cards working.
import { redirect } from "next/navigation";

export default function HunterRedirect() {
  redirect("/games/hunter");
}
