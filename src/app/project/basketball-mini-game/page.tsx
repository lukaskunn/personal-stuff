import type { Metadata } from "next";
import dynamic from "next/dynamic";
import projectInfo from "./project-information.json";
import { generateProjectMetadata, loadProjectInfo } from "@/lib/projects";

const BasketballPageClient = dynamic(() => import("./BasketballPageClient"), { ssr: false });

const info = loadProjectInfo(projectInfo);

export const metadata: Metadata = generateProjectMetadata(info);

export default function Page() {
  return <BasketballPageClient info={info} />;
}
