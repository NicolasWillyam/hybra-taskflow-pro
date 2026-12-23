"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { OnboardingShell } from "@/presentation/components/onboarding/OnboardingShell";
import {
  VALID_STEPS,
  type OnboardingStep,
  type WorkspaceFormData,
} from "@/presentation/components/onboarding/onboarding.types";
import { WorkspaceSetupStep } from "@/presentation/components/onboarding/WorkspaceSetupStep";
import { TemplateSelectStep } from "@/presentation/components/onboarding/TemplateSelectStep";
import { WorkTypeStep } from "@/presentation/components/onboarding/WorkTypeStep";
import { CreateProjectForm } from "@/presentation/components/projects/CreateProjectForm";

function OnboardingFlowContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawStep = searchParams.get("step") as OnboardingStep | null;
  const step: OnboardingStep =
    rawStep && VALID_STEPS.includes(rawStep) ? rawStep : "site";

  const [workspaceData, setWorkspaceData] =
    React.useState<WorkspaceFormData | null>(null);
  const [workType, setWorkType] = React.useState<string>("Design");
  const [templateId, setTemplateId] =
    React.useState<string>("web-design-process");

  const goToStep = React.useCallback(
    (nextStep: OnboardingStep) => {
      router.push(`/onboarding?step=${nextStep}`);
    },
    [router],
  );

  return (
    <OnboardingShell step={step}>
      {step === "site" ? (
        <WorkspaceSetupStep
          initialData={workspaceData}
          onLoaded={setWorkspaceData}
          onContinue={(saved) => {
            setWorkspaceData(saved);
            goToStep("work");
          }}
        />
      ) : step === "work" ? (
        <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
          <WorkTypeStep
            selected={workType}
            onSelect={(selectedWork) => {
              setWorkType(selectedWork);
              goToStep("template");
            }}
          />
        </div>
      ) : step === "template" ? (
        <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
          <TemplateSelectStep
            defaultTemplateId={templateId}
            workTypeLabel={workType}
            onBack={() => goToStep("work")}
            onContinue={(tpl) => {
              setTemplateId(tpl);
              goToStep("create-project");
            }}
          />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
          <CreateProjectForm
            workspaceId={workspaceData?.id}
            selectedWorkspace={
              workspaceData?.id
                ? {
                    id: workspaceData.id,
                    name: workspaceData.name,
                  }
                : null
            }
            workTypeLabel={workType}
            initialTemplate={
              templateId === "kanban"
                ? "Kanban"
                : templateId === "scrum"
                  ? "Scrum"
                  : "Web design process"
            }
            onBack={() => goToStep("template")}
          />
        </div>
      )}
    </OnboardingShell>
  );
}

export default function OnboardingFlowPage() {
  return (
    <React.Suspense fallback={null}>
      <OnboardingFlowContent />
    </React.Suspense>
  );
}
