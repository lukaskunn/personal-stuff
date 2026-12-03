"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import ProjectPageClient from "@/components/ProjectPageClient";
import SceneLoader from "@/components/SceneLoader";
import type { ProjectInfoType } from "@/types/project";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function ShaderPatternsPageClient({ info }: { info: ProjectInfoType }) {
  return (
    <ProjectPageClient<{ pattern: string }> info={info}>
      {({ pattern }) => (
        <Suspense fallback={<SceneLoader />}>
          <Scene pattern={pattern} />
        </Suspense>
      )}
    </ProjectPageClient>
  );
}
