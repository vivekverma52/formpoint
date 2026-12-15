/**
 * Request/response shapes copied from the Platform LLD (fields exactly as the Java records define them).
 * Money is always in paise; format with `rupees()` from lib/format before display.
 */

// ---- auth-service (LIVE) ----
export interface TokenResponse { access_token: string; refresh_token: string; expires_in: number }
export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  phone: string | null;
  dateOfBirth: string; // YYYY-MM-DD
  gender: string | null;
}
export interface LoginRequest { email: string; password: string }
export interface RefreshRequest { refreshToken: string }
export interface VerifyEmailRequest { token: string }
export interface PasswordResetRequestBody { email: string }
export interface PasswordResetConfirmBody { token: string; newPassword: string }

/** One `identity.user_role` row as exposed to a client: an institution- (or global-) scoped role grant. */
export interface ScopedRoleClaim { role: string; scopeType: string; scopeId: string }

/** Claims we read from the access token for display only. The services verify it; the frontend never trusts it. */
export interface TokenClaims { sub: string; exp?: number; email?: string; roles?: string[]; scopedRoles?: ScopedRoleClaim[]; [k: string]: unknown }

export type Role =
  | "STUDENT" | "PARENT" | "CONSULTANT" | "CONSULTANT_MANAGER" | "COLLEGE_ADMIN"
  | "COLLEGE_STAFF" | "OPS" | "DATA_TEAM" | "SUPER_ADMIN";

// ---- auth-service account self-service (LIVE; shapes from the live API doc) ----
/** GET /account/me → AccountProfile. */
export interface AccountMe {
  id: string;
  userType?: string;
  status?: string;
  displayName: string | null;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  preferredLanguage: string | null;
  roles: string[];
  lastLoginAt: string | null;
  dateOfBirth: string | null;
  gender: string | null;
}
/** PUT /account/me → UpdateProfileRequest. Partial update: a null field leaves the stored value unchanged. */
export interface UpdateAccountRequest { displayName: string | null; phone: string | null; preferredLanguage: string | null }
export interface ChangePasswordRequest { currentPassword: string; newPassword: string }
/** Sends a confirmation link to the new address; the email doesn't change until it's confirmed. */
export interface ChangeEmailRequest { newEmail: string; currentPassword: string }
export interface ConfirmEmailChangeRequest { token: string }
/** POST /account/deletion-request (optional body): files a request for admin review; deletes nothing itself. */
export interface DeletionRequest { reason: string | null }
/** GET /account/devices → DeviceSummary[]. */
export interface AccountDevice { id: string; platform: string; appVersion: string | null; lastSeenAt: string; createdAt: string }

// ---- autofill-service (LIVE) ----
export interface RefOption { code: string; name: string }
/** /ref/* rows come back as {id, name} (states/categories: codes, districts/boards: UUIDs) or {code, name} (streams). */
export function toRefOptions(rows: unknown): RefOption[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r: { id?: unknown; code?: unknown; name?: unknown }) => ({ code: String(r?.code ?? r?.id ?? ""), name: String(r?.name ?? "") }))
    .filter((o) => o.code && o.name);
}
export interface CollegeSummary {
  id: string; slug: string; name: string; shortName: string;
  institutionType: string; ownership: string;
  stateCode: string; stateName: string; districtName: string;
  isPartner: boolean; verificationStatus: string;
}
/** GET /colleges/{id} → CollegeDetail (404 if not found). */
export interface CollegeDetail extends CollegeSummary {
  addressLine: string | null;
  pincode: string | null;
  websiteUrl: string | null;
  email: string | null;
  phone: string | null;
  establishedYear: number | null;
}
/** POST /colleges/{id}/claim → ClaimRequestInput. Public: no account needed; lands in the admin claims queue. */
export interface ClaimRequestInput { claimantName: string; claimantEmail: string; claimantPhone: string; roleAtInstitution: string; message: string }

