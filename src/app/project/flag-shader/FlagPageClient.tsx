"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import SideMenu from "@/components/SideMenu";
import SceneLoader from "@/components/SceneLoader";
import FlagControls, { type FlagProps } from "./FlagControls";
import { useControls } from "@/components/hooks/useControls";
import type { SideMenuInfoProps } from "@/types/project";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

export default function FlagPageClient({ projectName, description, technologies, slug, inspirationLink, inspirationText }: SideMenuInfoProps) {
  const [props, update] = useControls<FlagProps>({
    waveSpeed: 1.5,
    waveAmplitude: 0.3,
    waveFrequency: 3.0,
    color: "#3b82f6",
  });

  return (
    <>
      <SideMenu
        projectName={projectName}
        description={description}
        technologies={technologies}
        slug={slug}
        inspirationLink={inspirationLink}
        inspirationText={inspirationText}
        controls={<FlagControls {...props} onChange={update} />}
      />
      <Suspense fallback={<SceneLoader />}>
        <Scene flagProps={props} />
        {/* <Scene /> */}
      </Suspense>
    </>
  );
}
