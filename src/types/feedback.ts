export type ClassExperienceOption =
  | "Excellent"
  | "Very Good"
  | "Good"
  | "Fair"
  | "Poor";

export type TriStateOption = "Yes" | "No" | "Maybe";

export interface FeedbackFormValues {
  classExperience: ClassExperienceOption | "";
  facilitatorDeliveryRating: number | null;
  facilitatorEngagementRating: number | null;
  learningConfidence: TriStateOption | "";
  learningApplication: TriStateOption | "";
  honestFeedback: string;
  suggestedImprovements: string;
  studentEmail: string;
}

export type FeedbackFieldKey = keyof FeedbackFormValues;

export type FeedbackValidationErrors = Partial<Record<FeedbackFieldKey, string>>;

export interface RoutingMetadata {
  routingToken: string;
  program: string | null;
  cohort: string | null;
  session: string | null;
  referrerQueryParams: Record<string, string>;
}

export interface FeedbackSubmissionPayload {
  requestId: string;
  token: string;
  routingToken: string;
  metadata: {
    program: string | null;
    cohort: string | null;
    session: string | null;
    referrerQueryParams: Record<string, string>;
  };
  classExperience: ClassExperienceOption;
  facilitatorDeliveryRating: number;
  facilitatorEngagementRating: number;
  learningConfidence: TriStateOption;
  learningApplication: TriStateOption;
  honestFeedback: string;
  suggestedImprovements: string;
  studentEmail: string;
  submittedAt: string;
}

export interface AppsScriptResponseMessage {
  source?: string;
  requestId?: string;
  status?: "success" | "error";
  result?: "success" | "error";
  ok?: boolean;
  success?: boolean;
  error?: string;
  message?: string;
}
