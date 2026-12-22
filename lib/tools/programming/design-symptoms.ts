// Del síntoma al patrón (Diseño del Software): generado de «Del síntoma al patrón» de la chuleta de DS. Cada fila es lo que se ve en el código,
// la pregunta que separa candidatos parecidos y el patrón o refactorización hacia la que apunta.
export type Symptom = { group: string; see: string; ask: string; to: string }

export const SYMPTOMS: Symptom[] = [
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "switch/if sobre un tipo, enum, String o flag que elige cómo hacer la misma operación; suele repetirse en varios métodos",
    "ask": "La variante la elige alguien de fuera (cliente, usuario, configuración) y puede cambiar en ejecución",
    "to": "Strategy"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "El mismo switch sobre un estado en varias operaciones, con state = X dentro de las ramas",
    "ask": "Lo cambian las propias operaciones; se puede dibujar como diagrama de estados",
    "to": "State"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "Varios booleanos o enteros que juntos codifican un «modo»",
    "ask": "Admiten combinaciones que no son ningún estado",
    "to": "State"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "if/switch que traduce un dato (\"circle\") a una clase para hacer new, repetido en varios sitios",
    "ask": "Las clases concretas pueden cambiar o aumentar",
    "to": "Factoría simple"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "El mismo switch sobre la plataforma, proveedor o tema en cada punto donde se crea algo",
    "ask": "Los productos solo tienen sentido juntos",
    "to": "Abstract Factory"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "instanceof o if para saber si un elemento es simple o un grupo antes de operar con él",
    "ask": "La estructura es recursiva (parte-todo)",
    "to": "Composite"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "instanceof y llamadas distintas a clases que hacen el mismo papel con distinta interfaz",
    "ask": "No se pueden (o no se deben) modificar esas clases",
    "to": "Adapter"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "Un listener con un switch sobre la etiqueta o el origen del evento, que conoce todas las operaciones",
    "ask": "La acción se guarda, se deshace, se reutiliza o la define la aplicación",
    "to": "Command"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "instanceof para elegir el objeto que acompaña a otro (cada figura, su manipulador)",
    "ask": "Hay dos jerarquías paralelas",
    "to": "Factory Method"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "instanceof y casts sobre el tipo de nodo de una estructura, repetidos en cada operación, para tratar cada clase a su manera",
    "ask": "Los tipos de elemento son estables y lo que crece son las operaciones",
    "to": "Visitor"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "Lo que hay que ejecutar depende de la clase de dos objetos (figura × impresora): la sobrecarga elige siempre la versión general",
    "ask": "",
    "to": "Visitor (despacho doble)"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "instanceof y downcast sobre tipos propios para tratar cada uno a su manera (Dibujo con Rectangulo, Circulo)",
    "ask": "Es comportamiento que debería tener cada tipo",
    "to": "Sin patrón: polimorfismo; interfaz que pide lo que el cliente necesita (OCP)"
  },
  {
    "group": "Condicionales: switch, if, instanceof",
    "see": "if (x == null) antes de usar un colaborador opcional",
    "ask": "Hay un comportamiento «no hacer nada» razonable",
    "to": "Estrategia por defecto o Null Object"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Interfaz x = new Concreta() en la lógica de negocio: usa la interfaz pero nombra la clase al crear",
    "ask": "La clase concreta puede cambiar (o hay que sustituirla en tests)",
    "to": "Factoría simple inyectada"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Un método con un proceso fijo que en medio crea un objeto, y subclases que deberían crear otro",
    "ask": "La jerarquía ya existe y crear es un paso de un proceso heredado",
    "to": "Factory Method"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Un framework o clase base que sabe cuándo crear pero no qué",
    "ask": "",
    "to": "Factory Method"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Una factoría inyectada que permite combinaciones inválidas (pizzería de NY con factoría de Chicago)",
    "ask": "El emparejamiento creador–producto es fijo",
    "to": "Factory Method"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Grupos de clases con el prefijo de su familia (MotifWindow, PMWindow) que nada impide mezclar",
    "ask": "La familia se elige una vez para toda la aplicación",
    "to": "Abstract Factory"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Factory Method repetido en varios clientes: n clientes × m familias de subclases",
    "ask": "",
    "to": "Abstract Factory"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Tipos de objeto que el usuario define en ejecución (una figura guardada como plantilla): no hay clase que instanciar",
    "ask": "",
    "to": "Prototype"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Una jerarquía paralela de creadores que solo cambian el new (WholeNoteTool, HalfNoteTool…)",
    "ask": "Las clases creadoras no hacen falta por otros motivos",
    "to": "Prototype"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Clases u objetos que solo difieren en el valor de unos pocos atributos (una clase por duración de nota)",
    "ask": "",
    "to": "Prototype: una clase y un prototipo por valor"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Un cliente que copia objetos desde fuera: instanceof y getters solo para poder copiar",
    "ask": "",
    "to": "Prototype: que cada objeto se clone"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Los clientes instancian directamente las clases de un paquete que comparten interfaz",
    "ask": "No hace falta intercambiar la factoría",
    "to": "Encapsulate Classes with Factory"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Muchos constructores que no dicen qué crean; el tipo depende de qué parámetros son null",
    "ask": "",
    "to": "Replace Constructors with Creation Methods"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Los métodos de creación ocupan más de la interfaz de la clase que sus responsabilidades",
    "ask": "",
    "to": "Extract Factory"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Los datos y el código para crear un objeto, repartidos por varias clases (y las copias divergen)",
    "ask": "",
    "to": "Move Creation Knowledge to Factory"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Un objeto que debe ser único (logger, configuración, entorno) creado con new en varios sitios, o un public static compartido «por convención»",
    "ask": "Hace falta de verdad una única instancia, no solo acceso cómodo",
    "to": "Singleton (o crear uno en main e inyectarlo)"
  },
  {
    "group": "Creación de objetos: new",
    "see": "X.getInstance() repartido por métodos de negocio; tests que fallan según el orden",
    "ask": "Sobra el acceso global",
    "to": "Quitar el acceso global: obtenerlo en main y pasarlo"
  },
  {
    "group": "Creación de objetos: new",
    "see": "Una clase con todo estático que tiene estado o debería poder variar o implementar una interfaz",
    "ask": "",
    "to": "Singleton"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Subclases hermanas que solo redefinen uno o dos métodos, con código duplicado entre ellas",
    "ask": "Varía el algoritmo entero, o debe cambiar en ejecución",
    "to": "Strategy"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Subclases con métodos casi idénticos que solo difieren en algún paso: el esqueleto está copiado",
    "ask": "El esqueleto es estable y la variante es fija por clase",
    "to": "Template Method"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Subclases que redefinen un método y llaman a super antes o después (se puede olvidar)",
    "ask": "",
    "to": "Template Method con ganchos"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Nombres que combinan aspectos (FlyingQuietDuck), clases intermedias para factorizar, ganas de herencia múltiple: n· m clases",
    "ask": "Hay dos o más ejes independientes",
    "to": "Strategy, una por eje"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Explosión de subclases por combinación de añadidos (ScrollableTextViewWithBorder): 2^n",
    "ask": "Los añadidos mantienen la interfaz y se combinan por objeto",
    "to": "Decorator"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Una subclase de componente por acción (PasteMenuItem, PasteButton): n· m clases",
    "ask": "",
    "to": "Command"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Una subclase de una clase ajena que redefine métodos confiando en cómo está implementada (HashSet.addAll)",
    "ask": "",
    "to": "Composición y reenvío; Decorator si añade algo"
  },
  {
    "group": "Herencia y código repetido",
    "see": "Herencia «porque es un» que hereda operaciones que rompen el contrato (Stack extiende Vector)",
    "ask": "El subtipo no puede sustituir al base ante sus clientes",
    "to": "Composición (LSP)"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Tras cambiar el estado, un método llama uno a uno a otros objetos para ponerlos al día, y la lista crece con cada interesado",
    "ask": "Quien cambia no debe saber quién ni cuántos se enteran",
    "to": "Observer"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Interesados que preguntan periódicamente si algo ha cambiado (polling)",
    "ask": "",
    "to": "Observer"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "El modelo conoce sus vistas; la API depende de clases del cliente (dependencia al revés)",
    "ask": "",
    "to": "Observer (DIP)"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Un componente de biblioteca que necesita saber qué hacer en la aplicación (botón soldado a doc.guardar())",
    "ask": "La biblioteca define la interfaz y la aplicación la implementa",
    "to": "Command"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Peticiones que hay que guardar para después: deshacer, colas, registro, macros, transacciones",
    "ask": "La petición vive fuera del momento y del código que la creó",
    "to": "Command"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Una clase existente que ya hace el trabajo, con otros nombres, firmas o tipos",
    "ask": "La diferencia es de interfaz, no de comportamiento",
    "to": "Adapter"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "La tentación de que una clase de biblioteca implemente una interfaz de la aplicación",
    "ask": "La dependencia iría al revés",
    "to": "Adapter"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Una clase reutilizable que tendrá que trabajar con clases que aún no existen",
    "ask": "Las estructuras no se conocen de antemano",
    "to": "Adapter conectable"
  },
  {
    "group": "Dependencias y comunicación entre objetos",
    "see": "Código de negocio que usa directamente la API de una plataforma o biblioteca",
    "ask": "Hay (o habrá) otra plataforma",
    "to": "Capa propia: Abstract Factory, Adapter"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Dos métodos casi idénticos, uno para un elemento suelto y otro para una colección (mostrar(Graphic) / mostrar(Picture))",
    "ask": "",
    "to": "Composite"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Un contenedor que no puede contener otros contenedores (o lo hace con una segunda lista y otro bucle)",
    "ask": "",
    "to": "Composite"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Una clase con banderas o if para funcionalidades opcionales (if (conCabecera))",
    "ask": "Se combinan, cambian de orden o son de algunos objetos",
    "to": "Decorator; si solo hay huecos fijos antes y después, una lista de estrategias"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Funcionalidad extra de algunos objetos, no de toda la clase, que se decide en ejecución",
    "ask": "",
    "to": "Decorator"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Las clases de una estructura (árbol, AST, Composite) acumulan operaciones sin relación (imprimir, comprobar tipos, generar código); cada operación nueva toca todas",
    "ask": "Los tipos de elemento son estables",
    "to": "Visitor"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Una clase que mezcla unos datos con lo que depende de ellos (cómo se muestran, qué se hace al cambiar)",
    "ask": "",
    "to": "Observer (MVC)"
  },
  {
    "group": "Estructura y responsabilidades",
    "see": "Una clase que hace su trabajo y además crea a sus colaboradores concretos",
    "ask": "",
    "to": "Factoría inyectada (SRP, DIP)"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Métodos largos que lo hacen todo; o cadenas de this.paso1(), this.paso2()… («C con clases»)",
    "ask": "No se delega en otros objetos",
    "to": "Repartir responsabilidades"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Una clase Util o Helper con funciones sueltas",
    "ask": "¿Qué objeto del dominio es su dueño natural?",
    "to": "Mover cada método a su dueño"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "El emisor dicta los pasos al receptor, o pide sus datos para decidir fuera («cómo» en lugar de «quién»)",
    "ask": "",
    "to": "Pedir el resultado al que tiene los datos"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Getters y setters de todos los atributos, generados",
    "ask": "",
    "to": "Ocultar; exponer operaciones"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Diseño a partir de los atributos: los clientes conocen la representación y cambian con ella",
    "ask": "",
    "to": "Preguntar qué necesita el cliente y definirlo como contrato"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Muchos parámetros; añadir uno obliga a cambiar a todos los clientes",
    "ask": "¿Tiene un valor por defecto razonable? Entonces es una opción",
    "to": "Opciones como estado del objeto; operandos como parámetros"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Un método que asume que antes se llamó a otro (inicializar())",
    "ask": "",
    "to": "No hacer asunciones: comprobarlo"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Objetos a medio construir o que quedan incoherentes tras un método",
    "ask": "",
    "to": "Constructor y métodos dejan estado válido"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Un subtipo que lanza UnsupportedOperationException, no hace nada o endurece las precondiciones",
    "ask": "",
    "to": "LSP: no pertenece a la jerarquía, o dividir el tipo"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Una interfaz «gorda»; implementaciones con métodos vacíos",
    "ask": "",
    "to": "ISP: una interfaz por tipo de cliente"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Una clase con varias razones para cambiar (Employee calcula, persiste e imprime)",
    "ask": "El cambio ocurre de verdad",
    "to": "SRP: separar"
  },
  {
    "group": "Sin patrón: diseño básico (Tema 1)",
    "see": "Una jerarquía que solo clasifica (las clases «se parecen»)",
    "ask": "¿Algún cliente necesita tratarlas igual?",
    "to": "Si no, sin herencia"
  }
]

// «Qué quiero poder variar sin rediseñar…» (Método, Tema 2).
export const VARIATIONS: { vary: string; pattern: string }[] = [
  { vary: "qué clase concreta se crea", pattern: "Factoría simple" },
  { vary: "la subclase del objeto que se crea", pattern: "Factory Method" },
  { vary: "la familia de productos", pattern: "Abstract Factory" },
  { vary: "la única instancia de una clase", pattern: "Singleton" },
  { vary: "la clase que se crea, en ejecución, sin clases nuevas", pattern: "Prototype" },
  { vary: "la estructura y composición de un objeto", pattern: "Composite" },
  { vary: "la interfaz de un objeto", pattern: "Adapter" },
  { vary: "las responsabilidades de un objeto, sin herencia", pattern: "Decorator" },
  { vary: "un algoritmo", pattern: "Strategy" },
  { vary: "los estados de un objeto", pattern: "State" },
  { vary: "los pasos de un algoritmo", pattern: "Template Method" },
  { vary: "cuándo y cómo se atiende una petición", pattern: "Command" },
  { vary: "cuántos dependen de otro y cómo se enteran", pattern: "Observer" },
  { vary: "las operaciones sobre unos objetos, sin tocar sus clases", pattern: "Visitor" },
]
