"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { container } from "@/infrastructure/config/container";
import { AccountDetailsStep } from "@/presentation/components/onboarding/AccountDetailsStep";
import { OtpVerificationStep } from "@/presentation/components/onboarding/OtpVerificationStep";
import { SignupFormView } from "@/presentation/components/onboarding/SignupFormView";

type RegisterStep = "email" | "otp" | "details";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = React.useState<RegisterStep>("email");
  const [email, setEmail] = React.useState("");
  const [registrationTicket, setRegistrationTicket] = React.useState("");

  if (step === "email") {
    return (
      <SignupFormView
        defaultEmail={email}
        onSubmitEmail={(submittedEmail) => {
          setEmail(submittedEmail);
          setStep("otp");
        }}
      />
    );
  }

  if (step === "otp") {
    return (
      <OtpVerificationStep
        email={email}
        onBack={() => setStep("email")}
        onVerify={(_code, ticket) => {
          setRegistrationTicket(ticket);
          setStep("details");
        }}
      />
    );
  }

  return (
    <AccountDetailsStep
      email={email}
      registrationTicket={registrationTicket}
      onBack={() => setStep("otp")}
      onComplete={async ({ password }) => {
        try {
          await container.repositories.auth.login({
            email: email.trim(),
            password,
          });
          router.replace("/onboarding");
        } catch {
          router.replace("/login");
        }
      }}
    />
  );
}
