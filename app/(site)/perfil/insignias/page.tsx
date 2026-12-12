import { BadgesView } from "@/components/badges/badges-view"
import { SettingsPageHeader } from "@/components/settings/settings-page-header"

export default function ProfileBadgesPage() {
  return (
    <>
      <SettingsPageHeader
        title="Insignias"
        description="Se consiguen estudiando: cuestionarios, apuntes, rachas y ligas. Cada una da puntos y, cada cierto número de puntos, subes de nivel."
      />
      <BadgesView />
    </>
  )
}
