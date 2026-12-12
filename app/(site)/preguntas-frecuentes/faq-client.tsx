"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, GraduationCap, FileText, Users, HelpCircle, Download, Search, Code } from "lucide-react"
import { useState } from "react"
import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { FAQ_CATEGORIES } from "@/lib/faq"

// Icono de cada categoría (el texto vive en lib/faq.ts, que también lee el servidor).
const CATEGORY_ICONS: Record<string, LucideIcon> = {
    "General": HelpCircle,
    "Contenido": BookOpen,
    "Uso de la Plataforma": Search,
    "Contribuciones": Users,
    "Técnico": Code,
}

const faqCategories = FAQ_CATEGORIES.map((category) => ({ ...category, icon: CATEGORY_ICONS[category.category] ?? HelpCircle }))

export default function FAQPage() {
    const [openQuestion, setOpenQuestion] = useState<string | null>(null)

    const toggleQuestion = (questionId: string) => {
        setOpenQuestion(openQuestion === questionId ? null : questionId)
    }

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <div className="bg-gradient-to-b from-primary/10 to-background border-b">
                <div className="container mx-auto px-4 py-12 md:py-16">
                    <div className="max-w-3xl mx-auto text-center space-y-4">
                        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                            Preguntas Frecuentes (FAQ)
                        </h1>
                        <p className="text-base md:text-lg text-muted-foreground">
                            Encuentra respuestas a las preguntas más comunes sobre MathTexpedia
                        </p>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12 max-w-5xl">
                {/* FAQ Categories */}
                <div className="space-y-8">
                    {faqCategories.map((category, categoryIndex) => {
                        const Icon = category.icon
                        return (
                            <div key={categoryIndex}>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="p-2 rounded-lg bg-primary/10">
                                        <Icon className="w-6 h-6 text-primary" />
                                    </div>
                                    <h2 className="text-2xl font-bold">{category.category}</h2>
                                </div>

                                <div className="space-y-4">
                                    {category.questions.map((faq, faqIndex) => {
                                        const questionId = `${categoryIndex}-${faqIndex}`
                                        const isOpen = openQuestion === questionId

                                        return (
                                            <Card key={faqIndex} className="overflow-hidden">
                                                <button
                                                    onClick={() => toggleQuestion(questionId)}
                                                    className="w-full text-left"
                                                >
                                                    <CardHeader className="hover:bg-accent/50 transition-colors">
                                                        <div className="flex items-start justify-between gap-4">
                                                            <CardTitle className="text-lg font-semibold">
                                                                {faq.question}
                                                            </CardTitle>
                                                            <div className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                                                                <svg
                                                                    className="w-5 h-5 text-muted-foreground"
                                                                    fill="none"
                                                                    viewBox="0 0 24 24"
                                                                    stroke="currentColor"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        strokeWidth={2}
                                                                        d="M19 9l-7 7-7-7"
                                                                    />
                                                                </svg>
                                                            </div>
                                                        </div>
                                                    </CardHeader>
                                                </button>
                                                {isOpen && (
                                                    <CardContent className="pt-0">
                                                        <p className="text-muted-foreground leading-relaxed">
                                                            {faq.answer}
                                                        </p>
                                                    </CardContent>
                                                )}
                                            </Card>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* Still have questions? */}
                <div className="mt-16">
                    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
                        <CardContent className="py-12 text-center">
                            <h3 className="text-2xl font-bold mb-4">¿Todavía tienes preguntas?</h3>
                            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                                Si no encontraste la respuesta que buscabas, no dudes en contactarnos.
                                Estamos aquí para ayudarte.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <Button asChild size="lg">
                                    <Link href="/contacto">Contáctanos</Link>
                                </Button>
                                <Button variant="outline" size="lg" asChild>
                                    <Link href="/sobre-nosotros">Sobre Nosotros</Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick Links */}
                <div className="mt-12 grid md:grid-cols-3 gap-6">
                    <Card>
                        <CardHeader>
                            <GraduationCap className="w-8 h-8 text-primary mb-2" />
                            <CardTitle className="text-lg">Explora PDFs</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">
                                Descubre nuestra colección de apuntes universitarios
                            </p>
                            <Button variant="link" className="p-0 h-auto" asChild>
                                <Link href="/">Explorar PDFs →</Link>
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <FileText className="w-8 h-8 text-primary mb-2" />
                            <CardTitle className="text-lg">Lee Artículos</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">
                                Artículos interactivos con fórmulas matemáticas
                            </p>
                            <Button variant="link" className="p-0 h-auto" asChild>
                                <Link href="/blog">Leer Artículos →</Link>
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <Download className="w-8 h-8 text-primary mb-2" />
                            <CardTitle className="text-lg">Sobre Nosotros</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">
                                Conoce más sobre el proyecto MathTexpedia
                            </p>
                            <Button variant="link" className="p-0 h-auto" asChild>
                                <Link href="/sobre-nosotros">Leer más →</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
