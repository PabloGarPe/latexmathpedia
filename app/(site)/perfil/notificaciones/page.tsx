"use client"

import Link from "next/link"
import { NotificationPreferences } from "@/components/settings/notification-preferences"
import { SettingsPageHeader } from "@/components/settings/settings-page-header"

export default function ProfileNotificationsPage() {
  return (
    <>
      <SettingsPageHeader
        title="Notificaciones"
        description={
          <>
            Elige qué avisos te llegan a la campanita. Se guarda al momento.{" "}
            <Link href="/notificaciones" className="underline underline-offset-2 hover:text-foreground">
              Ver tus notificaciones
            </Link>
          </>
        }
      />
      <NotificationPreferences />
    </>
  )
}
