import { notFound, redirect } from "next/navigation";
import { siteConfig } from "@/config/site";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SocialRedirect({ params }: Props) {
  const key = ((await params).slug?.[0] ?? "").toLowerCase();
  const url = (siteConfig.socials as Record<string, string>)[key];

  if (typeof url !== "string" || !url) {
    notFound();
  }

  redirect(url);
}


