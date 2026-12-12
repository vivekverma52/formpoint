/** Dummy data for the Super Admin / owner dashboard. Swap for API calls later. */

export type CollegeStatus = "partner" | "pending" | "inactive";

export interface DummyCollege {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  status: CollegeStatus;
  contactName: string;
  contactEmail: string;
  students: number;
  onboardedAt: string | null;
}

export interface OverviewStats {
  totalColleges: number;
  partnerColleges: number;
  totalRegistrations: number;
  pendingOnboards: number;
  activeAdmins: number;
  monthlyGrowthPct: number;
}

export const overviewStats: OverviewStats = {
  totalColleges: 1284,
  partnerColleges: 86,
  totalRegistrations: 15420,
  pendingOnboards: 12,
  activeAdmins: 4,
  monthlyGrowthPct: 8.4,
};

export const recentActivity = [
  { id: "a1", title: "NIT Trichy marked as partner", time: "2h ago", tone: "green" as const },
  { id: "a2", title: "Onboard request from VIT Vellore", time: "5h ago", tone: "amber" as const },
  { id: "a3", title: "312 new student registrations", time: "Yesterday", tone: "blue" as const },
  { id: "a4", title: "BITS Pilani contact updated", time: "Yesterday", tone: "neutral" as const },
  { id: "a5", title: "Amity Noida set inactive", time: "2d ago", tone: "red" as const },
];

export const colleges: DummyCollege[] = [
  { id: "1", name: "NIT Trichy", code: "NITT", city: "Tiruchirappalli", state: "Tamil Nadu", status: "partner", contactName: "Dr. Meena Rao", contactEmail: "dean@nitt.edu", students: 420, onboardedAt: "2025-09-12" },
  { id: "2", name: "VIT Vellore", code: "VIT", city: "Vellore", state: "Tamil Nadu", status: "pending", contactName: "Arun Krishnan", contactEmail: "partnerships@vit.ac.in", students: 0, onboardedAt: null },
  { id: "3", name: "BITS Pilani", code: "BITS", city: "Pilani", state: "Rajasthan", status: "partner", contactName: "Priya Sharma", contactEmail: "admin@pilani.bits-pilani.ac.in", students: 310, onboardedAt: "2025-08-01" },
  { id: "4", name: "Manipal Institute of Technology", code: "MIT-M", city: "Manipal", state: "Karnataka", status: "partner", contactName: "Suresh Nayak", contactEmail: "admissions@manipal.edu", students: 268, onboardedAt: "2025-07-18" },
  { id: "5", name: "Amity University Noida", code: "AMITY", city: "Noida", state: "Uttar Pradesh", status: "inactive", contactName: "Neha Gupta", contactEmail: "college@amity.edu", students: 54, onboardedAt: "2025-03-22" },
  { id: "6", name: "SRM Institute of Science and Technology", code: "SRM", city: "Chennai", state: "Tamil Nadu", status: "pending", contactName: "Karthik Iyer", contactEmail: "liaison@srmist.edu.in", students: 0, onboardedAt: null },
  { id: "7", name: "IIIT Hyderabad", code: "IIITH", city: "Hyderabad", state: "Telangana", status: "partner", contactName: "Ananya Reddy", contactEmail: "outreach@iiit.ac.in", students: 198, onboardedAt: "2025-10-05" },
  { id: "8", name: "Delhi Technological University", code: "DTU", city: "New Delhi", state: "Delhi", status: "partner", contactName: "Rohit Malhotra", contactEmail: "dean@dtu.ac.in", students: 241, onboardedAt: "2025-06-30" },
  { id: "9", name: "Jadavpur University", code: "JU", city: "Kolkata", state: "West Bengal", status: "pending", contactName: "Soma Banerjee", contactEmail: "registrar@jadavpuruniversity.in", students: 0, onboardedAt: null },
  { id: "10", name: "COEP Technological University", code: "COEP", city: "Pune", state: "Maharashtra", status: "partner", contactName: "Vikram Deshmukh", contactEmail: "principal@coep.ac.in", students: 176, onboardedAt: "2025-11-02" },
];

export const dummyProfile = {
  name: "Super Admin",
  title: "Platform owner",
  org: "FormPoint",
  phone: "+91 98765 43210",
  timezone: "Asia/Kolkata",
};
