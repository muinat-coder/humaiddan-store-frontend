"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { isApiConfigured } from "@/lib/api-client";
import {
  GOOGLE_CLIENT_ID,
  loadGoogleIdentityScript,
} from "@/lib/google-identity";
import { useSessionStore } from "@/store/useSessionStore";

function GoogleIcon({ className = "size-4 shrink-0" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.52z"
      />
    </svg>
  );
}

/**
 * Always-visible real Google Sign-In / Sign-Up button (patterned after blissville-v2).
 * Accepts any verified Gmail / Google account - no domain restriction.
 * Loaded lazily on /login and /register only so storefront pages pay zero JS cost.
 */
export function GoogleSignInButton({
  onSuccess,
  text = "continue_with",
  label = "Continue with Google",
  rememberMe,
}) {
  const wrapRef = useRef(null);
  const gsiBtnRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const rememberMeRef = useRef(rememberMe);
  const loginWithGoogle = useSessionStore((state) => state.loginWithGoogle);

  const liveEnabled = Boolean(GOOGLE_CLIENT_ID && isApiConfigured());
  const [gsiStatus, setGsiStatus] = useState(
    liveEnabled ? "loading" : "unconfigured"
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    rememberMeRef.current = rememberMe;
  }, [rememberMe]);

  useEffect(() => {
    if (!liveEnabled) return;
    let cancelled = false;

    loadGoogleIdentityScript(GOOGLE_CLIENT_ID).then((loaded) => {
      if (cancelled) return;
      if (!loaded || !window.google?.accounts?.id) {
        setGsiStatus("error");
        return;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setErrorMessage("");
          setSubmitting(true);
          try {
            const result = await loginWithGoogle(
              response.credential,
              typeof rememberMeRef.current === "boolean"
                ? { rememberMe: rememberMeRef.current }
                : undefined
            );
            const user = result?.user || result;
            const needsPassword = Boolean(result?.needsPassword);
            toast.success(
              needsPassword
                ? `Welcome, ${user?.name || "friend"}! Let's set a password.`
                : `Welcome, ${user?.name || "friend"}!`
            );
            onSuccessRef.current?.(user, { needsPassword });
          } catch (err) {
            setErrorMessage(
              err?.message === "Failed to fetch"
                ? "Could not reach the server. Please try again."
                : err.message || "Google sign-in failed. Please try again."
            );
          } finally {
            setSubmitting(false);
          }
        },
      });

      setGsiStatus("ready");
    });

    return () => {
      cancelled = true;
    };
  }, [liveEnabled, loginWithGoogle]);

  useEffect(() => {
    if (gsiStatus !== "ready" || !gsiBtnRef.current || !window.google?.accounts?.id) {
      return;
    }

    gsiBtnRef.current.innerHTML = "";
    const width = Math.min(360, wrapRef.current?.offsetWidth || 320);

    window.google.accounts.id.renderButton(gsiBtnRef.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      text,
      width,
    });
  }, [gsiStatus, text]);

  function handleFallbackClick() {
    if (!GOOGLE_CLIENT_ID) {
      setErrorMessage(
        "Google Sign-In isn't configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable it."
      );
      return;
    }
    if (!isApiConfigured()) {
      setErrorMessage("Set NEXT_PUBLIC_API_URL to connect Google Sign-In.");
      return;
    }
    setErrorMessage(
      "Could not load Google Sign-In. Please disable blockers or try again."
    );
  }

  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-500">or</span>
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <div ref={wrapRef} className="relative w-full">
        {liveEnabled && gsiStatus === "ready" ? (
          <>
            <div
              ref={gsiBtnRef}
              className={`flex min-h-[44px] w-full items-center justify-center transition-opacity ${
                submitting ? "pointer-events-none opacity-60" : ""
              }`}
            />
            {submitting && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 text-center text-xs font-medium text-gray-600"
              >
                Signing in with Google…
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={handleFallbackClick}
            disabled={submitting || (liveEnabled && gsiStatus === "loading")}
            className="press-scale inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-gray-300 bg-white px-5 text-sm font-medium text-gray-800 transition-colors hover:border-gray-400 hover:bg-gray-50 disabled:cursor-wait disabled:opacity-65"
          >
            <GoogleIcon />
            <span>
              {liveEnabled && gsiStatus === "loading"
                ? "Loading Google Sign-In..."
                : label}
            </span>
          </button>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="mt-2.5 rounded-xl border border-secondary-200 bg-secondary-50 px-3.5 py-2.5 text-center text-xs leading-relaxed text-secondary-700"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
