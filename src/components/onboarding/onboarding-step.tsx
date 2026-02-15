import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface OnboardingStepProps {
  step: number;
  totalSteps: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onNext: () => void;
  onBack?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
}

export function OnboardingStep({
  step,
  totalSteps,
  title,
  subtitle,
  children,
  onNext,
  onBack,
  nextLabel = "Continue",
  nextDisabled = false,
}: OnboardingStepProps) {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12">
      {/* Progress */}
      <div className="mb-8 flex w-full gap-1.5">
        {Array.from({ length: totalSteps }, (_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-500 ${
              i < step
                ? "bg-foreground"
                : i === step
                  ? "bg-foreground/60"
                  : "bg-foreground/10"
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="w-full animate-in fade-in slide-in-from-right-4 duration-300">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        )}
        <div className="mt-8">{children}</div>
      </div>

      {/* Navigation */}
      <div className="mt-12 flex w-full items-center justify-between">
        {onBack ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="gap-1"
          >
            <ChevronLeft size={16} />
            Back
          </Button>
        ) : (
          <div />
        )}
        <Button onClick={onNext} disabled={nextDisabled} className="gap-1">
          {nextLabel}
          {nextLabel !== "Finish" && <ChevronRight size={16} />}
        </Button>
      </div>
    </div>
  );
}
