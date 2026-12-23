import { redirect } from "next/navigation";

/** The account overview now lives in My profile's Personal tab. Kept so old links, bookmarks and emails still work. */
export default function AccountPage() {
  redirect("/profile/personal");
}
