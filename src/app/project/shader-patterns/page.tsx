import type { Metadata } from "next";
import projectInfo from "./project-information.json";
import { generateProjectMetadata, loadProjectInfo } from "@/lib/projects";
import ShaderPatternsPageClient from "./ShaderPatternsPageClient";

const info = loadProjectInfo(projectInfo);

export const metadata: Metadata = generateProjectMetadata(info);

export default function Page() {
  return <ShaderPatternsPageClient info={info} />;
}
