import React from "react";
import {AlertCircle, Check} from "lucide-react";

interface QuestionHeaderProps {
  number: number;
  title: string;
  htmlFor?: string;
  labelId?: string;
}

export function QuestionHeader({
  number,
  title,
  htmlFor,
  labelId,
}: QuestionHeaderProps) {
  const content = (
    <span className="flex items-baseline gap-3 text-[15px] sm:text-[16.5px] font-medium tracking-[0.008em] leading-snug text-[#F8FAFC]">
      <span className="tabular-nums font-semibold text-brand-gradient-light shrink-0">
        {number}.
      </span>
      <span>
        {title}
        <span className="text-[#F472B6] ml-1.5" aria-hidden="true">
          *
        </span>
      </span>
    </span>
  );

  if (htmlFor) {
    return (
      <label htmlFor={htmlFor} id={labelId} className="block cursor-pointer">
        {content}
      </label>
    );
  }

  return (
    <div id={labelId} className="block">
      {content}
    </div>
  );
}

export function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-2.5 flex items-center gap-1.5 text-sm font-medium tracking-[0.005em] text-[#FDA4AF]"
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

interface RadioOptionGroupProps<T extends string> {
  name: string;
  options: readonly T[];
  value: T | "";
  onChange: (value: T) => void;
  disabled?: boolean;
  labelledBy: string;
  describedBy?: string;
  hasError?: boolean;
  columns?: "vertical" | "three";
}

export function RadioOptionGroup<T extends string>({
  name,
  options,
  value,
  onChange,
  disabled = false,
  labelledBy,
  describedBy,
  hasError = false,
  columns = "vertical",
}: RadioOptionGroupProps<T>) {
  const containerLayout =
    columns === "three"
      ? "grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3"
      : "grid grid-cols-1 sm:grid-cols-2 gap-2.5";

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-required="true"
      aria-invalid={hasError}
      className={`mt-4 ${containerLayout}`}
    >
      {options.map((option) => {
        const isSelected = value === option;
        return (
          <label
            key={option}
            className={`group relative flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:text-[15px] font-medium tracking-[0.006em] transition-all duration-150 select-none ${
              disabled ? "cursor-not-allowed opacity-60" : ""
            } ${
              isSelected
                ? "border-[#C084FC]/70 bg-gradient-to-r from-[#DB2777]/22 via-[#7C3AED]/26 to-[#2563EB]/22 text-white shadow-[0_8px_22px_-8px_rgba(139,92,246,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]"
                : hasError
                  ? "border-[#FB7185]/45 bg-white/[0.04] text-[#E6E9F8] hover:border-[#C084FC]/50 hover:bg-white/[0.08] hover:text-white"
                  : "border-white/[0.11] bg-white/[0.04] text-[#E2E6F6] hover:border-[#A855F7]/45 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={isSelected}
              disabled={disabled}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            <span className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-150 ${
                  isSelected
                    ? "border-transparent bg-gradient-to-br from-[#EC4899] via-[#8B5CF6] to-[#3B82F6] text-white shadow-[0_2px_8px_rgba(168,85,247,0.5)]"
                    : "border-white/25 bg-white/[0.04] group-hover:border-[#C084FC]/70"
                }`}
              >
                {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span>{option}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

interface RatingScaleProps {
  name: string;
  value: number | null;
  onChange: (rating: number) => void;
  disabled?: boolean;
  labelledBy: string;
  describedBy?: string;
  hasError?: boolean;
}

const SCALE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function RatingScale({
  name,
  value,
  onChange,
  disabled = false,
  labelledBy,
  describedBy,
  hasError = false,
}: RatingScaleProps) {
  return (
    <div className="mt-4">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required="true"
        aria-invalid={hasError}
        className="grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-2"
      >
        {SCALE_VALUES.map((num) => {
          const isSelected = value === num;
          return (
            <button
              key={num}
              type="button"
              role="radio"
              name={name}
              aria-checked={isSelected}
              aria-label={`${num} out of 10${num === 1 ? " (Poor)" : num === 10 ? " (Excellent)" : ""}`}
              disabled={disabled}
              onClick={() => onChange(num)}
              className={`flex min-h-[46px] items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12162D] ${
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              } ${
                isSelected
                  ? "border-transparent bg-gradient-to-br from-[#DB2777] via-[#7C3AED] to-[#2563EB] text-white shadow-[0_8px_20px_-4px_rgba(124,58,237,0.6),inset_0_1px_0_rgba(255,255,255,0.28)]"
                  : hasError
                    ? "border-[#FB7185]/45 bg-white/[0.04] text-[#E6E9F8] hover:border-[#C084FC]/55 hover:bg-white/[0.09] hover:text-white"
                    : "border-white/[0.11] bg-white/[0.04] text-[#DCE2F7] hover:border-[#A855F7]/50 hover:bg-white/[0.09] hover:text-white"
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs sm:text-[13px] font-medium tracking-[0.01em] text-[#A8B2D8]">
        <span>1 — Poor</span>
        <span>10 — Excellent</span>
      </div>
    </div>
  );
}
