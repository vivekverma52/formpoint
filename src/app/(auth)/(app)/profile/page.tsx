import { redirect } from "next/navigation";

/** /profile has no page of its own: My profile opens on the first tab. */
export default function ProfilePage() {
  redirect("/profile/personal");
}