// ---- autofill-service: college search, courses, offers (PLANNED: proposed contract, may still move) ----
export type StudyMode = "FULL_TIME" | "PART_TIME" | "ONLINE" | "DISTANCE";
export type AdmissionProcess = "ENTRANCE" | "MERIT" | "DIRECT" | "MANAGEMENT_QUOTA";
export interface MatchingCourse {
  courseId: string; name: string; degreeName: string; mode: string; admissionProcess: string;
  qualifyingExams: string[]; feeFromPaise: number | null;
}
/** GET /colleges/search → CollegeSearchResult[]: a superset of CollegeSummary. */
export interface CollegeSearchResult extends CollegeSummary { matchingCourses?: MatchingCourse[] }
export interface CourseFee {
  academicYear: string; categoryCode: string | null; quota: string; yearOfStudy: number;
  component: string; amountPaise: number; isRefundable: boolean;
}
/** GET /colleges/{id}/courses → CourseDetail[]. */
export interface CourseDetail {
  id: string; name: string; degreeName: string; specializationName: string | null;
  mode: StudyMode | string; durationMonths: number | null; intake: number | null;
  admissionProcess: AdmissionProcess | string; applicationOpen: boolean;
  qualifyingExams: { examCode: string; minScore: number | null }[];
  feeByYear: CourseFee[];
}
/** GET /colleges/{id}/offers → OfferSummary[] (public discount banners). */
export interface OfferSummary {
  id: string; name: string; appliesTo: "REGISTRATION_FEE" | "FIRST_YEAR_FEE" | string;
  discountType: "PERCENT" | "FLAT" | string; discountValue: number; maxDiscountPaise: number | null; validTo: string | null;
}

// ---- autofill-service: exam catalog (LIVE) ----
export type CycleStatus = "UPCOMING" | "OPEN" | "CLOSED";
/** GET /exams → ExamSummary[]. Cycle timing lives on the summary (there is no separate cycle object). */
export interface ExamSummary {
  code: string; name: string; shortName: string; stream: string; examType: string; level: string;
  conductedBy: string; officialUrl: string; formLink: string;
  formOpensAt: string | null; formClosesAt: string | null; examStartDate: string | null;
  cycleStatus: CycleStatus | null;
  /** What to show next to an exam: "autofill available", "partial support" or "fill manually on the portal". */
  extension: { tier: "AUTOFILL" | "GUIDED" | "MANUAL_ONLY" | null; recommend: boolean; message: string } | null;
  /**
   * NOT in the API doc today. Reward claims and document variants need it, but /exams doesn't return it yet.
   * Read when present so those features switch on as soon as the backend adds it.
   */
  examCycleId?: string | null;
}
export interface DocumentSpec { docType: string; format: string; minKb: number; maxKb: number; widthPx: number; heightPx: number; notes: string }
/** GET /exams/{code} → ExamDetail. eligibilityJson is raw jsonb text. */
export interface ExamDetail { summary: ExamSummary; eligibilityJson: string | null; documents: DocumentSpec[] }

