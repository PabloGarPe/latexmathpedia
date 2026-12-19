"use client"
import { Github, Instagram, Linkedin, Mail, Link as LinkIcon } from 'lucide-react';
import Link from 'next/link';
import { FaXTwitter } from 'react-icons/fa6';
import { CookieSettingsButton } from '@/components/cookie-settings-button';

export function MainFooter() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="w-full border-t bg-sidebar">
            <div className="container mx-auto px-4 py-12 md:py-16">
                {/* Main Footer Content */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
                    {/* Brand Section */}
                    <div className="space-y-4">
                        <Link href="/" className="flex items-center space-x-3 group w-fit">
                            <img 
                                src="/icon-sm.png" 
                                alt="MathTexpedia Logo" 
                                className="w-10 h-8 rounded-lg transition-transform group-hover:scale-105"
                            />
                            <span className="font-bold text-xl text-foreground">MathTexpedia</span>
                        </Link>
                        <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                            Apuntes, cuestionarios y recursos de Matemáticas e Informática de la Universidad de Oviedo.
                        </p>
                        
                        {/* Social Links */}
                        <div className="flex items-center space-x-2 pt-2">
                            <a 
                                href="https://github.com/LatexMathpedia/latexmathpedia" 
                                className="p-2 rounded-lg hover:bg-accent transition-colors" 
                                aria-label="GitHub Repository" 
                                target="_blank" 
                                rel="noopener noreferrer"
                            >
                                <Github className="w-5 h-5" />
                            </a>
                            <a 
                                href="https://www.instagram.com/mathtexpedia.ofisial/" 
                                className="p-2 rounded-lg hover:bg-accent transition-colors" 
                                aria-label="Instagram Profile" 
                                target="_blank" 
                                rel="noopener noreferrer"
                            >
                                <Instagram className="w-5 h-5" />
                            </a>
                            <a 
                                href="https://x.com/MathsTexpedia" 
                                className="p-2 rounded-lg hover:bg-accent transition-colors" 
                                aria-label="X" 
                                target="_blank" 
                                rel="noopener noreferrer"
                            >
                                <FaXTwitter className="w-5 h-5" />
                            </a>
                            <a 
                                href="https://linktr.ee/mathtexpedia" 
                                className="p-2 rounded-lg hover:bg-accent transition-colors" 
                                aria-label="LinkTree Profile" 
                                target="_blank" 
                                rel="noopener noreferrer"
                            >
                                <LinkIcon className="w-5 h-5" />
                            </a>
                        </div>
                    </div>

                    {/* Resources Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-base text-foreground">Recursos</h3>
                        <nav className="flex flex-col space-y-2.5 text-sm">
                            <Link href="/blog" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Blog
                            </Link>
                            <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                PDFs
                            </Link>
                            <Link href="/perfil" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Mi Perfil
                            </Link>
                        </nav>
                    </div>

                    {/* Contact Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-base text-foreground">Contacto</h3>
                        <nav className="flex flex-col space-y-2.5 text-sm">
                            <Link href="/sobre-nosotros" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Sobre Nosotros
                            </Link>
                            <Link href="/contacto" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Contáctanos
                            </Link>
                            <Link href="/preguntas-frecuentes" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                FAQ
                            </Link>
                        </nav>
                    </div>

                    {/* Legal Section */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-base text-foreground">Legal</h3>
                        <nav className="flex flex-col space-y-2.5 text-sm">
                            <Link href="/legal/privacidad" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Política de Privacidad
                            </Link>
                            <Link href="/legal/terminos" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Términos de Servicio
                            </Link>
                            <Link href="/legal/cookies" className="text-muted-foreground hover:text-foreground transition-colors w-fit">
                                Política de Cookies
                            </Link>
                            <CookieSettingsButton className="text-muted-foreground hover:text-foreground transition-colors w-fit" />
                        </nav>
                    </div>
                </div>

                {/* Divider */}
                <div className="border-t border-border"></div>

                {/* Bottom Footer */}
                <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
                    <p>© {currentYear} MathTexpedia. Todos los derechos reservados.</p>
                    <p className="flex items-center gap-2">
                        Hecho por y para estudiantes de la UniOvi
                    </p>
                </div>
            </div>
        </footer>
    )
};
