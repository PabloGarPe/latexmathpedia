import type { Metadata } from "next"
import { NO_INDEX_METADATA } from "@/lib/seo"
import ProfileShell from "./profile-shell"

export const metadata: Metadata = { title: "Tu perfil", ...NO_INDEX_METADATA }

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>
}
