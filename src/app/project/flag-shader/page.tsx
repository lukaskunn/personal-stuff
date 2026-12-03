import dynamic from "next/dynamic";
import projectInfo from "./project-information.json";
import ProjectPageLayout from "@/components/ProjectPageLayout";
import type { ProjectInfoType } from "@/types/project";

const FlagPageClient = dynamic(() => import("./FlagPageClient"), { ssr: false });

const info = projectInfo as ProjectInfoType;
const SLUG = "flag-shader";

export default function Page() {
  return (
    <ProjectPageLayout info={info}>
      <FlagPageClient
        projectName={info.projectName}
        description={info.description}
        technologies={info.technologies}
        slug={SLUG}
        inspirationLink={info.inspirationLink}
        inspirationText={info.inspirationText}
      />
    </ProjectPageLayout>
  );
}
