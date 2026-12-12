import type { Metadata } from "next";
import { DashboardFeed } from "@/components/dashboard-feed";
import { getAllBlogPosts } from "@/lib/content/posts";

// Título y descripción de la portada vienen del layout raíz; aquí solo el canonical propio.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function DashboardPage() {
  const posts = getAllBlogPosts();
  return <DashboardFeed posts={posts} />;
}
