"use client";
import { ArrowUpIcon, X, BotMessageSquare, FileText, BookOpen, Link2 } from "lucide-react"
import NextLink from "next/link"
import { usePathname } from "next/navigation"

import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
} from "@/components/ui/input-group"
import { useEffect, useRef, useState } from "react"
import { useToast } from "@/hooks/use-toast";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";
import { Button } from "./ui/button";
import { useSendChatMessage } from "@/hooks/api/use-chatbot";
import type { ChatResource } from "@/lib/api/chatbot";
import { isInternalPath } from "@/lib/utils";

// El renderer de Markdown + LaTeX (react-markdown, KaTeX…) pesa ~125 KB comprimido y el widget está en
// todas las páginas del sitio: se carga la primera vez que se abre el chat, no con la página.
const MessageContent = dynamic(() => import("./message-content").then((module) => module.MessageContent), {
    ssr: false,
    loading: () => <span className="text-sm opacity-60">…</span>,
});

interface Message {
    role: 'user' | 'assistant';
    content: string;
    relevantResources?: ChatResource[];
}

const RESOURCE_ICON: Record<string, typeof FileText> = {
    PDF: FileText,
    BLOG_POST: BookOpen,
    PAGE: Link2,
};

interface RateLimitData {
    dailyCount: number,
    currentDate: string,
    minuteCount: number,
    minuteResetTime: number,
}


const getCurrentDate = (): string => {
    const now = new Date();
    return now.toISOString().split('T')[0]; // YYYY-MM-DD
}

