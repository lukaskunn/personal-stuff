"use client";

import { Suspense, useState } from "react";
import dynamic from "next/dynamic";
import ProjectPageClient from "@/components/ProjectPageClient";
import SceneLoader from "@/components/SceneLoader";
import type { ProjectInfoType } from "@/types/project";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export type BasketballProps = {
  power: number;
  gravity: number;
};

type Props = { info: ProjectInfoType };

export default function BasketballPageClient({ info }: Props) {
  const [resetCount, setResetCount] = useState(0);
  return (
    <ProjectPageClient<BasketballProps> info={info} onAction={(id) => id === "reset-score" && setResetCount((n) => n + 1)}>
      {(props) => (
        <Suspense fallback={<SceneLoader />}>
          <Scene gameProps={props} resetSignal={resetCount} />
        </Suspense>
      )}
    </ProjectPageClient>
  );
}
