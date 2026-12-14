import { Camera, GraduationCap, MapPin, PenLine, School, UserRound, type LucideIcon } from "lucide-react";

/** Icon per completeness item (keys from lib/profile completeness()). */
export const SECTION_ICON: Record<string, LucideIcon> = {
  personal: UserRound,
  address: MapPin,
  class10: School,
  class12: GraduationCap,
  photo: Camera,
  signature: PenLine,
};
