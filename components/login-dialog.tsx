"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useActionState, useState, type RefObject } from "react";

import { useAccount } from "@/components/account-provider";
import { FormError, PasswordField, SubmitButton, TextField } from "@/components/form-parts";
import { GoogleLogo } from "@/components/google-logo";
import { Logo } from "@/components/logo";
import { NewTab } from "@/components/new-tab";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { logIn, logInWithGoogle, sendPasswordLink, signUp } from "@/lib/auth-actions";
import type { FormResult } from "@/types";

// "email" is the first screen. Then people either log in or sign up.
export type LoginStep = "email" | "login" | "signup" | "forgot" | "signup-sent" | "forgot-sent";

type Props = {
  open: boolean;
  firstStep: LoginStep;
  next?: string; // where to go after the login, or this page
  onLoggedIn: () => void;
  onClose: () => void;
  opener: RefObject<HTMLElement | null>; // gets the keyboard back when the pop-up closes
};

export function LoginDialog({ open, firstStep, next, onLoggedIn, onClose, opener }: Props) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        finalFocus={opener}
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-none"
        className="max-h-[calc(100dvh-2rem)] no-scrollbar gap-0 overflow-y-auto rounded-4xl p-0 text-base sm:max-w-[30rem]"
      >
        {/* The pop-up's content goes away when it closes, so it always starts fresh. */}
        <LoginSteps firstStep={firstStep} nextPage={next} onLoggedIn={onLoggedIn} />
      </DialogContent>
    </Dialog>
  );
}

const titles: Record<LoginStep, string> = {
  email: "Log in or sign up",
  login: "Welcome back",
  signup: "Create your account",
  forgot: "Forgot your password?",
  "signup-sent": "Check your email",
  "forgot-sent": "Check your email",
};

// Both the sign up form and the Google button can make a new account.
const agreement = (
  <p className="mt-6 text-center text-xs text-muted-foreground">
    By making an account you agree to the <NewTab href="/terms">Terms</NewTab> and say that you are 18 or older. The{" "}
    <NewTab href="/privacy">Privacy</NewTab> page says how we use your details.
  </p>
);

