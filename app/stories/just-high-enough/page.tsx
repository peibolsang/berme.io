import { permanentRedirect } from "next/navigation";

export default function PreviousStoryPage() {
  permanentRedirect("/stories/a-spot-on-the-sun");
}
