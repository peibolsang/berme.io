import { redirect } from "next/navigation";
import { theFerryBell } from "@/lib/illustrated-stories";

export default function PreviousStoryPage() {
  redirect(theFerryBell.href);
}