const linkClass =
  "cursor-pointer rounded-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function LoginSteps({
  firstStep,
  nextPage,
  onLoggedIn,
}: Pick<Props, "firstStep" | "onLoggedIn"> & { nextPage?: string }) {
  const pathname = usePathname();
  const [step, setStep] = useState(firstStep);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [existingEmail, setExistingEmail] = useState(""); // an email that already has an account

  // Runs a server action and moves on when it worked.
  function useStep(
    send: (form: FormData) => Promise<FormResult>,
    onDone: () => void,
    onHasAccount?: () => void,
  ) {
    return useActionState(async (_: string, form: FormData) => {
      const result = await send(form);
      if (!result.ok && result.hasAccount && onHasAccount) {
        onHasAccount();
        return "";
      }
      if (!result.ok) return result.error;
      onDone();
      return "";
    }, "");
  }
  const [loginError, loginAction, isLoggingIn] = useStep(logIn, onLoggedIn);
  const [signUpError, signUpAction, isSigningUp] = useStep(
    signUp,
    () => setStep("signup-sent"),
    () => {
      setExistingEmail(email);
      setStep("login");
    },
  );
  const [forgotError, forgotAction, isSending] = useStep(sendPasswordLink, () => setStep("forgot-sent"));

  const emailField = (
    <TextField
      label="Email"
      name="email"
      type="email"
      autoComplete="email"
      required
      autoFocus={!email}
      value={email}
      onChange={(event) => setEmail(event.target.value)}
    />
  );
  const next = <input type="hidden" name="next" value={nextPage ?? pathname} />;
  const otherWays = (
    <Suspense>
      <OtherWays next={next} />
    </Suspense>
  );

  return (
    <div className="px-6 pt-14 pb-10 sm:px-8">
      {step !== "email" && (
        <button
          type="button"
          onClick={() => setStep(step === "forgot" || step === "forgot-sent" ? "login" : "email")}
          aria-label="Back"
          className="absolute top-4 left-4 flex size-9 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      )}

      <Logo className="mx-auto h-9 text-primary" />
      <DialogTitle className="mt-5 text-center text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]">
        {titles[step]}
      </DialogTitle>

      {step === "email" && (
        <>
          <form
            className="mt-8 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setStep("login");
            }}
          >
            {emailField}
            <SubmitButton pending={false}>Continue</SubmitButton>
          </form>
          {otherWays}
          {agreement}
        </>
      )}

      {step === "login" && existingEmail !== "" && existingEmail === email && (
        <p role="alert" className="mt-6 rounded-xl bg-accent p-4 text-sm text-accent-foreground">
          <span className="font-semibold">You already have an account with this email.</span> Please log in.
          If you joined with Google, use the Google button.
        </p>
      )}
      {step === "login" && (
        <>
          <form action={loginAction} className="mt-6 space-y-4">
            {emailField}
            <PasswordField label="Password" autoComplete="current-password" autoFocus={email !== ""} />
            <FormError>{loginError}</FormError>
            <SubmitButton pending={isLoggingIn}>Log in</SubmitButton>
            <p className="text-center text-sm">
              <button type="button" className={linkClass} onClick={() => setStep("forgot")}>
                Forgot password?
              </button>
            </p>
          </form>
          {otherWays}
          <p className="mt-6 border-t pt-5 text-center text-sm">
            New to BookIN?{" "}
            <button type="button" className={linkClass} onClick={() => setStep("signup")}>
              Create an account
            </button>
          </p>
        </>
      )}

      {step === "signup" && (
        <>
          <form action={signUpAction} className="mt-8 space-y-4">
            {next}
            <TextField
              label="Your name"
              name="name"
              autoComplete="name"
              required
              maxLength={60}
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {emailField}
            <div>
              <PasswordField
                label="Password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="mt-1.5 px-1 text-xs text-muted-foreground">At least 8 characters</p>
            </div>
            <FormError>{signUpError}</FormError>
            <SubmitButton pending={isSigningUp}>Sign up</SubmitButton>
          </form>
          {otherWays}
          {agreement}
          <p className="mt-6 border-t pt-5 text-center text-sm">
            Already have an account?{" "}
            <button type="button" className={linkClass} onClick={() => setStep("login")}>
              Log in
            </button>
          </p>
        </>
      )}

      {step === "forgot" && (
        <form action={forgotAction} className="mt-3 space-y-4">
          <DialogDescription className="pb-3 text-center text-base">
            We&apos;ll email you a link to choose a new one.
          </DialogDescription>
          {emailField}
          <FormError>{forgotError}</FormError>
          <SubmitButton pending={isSending}>Send link</SubmitButton>
        </form>
      )}

      {(step === "signup-sent" || step === "forgot-sent") && (
        <div className="mt-3 text-center">
          <DialogDescription className="text-base">
            {step === "signup-sent"
              ? "Open the link we sent to "
              : "If this email has an account, we sent a link to "}
            <span className="font-medium break-words text-foreground">{email}</span>
            {step === "signup-sent" ? " to finish signing up." : "."} Use this same browser.
          </DialogDescription>
          <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">
            {step === "signup-sent"
              ? "No email? Check your spam folder, or "
              : "No email? Check your spam folder."}
            {step === "signup-sent" && (
              <>
                <button
                  type="button"
                  className={`${linkClass} text-foreground`}
                  onClick={() => setStep("login")}
                >
                  log in
                </button>{" "}
                if you already have an account.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

function OtherWays({ next }: { next: React.ReactNode }) {
  const { isLoginReady, hasGoogle } = useAccount();
  if (!isLoginReady) {
    return (
      <p className="mt-6 rounded-xl bg-secondary p-4 text-sm">
        Login isn&apos;t connected yet. README.md explains how to connect Supabase.
      </p>
    );
  }
  if (!hasGoogle) return null;
  return (
    <>
      <p className="my-5 flex items-center gap-4 text-sm before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </p>
      <form action={logInWithGoogle} className="flex justify-center">
        {next}
        <button
          type="submit"
          aria-label="Continue with Google"
          className="flex size-16 cursor-pointer items-center justify-center rounded-xl border outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <GoogleLogo className="size-6" />
        </button>
      </form>
    </>
  );
}
