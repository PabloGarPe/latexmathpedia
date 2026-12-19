import { SITE_URL } from "@/lib/env";

// Datos estructurados (schema.org, #374). Una función por tipo, con los datos que ya tiene la página;
// el componente `<JsonLd>` (components/seo/json-ld.tsx) los pinta en el HTML del servidor.
// No se usa `schema-dts`: son pocos tipos y todos los campos que ponemos van a la vista.

export type JsonLdData = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const SITE_NAME = "MathTexpedia";

const absolute = (path: string) => `${SITE_URL}${path}`;

// Universidad de Oviedo: la única hoy. Si el backend trae otra en las colocaciones, se usa esa.
const DEFAULT_UNIVERSITY = "Universidad de Oviedo";

const organizationRef = { "@type": "Organization", name: SITE_NAME, url: SITE_URL } as const;

function university(name?: string | null): JsonLdData {
  return { "@type": "CollegeOrUniversity", name: name || DEFAULT_UNIVERSITY };
}

// Quita los campos vacíos para no publicar `"description": ""`.
function compact<T extends JsonLdData>(data: T): T {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value != null && value !== "" && !(Array.isArray(value) && value.length === 0)),
  ) as T;
}

// Portada: quién es el sitio y el sitio. El logo tiene que ser cuadrado y ≥112 px.
export function siteJsonLd(): JsonLdData[] {
  return [
    {
      "@context": CONTEXT,
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: absolute("/icon-apple.png"),
      sameAs: ["https://x.com/MathsTexpedia"],
    },
    {
      "@context": CONTEXT,
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "es",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ];
}

export type Crumb = { name: string; path: string };

// Migas de pan (la última es la página actual). La primera es siempre «Inicio».
export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLdData {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Inicio", path: "/" }, ...crumbs].map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absolute(crumb.path),
    })),
  };
}

export function blogPostingJsonLd(post: { slug: string; title: string; description?: string; date?: string; updated?: string; tags?: string[] }): JsonLdData {
  const url = absolute(`/blog/${post.slug}`);
  return compact({
    "@context": CONTEXT,
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: url,
    // La tarjeta de cada post (`opengraph-image.tsx`) tiene una URL con hash que solo conoce Next:
    // aquí va la imagen de la marca, que mide 1200×630.
    image: absolute("/icon-meta.png"),
    datePublished: post.date,
    // `updated` del frontmatter si el post se ha revisado; si no, la de publicación.
    dateModified: post.updated ?? post.date,
    keywords: post.tags,
    inLanguage: "es",
    author: organizationRef,
    publisher: organizationRef,
  });
}

export function courseJsonLd(subject: { id: number; name: string; description: string; universityName?: string | null }): JsonLdData {
  return compact({
    "@context": CONTEXT,
    "@type": "Course",
    name: subject.name,
    // Google exige descripción en Course: sin una propia se usa la de la ficha.
    description: subject.description,
    url: absolute(`/asignaturas/${subject.id}`),
    inLanguage: "es",
    provider: university(subject.universityName),
  });
}

// Página «Exámenes resueltos de {asignatura}» (#378): una colección con cada examen como elemento de la lista.
export function examCollectionJsonLd(page: {
  subjectId: number
  subjectName: string
  name: string
  description: string
  exams: { id: number; name: string }[]
}): JsonLdData {
  return compact({
    "@context": CONTEXT,
    "@type": "CollectionPage",
    name: page.name,
    description: page.description,
    url: absolute(`/asignaturas/${page.subjectId}/examenes`),
    inLanguage: "es",
    about: { "@type": "Course", name: page.subjectName, url: absolute(`/asignaturas/${page.subjectId}`) },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.exams.length,
      itemListElement: page.exams.map((exam, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absolute(`/apuntes/${exam.id}`),
        name: exam.name,
      })),
    },
    publisher: organizationRef,
  })
}

// Apuntes (o ejercicios resueltos y exámenes, #378: `resourceType`). Si verlos enteros pide cuenta o plan se declara, con el selector de la parte restringida
// (el visor), para que la vista previa pública no se considere cloaking.
export function learningResourceJsonLd(pdf: {
  id: number;
  name: string;
  description?: string | null;
  subjectName?: string;
  authors?: string[];
  dateModified?: string;
  free: boolean;
  viewerSelector: string;
  // `learningResourceType`: «Apuntes» (por defecto), «Ejercicios resueltos» o «Examen».
  resourceType?: string;
  // Ruta de la página si no es la ficha de un PDF (`/apuntes/ID`): las chuletas (#379).
  path?: string;
}): JsonLdData {
  return compact({
    "@context": CONTEXT,
    "@type": "LearningResource",
    name: pdf.name,
    description: pdf.description,
    url: absolute(pdf.path ?? `/apuntes/${pdf.id}`),
    inLanguage: "es",
    learningResourceType: pdf.resourceType ?? "Apuntes",
    educationalLevel: "Universidad",
    about: pdf.subjectName,
    author: pdf.authors?.map((name) => ({ "@type": "Person", name })),
    dateModified: pdf.dateModified,
    isAccessibleForFree: pdf.free,
    hasPart: pdf.free ? undefined : { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: pdf.viewerSelector },
    publisher: organizationRef,
  });
}

export function quizJsonLd(quiz: {
  id: number;
  name: string;
  description?: string | null;
  subjectName?: string;
  dateModified?: string;
}): JsonLdData {
  return compact({
    "@context": CONTEXT,
    "@type": "Quiz",
    name: quiz.name,
    description: quiz.description,
    url: absolute(`/cuestionarios/${quiz.id}`),
    inLanguage: "es",
    about: quiz.subjectName,
    educationalLevel: "Universidad",
    dateModified: quiz.dateModified,
    publisher: organizationRef,
  });
}

export function faqPageJsonLd(questions: { question: string; answer: string }[]): JsonLdData {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

// Herramienta interactiva (#380): una aplicación web gratuita que funciona en el navegador.
export function webApplicationJsonLd(tool: { slug: string; title: string; description: string; subjectNames?: string[]; dateModified?: string }): JsonLdData {
  return compact({
    "@context": CONTEXT,
    "@type": "WebApplication",
    name: tool.title,
    description: tool.description,
    url: absolute(`/herramientas/${tool.slug}`),
    applicationCategory: "EducationalApplication",
    operatingSystem: "Cualquiera (navegador web)",
    browserRequirements: "Requiere JavaScript",
    inLanguage: "es",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    about: tool.subjectNames,
    dateModified: tool.dateModified,
    publisher: organizationRef,
  });
}
