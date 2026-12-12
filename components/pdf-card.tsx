"use client";

import { EyeIcon, FileText, Lock, ThumbsUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { ResourceCard } from "@/components/resource-card";
import { useAuth } from '@/contexts/auth-context';
import { useToast } from "@/hooks/use-toast";
import { positiveRatio, ratingVotes } from "@/lib/pdf-rating";
import { formatCompactCount } from "@/lib/utils";

type PDFCardProps = {
    title: string;
    href: string;
    date: string;
    subjectId?: number;
    subjectName?: string;
    subjectUnitName?: string;
    // Ya formateado ("Autor, con Coautor y Coautor"); vacío si el PDF no tiene autores.
    authors?: string;
    // Vistas totales (todos los usuarios); se muestra en compacto a partir de 1000.
    viewCount?: number;
    // Votos 👍/👎 del PDF. Solo se pinta el % de 👍 (nunca `score`) y a partir de MIN_VOTES_TO_SHOW votos.
    rating?: { likeCount: number; dislikeCount: number };
    actions?: React.ReactNode;
}

function PDFCard({ title, href, date, subjectId, subjectName, subjectUnitName, authors, viewCount = 0, rating, actions }: PDFCardProps) {
    const { isAuthenticated } = useAuth();
    const toast = useToast();
    const router = useRouter();

    const likePercent = positiveRatio(rating);
    const ratingLabel = likePercent === null
        ? ""
        : `${likePercent} % de valoraciones positivas (${ratingVotes(rating)} ${ratingVotes(rating) === 1 ? "voto" : "votos"})`;

    function handleNavigate(e: React.MouseEvent) {
        if (!isAuthenticated) {
            e.preventDefault();
            toast.error("Debes iniciar sesión para acceder a los archivos PDF. Los blogs son de acceso libre.");
            router.push(`/auth/login?redirect=${encodeURIComponent(href)}`);
        }
    }

    return (
        <ResourceCard
            href={href}
            onNavigate={handleNavigate}
            icon={FileText}
            kind="PDF"
            title={title}
            subjectId={subjectId}
            subjectName={subjectName}
            subjectUnitName={subjectUnitName}
            actions={actions}
            badges={
                !isAuthenticated && (
                    <span className="inline-flex shrink-0 items-center text-muted-foreground" title="Inicia sesión para verlo">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">Inicia sesión para verlo</span>
                    </span>
                )
            }
            footer={
                <>
                    {authors && <span className="min-w-0 truncate" title={authors}>{authors}</span>}
                    <span className="shrink-0">{date}</span>
                    <span
                        className="inline-flex shrink-0 items-center gap-1"
                        title={`${viewCount} ${viewCount === 1 ? "vista" : "vistas"}`}
                    >
                        <EyeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="tabular-nums">{formatCompactCount(viewCount)}</span>
                        <span className="sr-only">{viewCount === 1 ? "vista" : "vistas"}</span>
                    </span>
                    {likePercent !== null && (
                        <span className="inline-flex shrink-0 items-center gap-1" title={ratingLabel}>
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="tabular-nums" aria-hidden="true">{likePercent} %</span>
                            <span className="sr-only">{ratingLabel}</span>
                        </span>
                    )}
                </>
            }
        />
    )
}

export default PDFCard