export function ChatWidget() {
    const sendChatMessage = useSendChatMessage();
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    // En móvil, durante un intento el botón quedaría sobre las opciones de respuesta.
    const inQuizAttempt = /^\/cuestionarios\/[^/]+\/intento/.test(pathname);
    const hiddenByScroll = useHideOnScroll(!open);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [chatName] = useState(() => {
        const names = ["Cabezón", "A.Abejita", "BlackHill", "Tomatitos", "EEEEste CUUURSO", "Batman", "Asistente Heurístico", "Alexelcapo", "Comepalomas", "Chiwawa", "Jordaneza"];
        return names[Math.floor(Math.random() * names.length)];
    });
    const [rateLimitData, setRateLimitData] = useState<RateLimitData>({
        dailyCount: 0,
        currentDate: getCurrentDate(),
        minuteCount: 0,
        minuteResetTime: Date.now() + 60000,
    });
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const toast = useToast();
    const MAX_MESSAGES_PER_MINUTE = 2;
    const MAX_MESSAGES_PER_DAY = 10;

    // Load rate limit data from Local Storage
    useEffect(() => {
        const savedRateLimit = localStorage.getItem("chat-rate-limit");
        if (savedRateLimit) {
            try {
                const parsed = JSON.parse(savedRateLimit);
                if (parsed.currentDate !== getCurrentDate()) {
                    setRateLimitData({
                        ...parsed,
                        dailyCount: 0,
                        currentDate: getCurrentDate(),
                    });
                } else {
                    setRateLimitData(parsed);
                }
            } catch (error) {
                console.error("Error parsing rate limit data:", error);
            }
        }
    }, []);

    // Save rate limit data to Local Storage
    useEffect(() => {
        localStorage.setItem("chat-rate-limit", JSON.stringify(rateLimitData));
    }, [rateLimitData]);

    // Function to scroll to the bottom of the messages
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Auto-focus for textarea when chat is opened
    useEffect(() => {
        if (open) {
            textareaRef.current?.focus();
        }
    }, [open]);

    // Persist messages in Session Storage
    useEffect(() => {
        if (open) {
            const savedMessages = sessionStorage.getItem("chat-messages");
            if (savedMessages) {
                try {
                    setMessages(JSON.parse(savedMessages));
                } catch (error) {
                    console.error("Error parsing saved messages:", error);
                }
            }
        }
    }, [open]);

    useEffect(() => {
        if (messages.length > 0) {
            sessionStorage.setItem("chat-messages", JSON.stringify(messages));
        }
    }, [messages]);

    const clearHistory = () => {
        setMessages([]);
        sessionStorage.removeItem("chat-messages");
    }

    function checkRateLimits(): boolean {
        const now = Date.now();
        const today = getCurrentDate();
        let updatedRateLimit = { ...rateLimitData };

        if (updatedRateLimit.currentDate !== today) {
            updatedRateLimit.dailyCount = 0;
            updatedRateLimit.currentDate = today;
        }

        if (now > updatedRateLimit.minuteResetTime) {
            updatedRateLimit.minuteCount = 0;
            updatedRateLimit.minuteResetTime = now + 60000; // Next minute
        }

        if (updatedRateLimit.dailyCount >= MAX_MESSAGES_PER_DAY) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            const hoursLeft = Math.ceil((tomorrow.getTime() - now) / (1000 * 60 * 60));

            const errorMessage: Message = {
                role: 'assistant',
                content: `Has alcanzado el límite diario de ${MAX_MESSAGES_PER_DAY} mensajes. Por favor, inténtalo de nuevo en ${hoursLeft} horas.`,
            };
            setMessages(prev => [...prev, errorMessage]);
            return true;
        }

        if (updatedRateLimit.minuteCount >= MAX_MESSAGES_PER_MINUTE) {
            const secondsLeft = Math.ceil((updatedRateLimit.minuteResetTime - now) / 1000);

            const errorMessage: Message = {
                role: 'assistant',
                content: `Has alcanzado el límite de ${MAX_MESSAGES_PER_MINUTE} mensajes por minuto. Por favor, inténtalo de nuevo en ${secondsLeft} segundos.`,
            };
            setMessages(prev => [...prev, errorMessage]);
            return true;
        }

        // Update rate limit data
        updatedRateLimit.dailyCount += 1;
        updatedRateLimit.minuteCount += 1;
        setRateLimitData(updatedRateLimit);
        return false;
    }

    const sendMessage = async () => {
        // Rate limiting
        if (checkRateLimits()) {
            return;
        }

        // Send message
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', content: input };
        const conversationHistory = messages.slice(-6).map(({ role, content }) => ({ role, content })); // Last 6 messages
        setMessages(prev => [...prev, userMessage]);
        const messageToSend = input;
        setInput("");
        setIsLoading(true);

        // Call API (el token, si hay sesión, lo inyecta apiClient solo)
        try {
            const data = await sendChatMessage.mutateAsync({
                message: messageToSend,
                conversationHistory,
            });

            if (data.status === "ERROR") {
                // Aquí el back cuenta el motivo (límite diario, fallo interno...) en `response`
                if (data.response) {
                    setMessages(prev => [...prev, { role: 'assistant', content: data.response! }]);
                    return;
                }
                throw new Error("El chatbot devolvió un error");
            }

            const assistantMessage: Message = {
                role: 'assistant',
                content: data.response ?? "",
                relevantResources: data.relevantResources,
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            toast.error("Error al enviar el mensaje. Por favor, inténtalo de nuevo.");
            const errorMessage: Message = {
                role: 'assistant',
                content: "Lo siento, ha ocurrido un error al procesar tu solicitud.",
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    }

    return (
        <div
            data-chat-widget
            className={cn(
                "pointer-events-none fixed bottom-4 right-4 z-50 flex max-h-[80vh] w-[90%] max-w-sm justify-end md:w-full [&>*]:pointer-events-auto",
                !open && inQuizAttempt && "max-md:hidden",
                // Vistas que ocupan la esquina (panel de comentarios del visor, barra inferior en móvil)
                // lo marcan con estos atributos; abierto, el chat se ve igual.
                !open && "[body:has([data-hide-chat-fab])_&]:hidden max-md:[body:has([data-hide-chat-fab-mobile])_&]:hidden",
            )}
        >
            {open ? (
                <div className="flex flex-col bg-background border rounded-lg shadow-xl w-full max-w-md h-auto max-h-[80vh]">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
                        <div className="flex items-center gap-2">
                            <BotMessageSquare className="w-5 h-5" />
                            <h3 className="font-semibold">{chatName}</h3>
                        </div>
                        <button
                            onClick={() => setOpen(false)}
                            className="rounded-full p-1 hover:bg-primary-foreground/20 transition-colors hover:cursor-pointer"
                            aria-label="Cerrar chat"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                        {messages.length === 0 ? (
                            <div className="text-center text-muted-foreground py-8">
                                <BotMessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p className="text-sm">
                                    ¡Hola! Soy tu asistente virtual.
                                    <br />
                                    ¿En qué puedo ayudarte hoy?
                                </p>
                            </div>
                        ) : (
                            messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                                >
                                    <div
                                        className={`max-w-[80%] min-w-0 rounded-lg px-4 py-2 ${msg.role === 'user'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-muted text-foreground'
                                            }`}
                                    >
                                        <MessageContent content={msg.content} />
                                    </div>
                                    {msg.relevantResources && msg.relevantResources.length > 0 && (
                                        <div className="mt-1.5 max-w-[80%] space-y-1">
                                            {msg.relevantResources.map((resource, resourceIdx) => {
                                                const Icon = (resource.type && RESOURCE_ICON[resource.type]) || Link2;
                                                const isInternal = isInternalPath(resource.url);
                                                const linkContent = (
                                                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline">
                                                        <Icon className="h-3.5 w-3.5 shrink-0" />
                                                        <span className="truncate">{resource.title}</span>
                                                    </span>
                                                );
                                                if (!resource.url) return null;
                                                return isInternal ? (
                                                    <NextLink key={resourceIdx} href={resource.url} className="block">
                                                        {linkContent}
                                                    </NextLink>
                                                ) : (
                                                    <a
                                                        key={resourceIdx}
                                                        href={resource.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="block"
                                                    >
                                                        {linkContent}
                                                    </a>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-muted text-foreground rounded-lg px-4 py-2">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <span className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="border-t p-4">
                        <InputGroup>
                            <InputGroupAddon align="block-start">
                                <InputGroupTextarea
                                    ref={textareaRef}
                                    placeholder="Escribe tu mensaje..."
                                    rows={1}
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyPress}
                                    disabled={isLoading}
                                    className="resize-none"
                                />
                            </InputGroupAddon>
                            <InputGroupAddon align="block-end" className="flex justify-end">
                                {/* Limpiar historial */}
                                <Button
                                    variant="destructive"
                                    className="rounded-full hover:cursor-pointer ml-2 h-8"
                                    onClick={clearHistory}
                                    disabled={messages.length === 0}
                                    aria-label="Limpiar historial de chat"
                                >
                                    Limpiar mensajes
                                </Button>
                                <InputGroupButton
                                    variant="default"
                                    className="rounded-full hover:cursor-pointer h-8 w-8"
                                    onClick={sendMessage}
                                    disabled={!input.trim() || isLoading}
                                >
                                    <ArrowUpIcon />
                                    <span className="sr-only">Enviar</span>
                                </InputGroupButton>
                            </InputGroupAddon>
                        </InputGroup>
                    </div>
                </div>
            ) : (
                <button
                    className={cn(
                        "rounded-full bg-primary p-2.5 text-primary-foreground shadow-lg transition-all duration-200 hover:scale-110 hover:cursor-pointer hover:shadow-xl md:p-3",
                        hiddenByScroll && "pointer-events-none translate-y-[calc(100%+1rem)] opacity-0",
                    )}
                    onClick={() => setOpen(true)}
                    aria-label="Abrir chat"
                    aria-hidden={hiddenByScroll || undefined}
                    tabIndex={hiddenByScroll ? -1 : undefined}
                >
                    <BotMessageSquare className="h-5 w-5 md:h-6 md:w-6" />
                </button>
            )}
        </div>
    );
}