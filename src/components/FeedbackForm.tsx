import React, {useMemo, useRef, useState} from "react";
import {AlertCircle, CheckCircle2, Loader2, RotateCcw, Send} from "lucide-react";
import {BRAND_CONFIG} from "../config/feedbackConfig";
import type {
  ClassExperienceOption,
  FeedbackFieldKey,
  FeedbackFormValues,
  FeedbackSubmissionPayload,
  FeedbackValidationErrors,
  TriStateOption,
} from "../types/feedback";
import {
  generateRequestId,
  submitFeedbackViaHiddenIframe,
  SubmissionError,
} from "../utils/appsScriptSubmit";
import {extractRoutingMetadataFromUrl} from "../utils/urlRouting";
import {
  FieldError,
  QuestionHeader,
  RadioOptionGroup,
  RatingScale,
} from "./QuestionControls";

const CLASS_EXPERIENCE_OPTIONS: readonly ClassExperienceOption[] = [
  "Excellent",
  "Very Good",
  "Good",
  "Fair",
  "Poor",
];

const TRI_STATE_OPTIONS: readonly TriStateOption[] = ["Yes", "No", "Maybe"];

const INITIAL_VALUES: FeedbackFormValues = {
  classExperience: "",
  facilitatorDeliveryRating: null,
  facilitatorEngagementRating: null,
  learningConfidence: "",
  learningApplication: "",
  honestFeedback: "",
  suggestedImprovements: "",
  studentEmail: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateFeedbackForm(
  values: FeedbackFormValues
): FeedbackValidationErrors {
  const errors: FeedbackValidationErrors = {};

  if (!values.classExperience) {
    errors.classExperience = "Please select how today's class has been so far.";
  }

  if (
    values.facilitatorDeliveryRating === null ||
    values.facilitatorDeliveryRating < 1 ||
    values.facilitatorDeliveryRating > 10
  ) {
    errors.facilitatorDeliveryRating =
      "Please select a delivery rating between 1 and 10.";
  }

  if (
    values.facilitatorEngagementRating === null ||
    values.facilitatorEngagementRating < 1 ||
    values.facilitatorEngagementRating > 10
  ) {
    errors.facilitatorEngagementRating =
      "Please select an engagement rating between 1 and 10.";
  }

  if (!values.learningConfidence) {
    errors.learningConfidence =
      "Please indicate whether you are learning and getting confident in your skills.";
  }

  if (!values.learningApplication) {
    errors.learningApplication =
      "Please indicate whether you will be able to apply what you learnt today.";
  }

  if (!values.honestFeedback.trim()) {
    errors.honestFeedback =
      "Please share your honest feedback about the training/facilitator.";
  }

  if (!values.suggestedImprovements.trim()) {
    errors.suggestedImprovements =
      "Please share what you would like to change about the training/facilitator.";
  }

  const trimmedEmail = values.studentEmail.trim();
  if (!trimmedEmail) {
    errors.studentEmail =
      "Please enter the email address you used when you enrolled.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.studentEmail = "Please enter a valid email address.";
  }

  return errors;
}

export function FeedbackForm() {
  // Capture and freeze facilitator/cohort URL metadata once on mount.
  // Never exposed as editable fields and preserved across submissions.
  const routingMetadata = useMemo(() => extractRoutingMetadataFromUrl(), []);

  const [values, setValues] = useState<FeedbackFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FeedbackValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);

  const submittingLockRef = useRef(false);
  const formTopRef = useRef<HTMLDivElement>(null);

  const fieldRefs: Record<
    FeedbackFieldKey,
    React.RefObject<HTMLDivElement | null>
  > = {
    classExperience: useRef<HTMLDivElement>(null),
    facilitatorDeliveryRating: useRef<HTMLDivElement>(null),
    facilitatorEngagementRating: useRef<HTMLDivElement>(null),
    learningConfidence: useRef<HTMLDivElement>(null),
    learningApplication: useRef<HTMLDivElement>(null),
    honestFeedback: useRef<HTMLDivElement>(null),
    suggestedImprovements: useRef<HTMLDivElement>(null),
    studentEmail: useRef<HTMLDivElement>(null),
  };

  const clearFieldError = (field: FeedbackFieldKey) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = {...prev};
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingLockRef.current || isSubmitting) {
      return;
    }

    const validationErrors = validateFeedbackForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(
        "Please complete all required questions highlighted below before submitting."
      );

      const orderedKeys: FeedbackFieldKey[] = [
        "classExperience",
        "facilitatorDeliveryRating",
        "facilitatorEngagementRating",
        "learningConfidence",
        "learningApplication",
        "honestFeedback",
        "suggestedImprovements",
        "studentEmail",
      ];
      const firstInvalid = orderedKeys.find((key) => validationErrors[key]);
      if (firstInvalid) {
        fieldRefs[firstInvalid].current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const payload: FeedbackSubmissionPayload = {
      requestId: generateRequestId(),
      token: routingMetadata.routingToken,
      routingToken: routingMetadata.routingToken,
      metadata: {
        program: routingMetadata.program,
        cohort: routingMetadata.cohort,
        session: routingMetadata.session,
        referrerQueryParams: routingMetadata.referrerQueryParams,
      },
      classExperience: values.classExperience as Exclude<
        FeedbackFormValues["classExperience"],
        ""
      >,
      facilitatorDeliveryRating: values.facilitatorDeliveryRating as number,
      facilitatorEngagementRating: values.facilitatorEngagementRating as number,
      learningConfidence: values.learningConfidence as Exclude<
        FeedbackFormValues["learningConfidence"],
        ""
      >,
      learningApplication: values.learningApplication as Exclude<
        FeedbackFormValues["learningApplication"],
        ""
      >,
      honestFeedback: values.honestFeedback.trim(),
      suggestedImprovements: values.suggestedImprovements.trim(),
      studentEmail: values.studentEmail.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      await submitFeedbackViaHiddenIframe(payload);
      // Clear form ONLY after confirmed backend success
      setValues(INITIAL_VALUES);
      setErrors({});
      setSubmitError(null);
      setIsSubmitted(true);
      formTopRef.current?.scrollIntoView({behavior: "smooth", block: "start"});
    } catch (error) {
      const message =
        error instanceof SubmissionError
          ? error.message
          : "An unexpected error occurred while submitting your feedback. Please try again.";
      setSubmitError(message);
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmitAnother = () => {
    setIsSubmitted(false);
    setSubmitError(null);
    setErrors({});
    setValues(INITIAL_VALUES);
    formTopRef.current?.scrollIntoView({behavior: "smooth", block: "start"});
  };

  return (
    <div ref={formTopRef} className="w-full max-w-[780px] mx-auto">
      {/* Classic Airy Editorial Header on Light Lavender Surface */}
      <header className="mb-8 sm:mb-10 text-center px-2">
        <div className="mb-6 flex justify-center">
          {!logoLoadFailed ? (
            <img
              src={BRAND_CONFIG.LOGO_URL}
              alt="10AI School"
              referrerPolicy="no-referrer"
              onError={() => setLogoLoadFailed(true)}
              className="h-11 sm:h-13 w-auto max-w-[230px] object-contain"
            />
          ) : (
            <span className="font-ui text-2xl font-extrabold tracking-tight text-[#10142A]">
              <span className="text-brand-gradient">10AI</span> School
            </span>
          )}
        </div>

        <h1 className="font-editorial text-[34px] sm:text-[44px] font-semibold tracking-[-0.015em] text-[#10142A] text-balance leading-[1.12]">
          Student{" "}
          <span className="italic font-semibold text-brand-gradient pr-1">
            Feedback
          </span>{" "}
          Form
        </h1>

        <div
          className="mx-auto mt-4 h-[2px] w-16 rounded-full bg-gradient-to-r from-[#EC4899] via-[#8B5CF6] to-[#2563EB] opacity-80"
          aria-hidden="true"
        />

        <p className="mx-auto mt-4 max-w-[58ch] text-[15px] sm:text-base leading-relaxed text-[#3B4262]">
          {BRAND_CONFIG.FORM_SUBTITLE}
        </p>
      </header>

      {/* Sleek Dark-Navy Frosted Glassmorphism Form Container */}
      <div className="navy-glass-shell">
        <div className="navy-glass-card overflow-hidden">
          {isSubmitted ? (
            <section
              aria-live="polite"
              className="px-6 py-14 sm:px-12 sm:py-16 text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#DB2777]/22 via-[#7C3AED]/26 to-[#2563EB]/24 border border-[#C084FC]/35 text-[#E9D5FF] shadow-[0_12px_30px_-8px_rgba(124,58,237,0.45)]">
                <CheckCircle2 className="h-8 w-8 text-[#F472B6]" aria-hidden="true" />
              </div>

              <h2 className="mt-6 font-editorial text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Thank{" "}
                <span className="italic text-brand-gradient-light pr-0.5">
                  You
                </span>
              </h2>

              <p className="mx-auto mt-4 max-w-[50ch] text-[15px] sm:text-base leading-relaxed text-[#D8DFF6]">
                {BRAND_CONFIG.SUCCESS_MESSAGE}
              </p>

              <div className="mt-9">
                <button
                  type="button"
                  onClick={handleSubmitAnother}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-6 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:border-[#C084FC]/60 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12162D] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Submit another response</span>
                </button>
              </div>
            </section>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="divide-y divide-white/[0.08]"
            >
              {/* Question 1 */}
              <div
                ref={fieldRefs.classExperience}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={1}
                  title="How has today's class been so far?"
                  labelId="q1-label"
                />
                <RadioOptionGroup
                  name="classExperience"
                  options={CLASS_EXPERIENCE_OPTIONS}
                  value={values.classExperience}
                  disabled={isSubmitting}
                  labelledBy="q1-label"
                  describedBy={errors.classExperience ? "q1-error" : undefined}
                  hasError={Boolean(errors.classExperience)}
                  onChange={(val) => {
                    setValues((prev) => ({...prev, classExperience: val}));
                    clearFieldError("classExperience");
                  }}
                />
                <FieldError id="q1-error" message={errors.classExperience} />
              </div>

              {/* Question 2 */}
              <div
                ref={fieldRefs.facilitatorDeliveryRating}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={2}
                  title="Overall, how would you rate the training facilitator's delivery of today's class?"
                  labelId="q2-label"
                />
                <RatingScale
                  name="facilitatorDeliveryRating"
                  value={values.facilitatorDeliveryRating}
                  disabled={isSubmitting}
                  labelledBy="q2-label"
                  describedBy={
                    errors.facilitatorDeliveryRating ? "q2-error" : undefined
                  }
                  hasError={Boolean(errors.facilitatorDeliveryRating)}
                  onChange={(rating) => {
                    setValues((prev) => ({
                      ...prev,
                      facilitatorDeliveryRating: rating,
                    }));
                    clearFieldError("facilitatorDeliveryRating");
                  }}
                />
                <FieldError
                  id="q2-error"
                  message={errors.facilitatorDeliveryRating}
                />
              </div>

              {/* Question 3 */}
              <div
                ref={fieldRefs.facilitatorEngagementRating}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={3}
                  title="Rate the facilitator based on his/her engagement in today's class."
                  labelId="q3-label"
                />
                <RatingScale
                  name="facilitatorEngagementRating"
                  value={values.facilitatorEngagementRating}
                  disabled={isSubmitting}
                  labelledBy="q3-label"
                  describedBy={
                    errors.facilitatorEngagementRating ? "q3-error" : undefined
                  }
                  hasError={Boolean(errors.facilitatorEngagementRating)}
                  onChange={(rating) => {
                    setValues((prev) => ({
                      ...prev,
                      facilitatorEngagementRating: rating,
                    }));
                    clearFieldError("facilitatorEngagementRating");
                  }}
                />
                <FieldError
                  id="q3-error"
                  message={errors.facilitatorEngagementRating}
                />
              </div>

              {/* Question 4 */}
              <div
                ref={fieldRefs.learningConfidence}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={4}
                  title="Are you learning and getting confident in your skills?"
                  labelId="q4-label"
                />
                <RadioOptionGroup
                  name="learningConfidence"
                  options={TRI_STATE_OPTIONS}
                  value={values.learningConfidence}
                  disabled={isSubmitting}
                  labelledBy="q4-label"
                  describedBy={
                    errors.learningConfidence ? "q4-error" : undefined
                  }
                  hasError={Boolean(errors.learningConfidence)}
                  columns="three"
                  onChange={(val) => {
                    setValues((prev) => ({...prev, learningConfidence: val}));
                    clearFieldError("learningConfidence");
                  }}
                />
                <FieldError id="q4-error" message={errors.learningConfidence} />
              </div>

              {/* Question 5 */}
              <div
                ref={fieldRefs.learningApplication}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={5}
                  title="Will you be able to apply what you have learnt in today's class?"
                  labelId="q5-label"
                />
                <RadioOptionGroup
                  name="learningApplication"
                  options={TRI_STATE_OPTIONS}
                  value={values.learningApplication}
                  disabled={isSubmitting}
                  labelledBy="q5-label"
                  describedBy={
                    errors.learningApplication ? "q5-error" : undefined
                  }
                  hasError={Boolean(errors.learningApplication)}
                  columns="three"
                  onChange={(val) => {
                    setValues((prev) => ({...prev, learningApplication: val}));
                    clearFieldError("learningApplication");
                  }}
                />
                <FieldError
                  id="q5-error"
                  message={errors.learningApplication}
                />
              </div>

              {/* Question 6 */}
              <div
                ref={fieldRefs.honestFeedback}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={6}
                  title="What is your honest feedback about the training/facilitator?"
                  htmlFor="honestFeedback"
                  labelId="q6-label"
                />
                <textarea
                  id="honestFeedback"
                  name="honestFeedback"
                  rows={4}
                  required
                  disabled={isSubmitting}
                  value={values.honestFeedback}
                  aria-required="true"
                  aria-invalid={Boolean(errors.honestFeedback)}
                  aria-describedby={
                    errors.honestFeedback ? "q6-error" : undefined
                  }
                  placeholder="Share your honest thoughts on what worked well or stood out in today's session..."
                  onChange={(e) => {
                    setValues((prev) => ({
                      ...prev,
                      honestFeedback: e.target.value,
                    }));
                    clearFieldError("honestFeedback");
                  }}
                  className={`mt-3.5 w-full rounded-xl border bg-white/[0.045] px-4 py-3 text-[15px] leading-relaxed tracking-[0.005em] text-[#F8FAFC] placeholder:text-[#8E98BE] transition-all duration-150 focus:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#A855F7]/35 disabled:cursor-not-allowed disabled:opacity-60 ${
                    errors.honestFeedback
                      ? "border-[#FB7185]/60 focus:border-[#FB7185]"
                      : "border-white/[0.12] focus:border-[#C084FC]"
                  }`}
                />
                <FieldError id="q6-error" message={errors.honestFeedback} />
              </div>

              {/* Question 7 */}
              <div
                ref={fieldRefs.suggestedImprovements}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={7}
                  title="What would you like to change about the training/facilitator?"
                  htmlFor="suggestedImprovements"
                  labelId="q7-label"
                />
                <textarea
                  id="suggestedImprovements"
                  name="suggestedImprovements"
                  rows={4}
                  required
                  disabled={isSubmitting}
                  value={values.suggestedImprovements}
                  aria-required="true"
                  aria-invalid={Boolean(errors.suggestedImprovements)}
                  aria-describedby={
                    errors.suggestedImprovements ? "q7-error" : undefined
                  }
                  placeholder="Tell us anything that could make the class clearer, more engaging, or more impactful..."
                  onChange={(e) => {
                    setValues((prev) => ({
                      ...prev,
                      suggestedImprovements: e.target.value,
                    }));
                    clearFieldError("suggestedImprovements");
                  }}
                  className={`mt-3.5 w-full rounded-xl border bg-white/[0.045] px-4 py-3 text-[15px] leading-relaxed tracking-[0.005em] text-[#F8FAFC] placeholder:text-[#8E98BE] transition-all duration-150 focus:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#A855F7]/35 disabled:cursor-not-allowed disabled:opacity-60 ${
                    errors.suggestedImprovements
                      ? "border-[#FB7185]/60 focus:border-[#FB7185]"
                      : "border-white/[0.12] focus:border-[#C084FC]"
                  }`}
                />
                <FieldError
                  id="q7-error"
                  message={errors.suggestedImprovements}
                />
              </div>

              {/* Question 8 */}
              <div
                ref={fieldRefs.studentEmail}
                className="px-6 py-7 sm:px-10 sm:py-8"
              >
                <QuestionHeader
                  number={8}
                  title="Email for further support."
                  htmlFor="studentEmail"
                  labelId="q8-label"
                />
                <p
                  id="q8-helper"
                  className="mt-1.5 text-sm tracking-[0.005em] text-[#A8B2D8]"
                >
                  Make sure it's the email you used when you enrolled.
                </p>
                <input
                  id="studentEmail"
                  name="studentEmail"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={values.studentEmail}
                  aria-required="true"
                  aria-invalid={Boolean(errors.studentEmail)}
                  aria-describedby={
                    errors.studentEmail ? "q8-helper q8-error" : "q8-helper"
                  }
                  placeholder="you@example.com"
                  onChange={(e) => {
                    setValues((prev) => ({
                      ...prev,
                      studentEmail: e.target.value,
                    }));
                    clearFieldError("studentEmail");
                  }}
                  className={`mt-3 w-full min-h-[48px] rounded-xl border bg-white/[0.045] px-4 py-2.5 text-[15px] tracking-[0.005em] text-[#F8FAFC] placeholder:text-[#8E98BE] transition-all duration-150 focus:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#A855F7]/35 disabled:cursor-not-allowed disabled:opacity-60 ${
                    errors.studentEmail
                      ? "border-[#FB7185]/60 focus:border-[#FB7185]"
                      : "border-white/[0.12] focus:border-[#C084FC]"
                  }`}
                />
                <FieldError id="q8-error" message={errors.studentEmail} />
              </div>

              {/* Submission Footer */}
              <div className="px-6 py-7 sm:px-10 sm:py-8 bg-white/[0.025]">
                {submitError && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-xl border border-[#FB7185]/40 bg-[#F43F5E]/12 px-4 py-3.5 text-sm text-[#FECDD3]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{submitError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs sm:text-[13px] tracking-[0.005em] text-[#A8B2D8]">
                    All questions marked with{" "}
                    <span className="text-[#F472B6] font-semibold">*</span> are
                    required.
                  </p>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="classic-gradient-btn inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl px-8 py-3 text-[15px] font-semibold tracking-[0.01em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12162D] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Submitting feedback...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>Submit Feedback</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      <footer className="mt-7 text-center text-xs tracking-[0.01em] text-[#5B6382]">
        &copy; {new Date().getFullYear()} {BRAND_CONFIG.SCHOOL_NAME}
      </footer>
    </div>
  );
}
