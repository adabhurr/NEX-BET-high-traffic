"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ActionForm, Field, Check } from "@/components/ui/forms";
import { accountAction } from "@/app/actions/account";
export function Entry({
  mode,
  token = "",
  google = false,
  error = false,
}: {
  mode: "login" | "register" | "forgot" | "verify" | "reset" | "resend";
  token?: string;
  google?: boolean;
  error?: boolean;
}) {
  const router = useRouter(),
    [pending, setBusy] = useState(false),
    [message, setMessage] = useState(
      error
        ? "Unable to sign in. Use the original sign-in method for this account."
        : "",
    );

  const titles = {
    login: "Welcome back",
    register: "Create your account",
    forgot: "Forgot your password?",
    verify: "Verify your email",
    reset: "Choose a new password",
    resend: "Resend verification email",
  };

  return (
    <main className="auth-wrap">
      <aside className="auth-art">
        <h2>
          Play Beyond <em>Limits.</em>
        </h2>
      </aside>
      <section className="auth-panel">
        <ShieldCheck size={27} className="accent" />
        <h1>{titles[mode]}</h1>
        {mode === "register" && (
          <p>Join the arena with 1,000 welcome credits.</p>
        )}

        {(mode === "login" || mode === "register") && google && (
          <>
            <button
              className="button google-button"
              onClick={() =>
                signIn(
                  "google",
                  { callbackUrl: "/dashboard" },
                  { prompt: "select_account" },
                )
              }
            >
              <b>G</b> Continue with Google
            </button>
            <div className="divider">or continue with email</div>
          </>
        )}

        {mode === "login" ? (
          <form
            className="action-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              setMessage("");
              try {
                const r = await signIn("credentials", {
                  redirect: false,
                  email: f.get("email"),
                  password: f.get("password"),
                  callbackUrl: "/dashboard",
                });
                if (r?.ok) {
                  router.replace("/dashboard");
                  router.refresh();
                } else
                  setMessage(
                    "Sign-in failed. Check your email, password and email verification.",
                  );
              } catch {
                setMessage("Unable to reach the sign-in service.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field name="email" label="Email address" type="email" />
            <Field name="password" label="Password" type="password" />
            <Link className="text-link" href="/forgot-password">
              Forgot password?
            </Link>
            <button className="button primary" disabled={pending}>
              {pending ? "Signing in…" : "Log in"}
            </button>
            {message && (
              <p role="alert" className="failure">
                {message}
              </p>
            )}
          </form>
        ) : (
          <ActionForm
            action={accountAction}
            hidden={{ mode, token }}
            submit={
              {
                register: "Create account",
                forgot: "Send reset link",
                verify: "Verify email",
                reset: "Reset password",
                resend: "Send verification link",
              }[mode]
            }
          >
            {mode === "register" && (
              <>
                <Field name="name" label="Full name" />
                <Field name="username" label="Username" />
              </>
            )}

            {["register", "forgot", "resend"].includes(mode) && (
              <Field name="email" label="Email address" type="email" />
            )}

            {(mode === "register" || mode === "reset") && (
              <>
                <Field
                  name="password"
                  label="Password (12 characters minimum)"
                  type="password"
                />
                <Field
                  name="confirm"
                  label="Confirm password"
                  type="password"
                />
              </>
            )}

            {mode === "register" && (
              <Check name="terms" required>
                I accept the <Link href="/terms">Terms and Conditions</Link>.
              </Check>
            )}

            {mode === "verify" && (
              <p>Confirm this address to activate email sign-in.</p>
            )}
          </ActionForm>
        )}

        <div className="auth-links">
          {mode === "login" ? (
            <>
              <Link href="/register">Create an account</Link>
              <Link href="/resend-verification">Resend verification</Link>
            </>
          ) : (
            <Link href="/login">Back to log in</Link>
          )}
        </div>
      </section>
    </main>
  );
}
