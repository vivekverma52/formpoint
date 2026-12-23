import { redirect } from "next/navigation";

/** /profile has no page of its own: My profile opens on the Personal tab, which also holds the account overview. */
export default function ProfilePage() {
  redirect("/profile/personal");
}
