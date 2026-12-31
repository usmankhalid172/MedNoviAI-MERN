"use client";

import { useEffect } from "react";
import Link from "next/link";
import { HeartPulse, RotateCcw } from "lucide-react";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-surface-soft px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#e8f1ff] text-brand-primary">
        <HeartPulse className="size-6" />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-brand-ink">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#60758b]">
        We could not load this page. Please try again — if the problem
        continues, contact support@mednoviai.com.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover"
        >
          <RotateCcw className="size-4" /> Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-brand-primary bg-white px-5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
        >
          Go to home
        </Link>
      </div>
    </div>
  );
}
