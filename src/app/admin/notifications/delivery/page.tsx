import { redirect } from "next/navigation";

export default function DeliveryRedirect() {
  redirect("/owner-dashboard/ops/notifications/delivery");
}
