import { redirect } from "next/navigation";

export default function NotificationsRedirect() {
  redirect("/owner-dashboard/ops/notifications/templates");
}
