import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultLoader } from "@/components/result-loader";
import { ResultSkeleton } from "@/components/result-view";

export const metadata: Metadata = { title: "Result" };

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResultLoader id={id} />;
}

export default function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ResultSkeleton />}>
      <Inner params={params} />
    </Suspense>
  );
}
