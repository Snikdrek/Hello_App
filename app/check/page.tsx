import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckForm } from "@/components/check-form";
import { Skeleton } from "@/components/ui";
import { SAMPLES } from "@/lib/examples";
import { INPUT_TYPES, type InputType } from "@/lib/schemas";

export const metadata: Metadata = { title: "Check something" };

type SP = Promise<{ sample?: string; type?: string }>;

async function CheckBody({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sample = SAMPLES.find((s) => s.slug === sp.sample);
  const type = (sample?.type ?? (INPUT_TYPES.includes(sp.type as InputType) ? sp.type : "link")) as InputType;
  return (
    <>
      <p className="mt-2 text-14 text-muted">
        {sample ? `This is a sample “${sample.kind}” message. Run it to see a live analysis.` : "Pick what you received and paste it below."}
      </p>
      <div className="mt-6 rounded-card border border-hairline bg-surface p-4 shadow-1 sm:p-6">
        <CheckForm initialType={type} initialText={sample?.text ?? ""} autoFocus={!sample} />
      </div>
    </>
  );
}

export default function CheckPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 lg:py-16">
      <h1 className="font-display text-32 tracking-[-0.01em] sm:text-48">Check something</h1>
      <Suspense
        fallback={
          <div className="mt-8 flex flex-col gap-3">
            <Skeleton className="h-11" />
            <Skeleton className="h-32" />
          </div>
        }
      >
        <CheckBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
