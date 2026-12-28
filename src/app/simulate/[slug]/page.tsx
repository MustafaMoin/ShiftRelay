import React from "react";
import { SimulationClient } from "@/components/simulation/SimulationClient";

export default async function SimulateScenarioPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variant?: string; assignment?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  return (
    <SimulationClient
      scenarioSlug={slug || "missing-booking"}
      initialVariant={sp.variant || "standard"}
      assignmentId={sp.assignment}
    />
  );
}
