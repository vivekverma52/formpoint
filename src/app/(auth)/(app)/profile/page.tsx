import { redirect } from "next/navigation";

/**
 * /profile has no page of its own: the completion meter at the top of every tab (ProfileMeter) already shows each
 * section's progress, so a separate overview only repeated it. "My profile" links land on the first tab instead.
 */
export default function ProfilePage() {
  redirect("/profile/personal");
}
