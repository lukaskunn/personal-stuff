"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import ProjectPageClient from "@/components/ProjectPageClient";
import SceneLoader from "@/components/SceneLoader";
import type { ProjectInfoType } from "@/types/project";
import type { FlagProps } from "./Scene";
import projectInfo from "./project-information.json";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function FlagPageClient() {
  return (
    <ProjectPageClient<FlagProps> info={projectInfo as ProjectInfoType}>
      {(props) => (
        <Suspense fallback={<SceneLoader />}>
          <Scene flagProps={props} />
        </Suspense>
      )}
    </ProjectPageClient>
  );
}