// ---- autofill-service: student profile (LIVE) ----
export type AddressType = "PERMANENT" | "CORRESPONDENCE";
export type EducationLevel = "CLASS_10" | "CLASS_12" | "DIPLOMA" | "UG" | "PG";
/** Saved addresses come back (AddressDto) with the district *name* (`district`), not its id. */
export interface Address { type?: AddressType; line1: string; line2: string; city: string; districtId: string | null; district?: string | null; taluka: string; village: string; stateCode: string; stateName?: string | null; pincode: string }
export interface Education {
  /** EducationDto returns the board *name* (`boardName`), not its id. */
  level?: EducationLevel; boardId: string | null; boardName?: string | null; universityName: string; institutionName: string; passingYear: number | null;
  resultStatus: string | null; marksType: string | null; marksObtained: number | null; marksMax: number | null; percentage: number | null;
}
export interface ProfileDocument { docType: string; documentId: string; status: string }
/** GET /autofill-profile → AutofillProfile (PII decrypted server-side; never log it whole). */
export interface AutofillProfile {
  studentId: string; fullName: string; fatherName: string | null; motherName: string | null;
  email: string | null; phone: string | null; dateOfBirth: string | null; gender: string | null;
  categoryCode: string | null; subCategory: string | null; isPwd: boolean; pwdType: string | null; pwdPercent: number | null;
  nationality: string | null; domicileStateCode: string | null; domicileStateName: string | null;
  religion: string | null; minorityStatus: string | null; panNumber: string | null; dlNumber: string | null;
  bloodGroup: string | null; maritalStatus: string | null; parentAltPhone: string | null; annualFamilyIncomeInr: number | null;
  addresses: (Address & { type: AddressType })[];
  education: (Education & { level: EducationLevel })[];
  documents: ProfileDocument[];
}
/** PUT /autofill-profile/core → ProfileUpdateRequest. FULL OVERWRITE: always send every field. */
export interface ProfileUpdateRequest {
  fullName: string | null; fatherName: string | null; motherName: string | null; dateOfBirth: string | null; gender: string | null;
  categoryCode: string | null; subCategory: string | null; isPwd: boolean; pwdType: string | null; pwdPercent: number | null;
  domicileStateCode: string | null; religion: string | null; minorityStatus: string | null;
  /** Write-only; null leaves the stored hash untouched. We never collect it in the UI. */
  aadhaarNumber: null;
  panNumber: string | null; dlNumber: string | null; bloodGroup: string | null; maritalStatus: string | null;
  parentAltPhone: string | null; annualFamilyIncomeInr: number | null;
}
/** GET /entrance-scores → EntranceScoreDto[] (rollNumber is write-only, never returned). */
export interface EntranceScore { examCode: string; examYear: number; session: string; score: number | null; percentile: number | null; rankOverall: number | null; rankCategory: number | null }
/** PUT /entrance-scores/{examCode}: upsert keyed by (examCode, examYear, session); year/session go in the body. */
export interface EntranceScoreUpdateRequest {
  examYear: number; session: string; rollNumber: string | null;
  score: number | null; percentile: number | null; rankOverall: number | null; rankCategory: number | null;
}

// ---- document-service (LIVE) ----
export const DOC_TYPES = [
  "PHOTO", "SIGNATURE", "THUMB_IMPRESSION", "MARKSHEET_10", "MARKSHEET_12", "CATEGORY_CERT",
  "PWD_CERT", "DOMICILE_CERT", "ID_PROOF", "EXAM_CONFIRMATION", "OTHER",
] as const;
export type DocType = (typeof DOC_TYPES)[number];
export interface UploadResponse { documentId: string; docType: string; mimeType: string; sizeBytes: number; widthPx: number; heightPx: number; status: string }

// ---- payment-service: wallet & reward points (PLANNED: proposed contract) ----
/** GET /wallet. */
export interface Wallet { pointsBalance: number; pointsValueInrPaise: number }
/** GET /wallet/transactions → { transactions }. type is POINTS_CREDIT / POINTS_DEBIT…; referenceType says why (PROFILE_COMPLETION, REWARD_CLAIM, APPLICATION…). */
export interface WalletTransaction { transactionId: string; type: string; referenceType: string | null; points: number; description: string | null; occurredAt: string }
/** One-time bonus for a complete profile (payment-service PROFILE_COMPLETION credit). */
export const PROFILE_BONUS_POINTS = 100;
/** POST /reward-claims: files a claim for review; never auto-credits. */
export interface RewardClaimRequest { examCycleId: string; documentId: string; fillSessionId: string | null }
export interface RewardClaimResponse { claimId: string; status: string }

// ---- payment-service (PLANNED: contract is final per the LLD) ----
export interface PriceQuote {
  quoteId: string;
  grossPaise: number;
  couponDiscountPaise: number;
  walletRedeemedPaise: number;
  finalPaise: number;
  appliedCouponCode: string | null;
  walletBalancePaise: number;
}
export interface ApplicationWithQuote { applicationId: string; status: string; quote: PriceQuote }
/** GET /applications/{id}: status poll after returning from the gateway. */
export interface ApplicationStatus { applicationId: string; status: string; applicationNo: string | null; submittedAt: string | null; receiptAvailable: boolean }
export interface CheckoutResponse {
  paymentOrderId: string; amountPaise: number; gateway: "RAZORPAY"; gatewayOrderId: string; gatewayKeyId: string;
}
