import dynamic from "next/dynamic";

const FlagPageClient = dynamic(() => import("./FlagPageClient"), { ssr: false });

export default function Page() {
  return <FlagPageClient />;
}
