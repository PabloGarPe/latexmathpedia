// Preguntas frecuentes. Viven aparte de la página (cliente) para que el servidor también las lea
// y las publique como datos estructurados `FAQPage` (#374).
export const FAQ_CATEGORIES = [
    {
        category: "General",
        questions: [
            {
                question: "¿Qué es MathTexpedia?",
                answer: "MathTexpedia es una plataforma educativa gratuita que ofrece apuntes universitarios de matemáticas e informática en PDF, cuestionarios para practicar y artículos interactivos. Nuestra misión es democratizar el acceso a material educativo de calidad."
            },
            {
                question: "¿Es realmente gratuito?",
                answer: "Sí, todo el contenido en MathTexpedia es completamente gratuito. Creemos que la educación debe ser accesible para todos."
            },
            {
                question: "¿Necesito crear una cuenta?",
                answer: "No es necesario crear una cuenta para acceder a parte del contenido. Sin embargo, registrarse te permitirá ver los PDFs sin ningún tipo de restricción."
            }
        ]
    },
    {
        category: "Contenido",
        questions: [
            {
                question: "¿Qué tipo de contenido ofrecen?",
                answer: "Ofrecemos apuntes universitarios de matemáticas e informática en PDF, cuestionarios para practicar cada tema y artículos interactivos con fórmulas renderizadas en LaTeX. Cubrimos todos los temas principales de ambas carreras universitarias, en particular, de las asignaturas impartidas en la Universidad de Oviedo."
            },
            {
                question: "¿Con qué frecuencia se actualiza el contenido?",
                answer: "Agregamos nuevo contenido regularmente. Nos esforzamos por subir nuevos apuntes y artículos cada vez que sufren actualizaciones para garantizar la calidad del mismo. Puedes seguirnos en nuestras redes sociales para estar al tanto de las novedades."
            },
            {
                question: "¿Puedo usar el contenido para mis estudios o clases?",
                answer: "¡Por supuesto! Todo nuestro contenido está diseñado para ser utilizado libremente con fines educativos. Te animamos a usarlo para estudiar, enseñar o compartir con otros estudiantes."
            },
            {
                question: "¿Los PDFs están en español?",
                answer: "Sí, todo nuestro contenido está en español, enfocado principalmente en estudiantes universitarios de España e Hispanoamérica."
            }
        ]
    },
    {
        category: "Uso de la Plataforma",
        questions: [
            {
                question: "¿Cómo busco contenido específico?",
                answer: "Puedes usar la barra de búsqueda en la parte superior de la página o navegar por categorías en la sección de Blog y PDFs. También puedes filtrar por asignatura o tema."
            },
            {
                question: "¿Cómo descargo los PDFs?",
                answer: "No está permitida la descarga directa de los PDFs. Esta medida nos ayuda a mantener la propiedad intelectual y evitar el uso fraudulento del contenido. Sin embargo, puedes ver los PDFs en línea sin restricciones creando una cuenta gratuita."
            },
            {
                question: "¿Puedo acceder desde mi móvil?",
                answer: "Sí, MathTexpedia está completamente optimizado para dispositivos móviles. Puedes acceder desde cualquier smartphone o tablet con una experiencia de usuario adaptada."
            }
        ]
    },
    {
        category: "Contribuciones",
        questions: [
            {
                question: "¿Puedo contribuir con mis propios apuntes?",
                answer: "Aún no estamos aceptando contribuciones externas, pero planeamos habilitar esta opción en el futuro si el proyecto crece lo suficiente. No obstante, invitamos a aquellos usuarios interesados a contactarnos para discutir posibles colaboraciones."
            },
            {
                question: "¿Puedo reportar errores en los apuntes?",
                answer: "Sí, por favor. La calidad del contenido es nuestra prioridad. Puedes reportar errores a través de nuestro formulario de contacto o directamente por correo electrónico."
            },
            {
                question: "¿Cómo puedo sugerir nuevos temas o mejoras?",
                answer: "Nos encantaría escuchar tus sugerencias. Puedes enviarnos tus ideas y comentarios a través de nuestra página de contacto. Valoramos mucho la opinión de nuestra comunidad."
            }
        ]
    },
    {
        category: "Técnico",
        questions: [
            {
                question: "¿Con qué tecnologías está construida la plataforma?",
                answer: "El frontend usa Next.js, React, TypeScript y Tailwind CSS, y el backend Spring Boot con PostgreSQL. Las cuentas se gestionan con Keycloak y las fórmulas matemáticas se renderizan con KaTeX."
            },
            {
                question: "¿Es el proyecto de código abierto?",
                answer: "Sí, nuestro proyecto es de código abierto y está disponible en GitHub. ¡Las contribuciones son bienvenidas!"
            },
            {
                question: "¿Por qué algunas fórmulas no se muestran correctamente?",
                answer: "Asegúrate de tener una conexión a internet estable y que tu navegador esté actualizado. Si el problema persiste, por favor repórtalo a través de nuestra página de contacto. Es posible que haya errores en el código ya que KaTeX no soporta todas las funciones de LaTeX."
            }
        ]
    }
]
