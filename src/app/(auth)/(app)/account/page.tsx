import { redirect } from "next/navigation";

/** Account settings now live in My profile, as its Account tab. Kept so old links, bookmarks and emails still work. */
export default function AccountPage() {
  redirect("/profile/account");
}
