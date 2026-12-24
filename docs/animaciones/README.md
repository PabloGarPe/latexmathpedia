# Animaciones para los artículos

Ejemplos de todas en `/admin/animaciones` (sus textos están en `content/animaciones/`). Se escriben dentro de un `.mdx` de `content/posts/`, sin importar nada.

| Quieres enseñar… | Usa | Cuesta |
|---|---|---|
| Cómo cambia un código, con su UML si quieres | `<CodeSteps>` | Escribir el código de cada paso |
| Quién habla con quién y en qué orden | `<MessageFlow>` | Una línea por mensaje |
| Algo que se entiende moviéndolo | Un componente propio, como `<SecantTangent />` | Programarlo |
| Una explicación larga, tipo 3Blue1Brown | `<AnimationVideo>` con Manim | Un script de Python y generarlo |

## Código: `<CodeSteps>`

Cada `<CodeStep>` lleva un título, una explicación corta y el código **completo** de ese paso. La animación sale de comparar un paso con el siguiente, así que cambia pocas cosas cada vez y no renombres lo que sigue siendo lo mismo. Deja líneas en blanco alrededor de las etiquetas.

````mdx
<CodeSteps title="De un bucle a un stream" file="Suma.java">

<CodeStep title="Con un bucle">

Suma los pares.

```java
int suma = 0;
for (int n : numeros) if (n % 2 == 0) suma += n;
```

</CodeStep>

<CodeStep title="Con un stream">

Lo mismo, sin variable que cambie.

```java
int suma = numeros.stream().filter(n -> n % 2 == 0).mapToInt(n -> n).sum();
```

</CodeStep>

</CodeSteps>
````

`file` es el nombre que sale en la pestaña. Las líneas de código, de hasta 57 caracteres: es lo que cabe en un portátil sin desplazarse a los lados. El artículo «Patrones de diseño paso a paso» tiene 14 ejemplos. Las marcas se calculan solas comparando con el paso anterior: verde, línea nueva o cambiada; azul, línea que solo ha cambiado de sitio. Cambiar la sangría no cuenta. El botón «Abrir en grande» abre la animación en otra pestaña, a todo el ancho; por eso no puede haber dos con el mismo título en un artículo.

### Con el UML al lado

Añade un segundo bloque, `uml`, en los pasos que quieras. Si en un paso no cambia, se omite y sigue el anterior. Las clases se colocan solas, y las nuevas y las que cambian se marcan. La sintaxis es la de PlantUML, pero solo esto:

````mdx
```uml
interface Canal {
  + enviar(texto)
}
abstract class Avisador {
  + avisar(texto)
  # {abstract} crearCanal()
}
class AvisadorEmail
AvisadorEmail --|> Avisador
Avisador ..> Canal : usa
```
````

| Se escribe | Significa |
|---|---|
| `A --\|> B` | A hereda de B |
| `A ..\|> B` | A implementa B |
| `A --> B` | A conoce a B |
| `A ..> B` | A depende de B |
| `A *-- B` | A se compone de B |
| `A o-- B` | A agrega B |

Toda clase que salga en una relación tiene que estar declarada. El texto tras `:` es el rótulo. Hasta unas ocho clases se lee bien; en el móvil el diagrama va debajo del código y se desplaza a los lados.

## Mensajes: `<MessageFlow>`

Los participantes van en `nodes`, separados por `|`. Cada línea es un paso: `A -> B: mensaje // nota`. La nota es opcional.

- Varios destinos a la vez: `Sujeto -> Pantalla, Correo: actualizar()`.
- Algo que hace uno mismo: `Servidor -> Servidor: monta el HTML`.
- Hasta cuatro participantes y mensajes de unos 30 caracteres para que se lea en el móvil.

````mdx
<MessageFlow title="Abrir una conexión TCP" nodes="Cliente | Servidor">

```
Cliente -> Servidor: SYN // Pide abrir la conexión.
Servidor -> Cliente: SYN + ACK
Cliente -> Servidor: ACK // Conexión abierta.
```

</MessageFlow>
````

## Componente propio

Para lo que hay que tocar. Modelo: `components/animations/secant-tangent.tsx` (SVG al ancho real, sin librería; los cálculos, en `lib/animations/` con tests). Para una nueva, `components/animations/plot.tsx` trae los ejes, el punto que se arrastra (en horizontal, `Handle`; por el plano, `DragPoint`; los dos con teclado), las flechas, el reloj con «Reproducir» (`useClock` y `TimeControl`), los deslizadores, los botones y la animación con su «reducir movimiento». Colores: azul, lo exacto; naranja, lo que se calcula o se mueve; verde, se cumple; rojo, falla. Se añade a `components/animations/lazy.tsx`, para que solo lo descargue quien lo ve, y a `components/mdx/components.tsx`.

Las que hay se escriben sin parámetros:

| Componente | Qué enseña |
|---|---|
| `<SecantTangent />` | De la recta secante a la tangente |
| `<QuadratureNodes />` | Mover los nodos de una cuadratura y ver su grado de precisión |
| `<FixedEnds />` | Gauss, Radau y Lobatto al fijar los extremos |
| `<NoisyWeights />` | Pesos negativos y ruido: Newton-Cotes contra Gauss |
| `<DirectionField />` | Soltar un punto en un campo de direcciones |
| `<PendulumPhase />` | Reducción de orden: el péndulo y su plano (θ, θ′) |
| `<IntegralSteps />` | Cada área es lo que avanza el método |
| `<LipschitzCone />` | La condición de Lipschitz como un cono |
| `<SolutionBranches />` | Una solución, infinitas o una que explota |
| `<BlowUpTime />` | x′ = x²: la asíntota se mueve con la condición inicial |
| `<ExtendSolution />` | Prolongar una solución, con y sin unicidad |
| `<LeavingCompacts />` | Una solución maximal sale de cualquier compacto |
| `<FundamentalFunnel />` | La desigualdad fundamental como un embudo |
| `<FlowBlob />` | El flujo mueve una mancha de condiciones iniciales |
| `<TraceDeterminantMap />` | El plano traza-determinante y el retrato de cada punto |
| `<TwoRails />` | Las direcciones propias como dos carriles |
| `<ExponentialGrid />` | La exponencial de una matriz deforma la cuadrícula |
| `<StraightenFlow />` | Rectificación del flujo cerca de un punto regular |
| `<ConjugatePortraits />` | Conjugación: dos puntos a la par en dos retratos |
| `<SpringRoots />` | Muelle con rozamiento y las raíces en el plano complejo |
| `<ForcedSpring />` | Resonancia: frecuencia contra fuerza |
| `<SturmZeros />` | Separación y comparación de Sturm |
| `<EnergyLevels />` | Una integral primera como curva de la que no se sale |
| `<GrowingParallelogram />` | Fórmula de Liouville: el área depende de la traza |
| `<LagrangeConstant />` | Fórmula de Lagrange: la constante que depende de t |
| `<TransactionAnomalies />` | Cuatro anomalías con cuatro niveles de aislamiento |
| `<SnapshotIsolation />` | MVCC: cada transacción con su foto de los datos |
| `<EntityLifecycle />` | Un objeto por los estados de JPA, con su SQL pendiente |
| `<InheritanceTables />` | Una jerarquía de clases en las tres estrategias de tablas |
| `<LazyLoading />` | Carga perezosa, n + 1 consultas y `join fetch` |
| `<ShardedDocuments />` | Fragmentación por hash, copias y servidores que se caen |
| `<ReplicaLag />` | Maestro y esclavos: copias que llegan tarde |
| `<NetworkCut />` | CAP: cortar la red y reservar la última habitación |
| `<ConfidenceIntervals />` | Cien intervalos de confianza y los que fallan |
| `<YourInterval />` | Un solo intervalo, sin saber si acierta |
| `<LikelihoodDrag />` | Arrastrar la densidad sobre los datos y dibujar la verosimilitud |
| `<LikelihoodPeak />` | El pico de la verosimilitud, más estrecho con más datos |
| `<TwoBells />` | Errores de tipo I y II y potencia con una raya que se mueve |
| `<PValueArea />` | El p-valor como área desde lo observado |
| `<NeymanPearson />` | La región crítica como una compra con presupuesto α |
| `<EmpiricalCdf />` | Ojiva empírica y distancia máxima hasta F |
| `<InverseTransform />` | Simular con F⁻¹: del número uniforme al dato |
| `<AnovaGroups />` | Tres grupos, CMF, CME y F |
| `<FSimulation />` | Reparto de F en muchos experimentos |
| `<RiemannLebesgue />` | La misma función cortada por el eje x o por alturas |
| `<SimpleStairs />` | Las funciones simples sₙ que suben hasta f |
| `<DirichletSums />` | Función de Dirichlet: sumas de Riemann según la etiqueta y la de Lebesgue |
| `<CoverRationals />` | Tapar los racionales con cajas de longitud ε/2ⁿ |
| `<DyadicBoxes />` | Cuadrados diádicos por dentro y recubrimiento por fuera |
| `<EscapingArea />` | Tres bloques de área 1 cuyo límite es 0 |
| `<DominatedRoof />` | Convergencia dominada: el techo integrable |
| `<GrowingArea />` | Convergencia monótona |
| `<FourierCircles />` | Círculos encadenados que dibujan el escalón |
| `<GibbsPeak />` | El pico de Gibbs, con lupa |
| `<FejerAverage />` | Media de las sumas parciales (Fejér) |
| `<TurnStretchTurn />` | SVD: el círculo unidad que gira, se estira y vuelve a girar |
| `<StretchFinder />` | Buscar el mayor estiramiento de una matriz (norma 2) |
| `<RankPicture />` | Una imagen reconstruida con sus k primeros valores singulares |
| `<NudgedLines />` | Un sistema mal condicionado: mover b una centésima |
| `<CrossingAngle />` | El número de condición como lo alargado de un rombo |
| `<SmallResidual />` | Residuo pequeño con error grande |
| `<ErrorSquares />` | Mínimos cuadrados con los cuadrados dibujados |
| `<ShadowOnPlane />` | La proyección de b sobre el plano de las columnas |
| `<IterationStairs />` | Jacobi y Gauss-Seidel sobre dos rectas |
| `<SpectralSpeed />` | El radio espectral como velocidad |
| `<PowerTurns />` | Método de la potencia: un vector que gira |
| `<PreimageStrip />` | Continuidad: un abierto que se arrastra y su preimagen |
| `<ChangeTopology />` | La misma función con salto, con otras topologías en la salida |
| `<CoverGame />` | Compacidad: tapar [0, 1] con los menos intervalos posibles |
| `<EscapingCover />` | Los abiertos (1/n, 2), que nunca tapan (0, 1] con una cantidad finita |
| `<CloseSegment />` | Un segmento que se cierra en circunferencia y sus abiertos |
| `<GlueSurface />` | Un cuadrado que se pega en cilindro, banda de Möbius o toro |
| `<GluedPatch />` | Una mancha sobre la costura y sus trozos en el cuadrado |
| `<UnitBalls />` | La bola abierta con cuatro métricas del plano |
| `<SchedulerRace />` | Los mismos procesos con FCFS, SJF y Round Robin, con la cola y la espera media |
| `<QuantumSlider />` | El quantum de Round Robin, con lo que se pierde en cambios de contexto |
| `<Starvation />` | Un proceso largo al que se le cuelan los cortos, y el envejecimiento |
| `<LostUpdate />` | Dos hilos que suman 1; quien lee decide el orden y pierde una suma |
| `<OfficeBathroom />` | El baño de la oficina, con semáforo a 1, a 2 y con mutex |
| `<DeadlockCycle />` | Dos procesos, dos recursos y el ciclo de esperas |
| `<AddressTranslation />` | Una dirección que pasa por la TLB, la tabla de páginas y su marco |
| `<PageReplacement />` | FIFO, LRU y el óptimo con la misma secuencia |
| `<DiskGrow />` | Un fichero que crece, seguido o en bloques sueltos |
| `<FindBlock />` | Lo que hay que recorrer hasta el bloque k: seguido, FAT e i-nodo |
| `<HardLinks />` | Nombres, enlaces simbólicos y el contador del i-nodo |
| `<RaidFailure />` | RAID 0, 1 y 5 al romper discos |
| `<AssemblyLine />` | La cadena de tres etapas de los apuntes: de uno en uno y en cadena |
| `<PipelineHazard />` | Cinco instrucciones por el cauce, una dependencia RAW y el reenvío |
| `<BranchGuess />` | Un salto condicional: esperar o suponer que no salta |
| `<MatrixWalk />` | Una matriz por filas y por columnas, con lo que hay en la caché |
| `<ConflictWays />` | Bloques que compiten por la misma línea, en directa y con dos vías |
| `<AmdahlBar />` | El programa de 100 segundos y lo que baja al acelerar una parte |
| `<CoresLimit />` | La parte secuencial, que no baja por muchos núcleos que haya |
| `<ToyFloats />` | Los números que tiene una coma flotante de pocos bits y el que se guarda |
| `<TenthSum />` | 0,1 + 0,2 con lupa: los dos llegan pasados y la suma cae entre dos números |
| `<Cancellation />` | Restar dos números casi iguales con 8 cifras |
| `<RootRace />` | Bisección, secante y Newton sobre x³ − 2x − 5, con zoom en cada paso |
| `<NewtonDrag />` | Newton sobre x³ − x con el punto de salida en la mano y a qué cero llega cada uno |
| `<Cobweb />` | La telaraña del punto fijo: entra o sale según la pendiente |
| `<CorrectDigits />` | Cifras correctas en cada paso con cuatro métodos |
| `<RungeNodes />` | Runge: más nodos iguales, más oscilaciones; con Chebyshev se calman |
| `<SemicircleNodes />` | Los nodos de Chebyshev como sombra de una media circunferencia |
| `<NodalPolynomial />` | El polinomio nodal de cinco nodos que se arrastran |
| `<OneSidedCentered />` | La derivada con la secante de un lado y con la centrada |
| `<RoundingStairs />` | La gráfica de eˣ ampliada hasta ver los escalones del redondeo |
| `<StepError />` | El error de derivar frente al paso, con forma de V |
| `<PositiveTest />` | Una enfermedad rara y su prueba: quedarse con los positivos y volver a medir |
| `<UrnColumns />` | La urna de los apuntes en columnas: probabilidad total y Bayes |
| `<AlignedCuts />` | Dos cortes que se arrastran: independientes si quedan a la misma altura |
| `<RunningMean />` | La media de un dado, tirada a tirada, y los puntos que lleva de más |
| `<ThreeScales />` | Cuarenta sumas divididas entre 1, entre n y entre √n |
| `<SumOfCopies />` | Una distribución dibujada a mano y la suma de sus copias, que acaba en campana |
| `<MountainCut />` | Una densidad conjunta en 3D que se corta: condicionada y marginal |
| `<PushToWall />` | Los granos de la montaña empujados contra un eje: la marginal |
| `<CorrelationTilt />` | La normal de dos variables con ρ y un corte que se arrastran |
| `<MirrorNormal />` | X y −X: la misma campana con los valores cambiados de lado |
| `<OmegaSweep />` | Tres sucesiones sobre [0, 1] y cuál de las cuatro convergencias cumplen |
| `<BandPaths />` | Sesenta medias y una banda ε: ley débil y ley fuerte |
| `<CircleWalk />` | Un punto por la circunferencia: ∇f, ∇g y lo que empuja a lo largo de la curva |
| `<TouchingLevel />` | Subir la curva de nivel hasta que solo toca la restricción |
| `<FalseCandidate />` | Gradientes alineados con y sin extremo (y = x³, y = x²) |
| `<ThreeSums />` | Los sumandos de 1/2ⁿ, 1/n² y 1/n en fila, con el mismo n |
| `<DoublingGroups />` | Condensación: grupos de 1, 2, 4, 8… sumandos que se igualan |
| `<ReorderToTarget />` | La armónica alternada reordenada para que sume lo que se elija |
| `<DarbouxSqueeze />` | Sumas inferior y superior de una partición que se corta tocando; con Dirichlet no se cierran |
| `<GapColumn />` | La diferencia entre las dos sumas de una función monótona, en una columna |
| `<AreaRate />` | El área acumulada debajo y la tira nueva: su pendiente es f(x) |
| `<AnyPrimitive />` | Regla de Barrow: subir o bajar la primitiva no cambia G(b) − G(a) |
| `<EpsilonBand />` | Tres sucesiones de funciones y la banda ε alrededor del límite |
| `<WaitingTimes />` | El N que necesita cada punto, y si hay uno para todos |
| `<BernsteinFit />` | Una línea quebrada que se dibuja y su polinomio de Bernstein |
| `<TokenReader />` | El AFD de los apuntes (acaba en 11): se le dan ceros y unos y la ficha salta |
| `<ManyTokens />` | Un AFND con varias fichas a la vez y los grupos que forman |
| `<TellApart />` | Dos fichas que leen lo mismo desde dos estados: ¿se distinguen? |
| `<MergeStates />` | Minimización: los colores se separan y los estados iguales se funden |
| `<FiniteForgets />` | Un autómata que solo lee aes acaba confundiendo dos cantidades |
| `<StackCounter />` | aⁿbⁿ con una pila: sube, baja y por qué falla |
| `<GrowingTree />` | La gramática S → ab / aSb: la pila y el árbol de derivación a la vez |
| `<TwoTrees />` | Una expresión con dos árboles y dos resultados |
| `<OnePencil />` | Los puentes de Königsberg y otras figuras, para dibujarlas de un trazo |
| `<InAndOut />` | Cada pasada por un punto gasta dos líneas |
| `<Untangle />` | Arrastrar vértices hasta quitar los cruces: cubo, octaedro, K₅ y K₃,₃ |
| `<FewestColors />` | Colorear un grafo con los menos colores posibles |
| `<SearchTree />` | Buscar del 1 al 15 en un árbol: cada comparación apaga la mitad |
| `<TwoGrowingTrees />` | Las mismas claves en un árbol normal y en un AVL |
| `<RotateTree />` | Rotación simple y doble de los apuntes, con el factor de balance y las columnas del orden |
| `<LettersToSlot />` | De una palabra a su casilla: sumar letras o contar también el lugar |
| `<ProbeRace />` | Los nueve elementos de los apuntes con listas y con las tres exploraciones |
| `<CrowdedTable />` | Una tabla en círculo que se llena: atascos e intentos medios |
| `<TableGrows />` | La redispersión de los apuntes, de 6 a 13 casillas |
| `<HeapBoth />` | Montículo: añadir y sacar el menor, en el árbol y en el vector |
| `<HeapLinks />` | Padre e hijos de una posición, con la cuenta |
| `<WorkBoxes />` | Seis órdenes como casillas: lo que costaba la mitad y lo que se añade al doblar los datos |
| `<FasterMachine />` | Hasta qué tamaño llega cada orden con un ordenador más rápido |
| `<SplitTree />` | Divide y vencerás por niveles: gana la raíz, ganan las hojas o hay empate |
| `<SortBars />` | Inserción, burbuja, mezcla y rápida sobre la lista de los apuntes |
| `<SortRace />` | Los cuatro a la vez con 32 números, una comparación por turno |
| `<PivotLevels />` | La rápida por niveles según quién hace de pivote |
| `<GreedySack />` | La mochila de los apuntes con tres reglas voraces, con cortes o con minerales enteros |
| `<SackTable />` | La tabla de la programación dinámica y el camino de vuelta |
| `<SackTree />` | El árbol de decisiones de la vuelta atrás, con y sin poda |
| `<SurfaceZoom />` | Una superficie lisa, un pliegue y un pico, cada vez más de cerca, contra un plano |
| `<DirectionCut />` | Cortes en todas las direcciones: la pendiente de cada uno y la que diría el plano |
| `<GradientCompass />` | El gradiente sobre las curvas de nivel y la pendiente hacia donde caminas |
| `<QuadraticShape />` | La forma cuadrática con sus tres coeficientes: cuenco, cumbre, silla y canal |
| `<CurvatureCompass />` | Un corte que gira por un punto crítico: las direcciones propias son las de mayor y menor curvatura |
| `<RollingBalls />` | Canicas cuesta abajo en las dos funciones de los apuntes |
| `<CircleWindow />` | Un punto de la circunferencia con la ventana en la que y es función de x |
| `<CrossOnce />` | F cambia de signo una sola vez al subir por la vertical |
| `<FoldedGrid />` | Una cuadrícula que se dobla o se enrolla, con el jacobiano como cambio de área |
| `<ShortestWave />` | Una ola que sale de la raíz y llega a cada vértice por su camino de menor valor, con la tabla d e I |
| `<NegativeArc />` | La red de los apuntes con un arco de −4, por Dijkstra y por Ford-Moore-Bellman |
| `<MoneyLoop />` | Un circuito que se recorre las veces que quieras y lo que vale el camino en cada vuelta |
| `<SendBack />` | Un cuasicamino con un arco negativo: mandar más por él y ver cuánto llega |
| `<PipeGame />` | Tuberías en las que se marca un cuasicamino y se envía su holgura, hasta el flujo máximo y su corte |
| `<CutFinder />` | Un corte que se elige tocando vértices: lo que cabe y lo que pasa |
| `<TwoGrowths />` | Prim y Kruskal a la vez en el mismo mapa |
| `<SwapEdge />` | Añadir una arista a un árbol, cerrar un ciclo y quitar la más cara |
| `<CheapestExit />` | La arista más barata que sale de una zona cualquiera (teorema 2.3) |
| `<PushLine />` | La recta de nivel que se empuja hasta que se despega de la región por una esquina |
| `<TurnLine />` | Se gira la dirección en la que se empuja y el óptimo salta de esquina en esquina |
| `<EdgeWalk />` | El símplex por las aristas, con el valor de cada variable y la que entra y sale de la base |
| `<OddCases />` | Empate en una arista, región sin fin y región vacía |
| `<MixColumns />` | Mezclar a mano las columnas de A hasta formar b |
| `<ReachB />` | b se arrastra por el espacio de requerimientos y la región factible cambia al lado |
| `<CornerPairs />` | Las seis parejas de columnas y el cruce de paredes que es cada una |
| `<LeftmostMix />` | Las columnas con su coste: el mínimo es el punto del cono más a la izquierda |
| `<PairGrid />` | Todas las parejas de dos tablas en una cuadrícula y las que enciende la condición del JOIN |
| `<JoinRows />` | Un JOIN fila a fila (INNER, LEFT, RIGHT, FULL): las filas viajan a juntarse y las solas salen con NULL |
| `<FanOut />` | Varias filas que casan con la misma: filas repetidas y una suma que se infla |
| `<FilterPlace />` | El mismo filtro en el ON y en el WHERE de un LEFT JOIN |
| `<QueryPipeline />` | Una consulta y su tabla, paso a paso en el orden en que se ejecuta |
| `<GroupSquash />` | Las filas se amontonan por grupo y cada montón se reduce a una |
| `<WhereOrHaving />` | Una condición en WHERE o en HAVING: cuándo vale y qué error da |
| `<ExistsScan />` | Una subconsulta con EXISTS, ciudad a ciudad y persona a persona |
| `<TuringTape />` | Una máquina de Turing sobre su cinta, con la regla que toca: suma, duplica o no para |
| `<MachineAndProgram />` | La misma suma con una máquina de Turing y con un programa While, a la vez |
| `<BeaverLab />` | Las cuatro reglas de una máquina de dos estados para escribirlas, y su recorrido (el juego del castor) |
| `<WaitingRoom />` | Un bucle con treinta entradas y la paciencia para esperar a que paren |
| `<DiagonalTable />` | La tabla de programas y entradas, y D, que lleva la contraria a la diagonal |
| `<PerfectDetector />` | Del detector perfecto a resolver la parada (teorema de Rice) |
| `<ClauseGame />` | Cláusulas que se eligen de dos en dos hasta la cláusula vacía |
| `<RuleWhy />` | Por qué lo que queda de una resolución es consecuencia, valga p lo que valga |
| `<UnifyPieces />` | La unificación como dos piezas con huecos |
| `<PredicateTree />` | La refutación de los apuntes con predicados, piso a piso |
| `<NestedEnvelopes />` | La petición que gana una cabecera en cada capa al bajar y la pierde al subir |
| `<HopByHop />` | Un paquete de enrutador en enrutador: cambian las MAC y las IP no |
| `<LostSegment />` | Una ventana deslizante con un segmento que se pierde |
| `<HalfAdder />` | Una XOR y una AND que suman dos bits |
| `<RippleAdder />` | Suma de cuatro bits con el acarreo de columna en columna, leída con y sin signo |
| `<NorLatch />` | Dos puertas NOR que se alimentan una a otra y recuerdan |
| `<ClockEdge />` | Un biestable D: Q solo copia D en los flancos del reloj |
| `<FetchLoop />` | Un programa en memoria y el bucle de traer, entender y hacer |
| `<CpuBus />` | El camino de datos del Computador Teórico, ciclo a ciclo, con una resta, una lectura y una escritura |
| `<PollOrInterrupt />` | La misma CPU preguntando al teclado o esperando a que la interrumpa |
| `<JunctionForms />` | Dos trozos de silicio, P y N, que se juntan y dejan una barrera de impurezas cargadas |
| `<BarrierHill />` | La barrera como una cuesta que baja con la tensión, y los electrones que pueden saltarla |
| `<DiodeCurve />` | La curva real de un diodo con sus tres modelos simplificados encima |
| `<DiodeFamily />` | Un LED que brilla según la corriente y un Zener que deja plana una tensión que tiembla |
| `<CmosGate />` | Inversor, NAND y NOR con los transistores como interruptores |
| `<MirrorNets />` | La red de arriba reflejada o copiada: con la copia hay cortos o salidas sueltas |
| `<SwitchingCharge />` | La energía que gasta un inversor, que solo sube cuando la salida cambia |
| `<ClosureBackpack />` | Los contadores de los apuntes: cada función se lleva su variable, o comparten una |
| `<LoopTrap />` | Tres funciones creadas en un bucle que capturan `i` o una copia |
| `<CurryStages />` | Currificación: dar los argumentos de uno en uno y usar la función a medias |
| `<LazyPipeline />` | Where, Select y Take en versión ansiosa (por filas) y perezosa (por columnas) |
| `<YieldPause />` | Un generador que se pausa en `yield return`, línea a línea |
| `<SkipTake />` | `Skip` y `Take` sobre una lista sin fin: los saltados también se generan |
| `<MasterWorker />` | El maestro reparte una suma, espera con `Join` y junta; sin `Join` sale mal |
| `<MergeParts />` | Qué operaciones se pueden partir y juntar, con la trampa de la media de medias |
| `<ThreadsCurve />` | El tiempo según el número de hilos, con lo que cuesta crearlos y turnarse |
| `<FrozenWindow />` | Pulsar un botón mientras se descarga algo, con el hilo parado y con `await` |
| `<ThreeDownloads />` | Tres descargas seguidas, con `WhenAll` y con `WhenAny` |
| `<FillTheHole />` | El factorial con un hueco: con k copias dentro unas de otras se llega hasta k |
| `<SelfCopy />` | Una función que se recibe a sí misma: el bucle infinito y el combinador Y |
| `<FixFactorial />` | `fix fact n` baja pidiendo copias y vuelve multiplicando; si se copia antes, no acaba |
| `<MethodLookup />` | Qué método se ejecuta: el compilador sube desde el tipo de la variable y la ejecución, desde el objeto |
| `<CastGlasses />` | Up-cast y down-cast como gafas: el objeto no cambia, lo que se le puede pedir sí |
| `<ListRace />` | Insertar, borrar o leer a la vez en un `ArrayList` y en una `LinkedList` |
| `<PositionCost />` | Mover contra caminar según la posición, con 1000 elementos |
| `<StackAndQueue />` | Las mismas letras en una pila y en una cola |
| `<ExceptionClimb />` | Una excepción que sube por la pila de llamadas, con sus `catch` y sus `finally` |
| `<CatchNets />` | Varios `catch` seguidos: el primero que encaja, y los que sobran si se ponen al revés |
| `<CascadeKnockout />` | Un enlace y sus reglas de CSS, que caen por origen, por especificidad y por orden |
| `<SpecificityDuel />` | La especificidad como tres contadores que se comparan de izquierda a derecha |
| `<InheritanceTree />` | Qué propiedades de `body` heredan los de dentro |
| `<BoxModel />` | Contenido, relleno, borde y margen: lo que se ve y lo que ocupa una caja |
| `<TwoHalves />` | Dos columnas al 50 % que dejan de caber al darles relleno |
| `<ResponsiveFrame />` | Una pantalla que se estrecha: ancho fijo, `@media` y rejilla |
| `<PageReload />` | «Ver más» recargando la página o pidiendo solo los datos |
| `<CallQueue />` | En qué orden ejecuta JavaScript lo encargado: lo que está en marcha, lo de fuera y la cola |
| `<PointingTest />` | Pulsar barras de distinto tamaño y distancia: tu recta de Fitts |
| `<ChoiceTest />` | Elegir entre 2, 4 u 8 botones igual de lejos: tu recta de Hick |
| `<MemoryTest />` | Hasta cuántas letras sueltas o siglas recuerdas |
| `<MenuCost />` | Lo que cuesta un menú: decidir (Hick) y llegar (Fitts) |

### Curiosidades y entradas antiguas rehechas

No son de una asignatura: van en `/blog/curiosidades` (#741) o acompañan a entradas que ya estaban (#752).

| Componente | Qué enseña |
|---|---|
| `<PythagorasSlide />` | Cuatro triángulos que resbalan: el hueco c² se parte en a² y b² |
| `<AngleSquares />` | Los cuadrados sobre los lados al abrir y cerrar el ángulo |
| `<RisingLine />` | Una recta que sube hasta rozar la curva: el punto con esa pendiente |
| `<RestlessSlope />` | La derivada de x²·sen(1/x) con tres aumentos |
| `<DominoBoard />` | El tablero sin dos esquinas y sus fichas de dominó |
| `<FourCards />` | La prueba de las cuatro cartas, con letras y en un bar |
| `<StairsSum />` | 1 + 2 + … + n como medio rectángulo |
| `<BallBoard />` | Bolas que caen por clavos y dibujan la campana |
| `<BellOnBars />` | La binomial, la normal encima y el error que se comete |
| `<StickeredQr />` | Pegatinas sobre un QR de verdad hasta que un lector de verdad no puede |
| `<QrAnatomy />` | Para qué sirve cada casilla de un QR |
| `<SpareLine />` | Seis puntos de una recta: los que se borran y los que mienten |
| `<PaintSecret />` | Acordar un color mezclando pintura delante de todos |
| `<PowerCloud />` | Potencias en un reloj: ir es fácil y volver es probar |
| `<MontyPlay />` | Las tres puertas, para jugar |
| `<MontyMany />` | Mil partidas con cada estrategia, y si se abre al azar |
| `<HundredDoors />` | Lo mismo con cien puertas |
| `<RoomPairs />` | Una raya por cada pareja de una sala, y las que coinciden |
| `<BirthdayCurve />` | Que coincidan dos cualesquiera o que alguien coincida contigo |
| `<RandomSurfer />` | Alguien que pulsa enlaces al azar, y las páginas que crecen con las visitas |
| `<LinkEditor />` | Poner y quitar enlaces y ver cómo cambia el orden |
| `<ColourShrink />` | Una foto con el color a trozos o con el brillo a trozos |
| `<BlockWaves />` | Un bloque de 8 × 8 que se dibuja sumando ondas |
| `<QualityDial />` | La calidad de un JPG: qué se ve y cuántos números quedan |
| `<BlindHill />` | Bajar una cuesta notando solo la inclinación, con pasos cortos o largos |
| `<LineLearns />` | Una recta que aprende, y el valle del error visto desde arriba |
| `<DragCountry />` | Un país que se arrastra por el mapa de Mercator sin cambiar de tamaño en la Tierra |
| `<CircleMaps />` | Los mismos círculos en tres proyecciones, que se transforman una en otra |
| `<RoundTriangle />` | Un triángulo sobre la esfera y lo que suman sus ángulos |
| `<PairOff />` | Emparejar los números con los pares o con los enteros |
| `<FractionSnake />` | Todas las fracciones en fila, en diagonal |
| `<DiagonalTrick />` | Una lista de decimales que se puede cambiar y el número que nunca está |
| `<MapOnMap />` | Un mapa encima del mismo mapa y el punto que no se mueve |
| `<SameKey />` | Pulsar la misma tecla muchas veces, con la telaraña |
| `<CurveByCurve />` | Picard: una curva cualquiera que acaba en la solución |
| `<SimpsonMix />` | Dos tratamientos con el reparto de casos difíciles a mano (datos de Charig y otros, 1986) |
| `<SimpsonArrows />` | Los mismos datos como flechas que se suman |
| `<BusStop />` | Llegar a la parada a cualquier hora y apuntar la espera |
| `<GapShare />` | Los huecos largos: la mitad de la lista y casi todo el tiempo |
| `<FirstDigits />` | Primera cifra de tres listas de números frente a la ley de Benford |
| `<YourDigits />` | La primera cifra de los números que se invente quien lee |
| `<GrowingDigit />` | Una cantidad que crece multiplicándose y la cifra que lleva delante |
| `<LetterCheck />` | Un DNI inventado: estropear cifras y ver si la letra cuadra |
| `<OtherDivisor />` | Qué despistes se cuelan al dividir entre otro número |
| `<ThreeCircles />` | Hamming (7, 4) con tres círculos que señalan el bit estropeado |
| `<FourQuestions />` | Quince casillas y cuatro preguntas de sí o no |
| `<ExtraCost />` | Lo que añade repetir y lo que añade Hamming |
| `<WordMorph />` | De una palabra a otra con el mínimo de cambios |
| `<EditTable />` | La tabla de la distancia de edición, rellenándose |
| `<Suggest />` | Un corrector con un diccionario pequeño |
| `<LookBack />` | Lo repetido de un texto, como copias de lo que ya ha salido |
| `<HuffmanGrows />` | El árbol de Huffman de una palabra, unión a unión |
| `<ZipAgain />` | Tres ficheros comprimidos varias veces (tamaños de zlib) |
| `<OneNeuron />` | Una raya que separa puntos de dos colores, o no puede |
| `<ManyNeurons />` | Varias rayas que rodean una mancha |
| `<CurveFromRamps />` | Una curva hecha sumando rampas |
| `<NextWord />` | Un chatbot de juguete: elegir la siguiente palabra |
| `<Temperature />` | Las mismas probabilidades, más frías o más calientes |
| `<HowFarBack />` | Lo que cambia al mirar una, dos o tres palabras atrás |
| `<ThreeCounts />` | Las mismas papeletas contadas de tres maneras |
| `<VoteCycle />` | Tres opciones que se ganan en círculo: el orden decide |
| `<SeatBySeat />` | D’Hondt, escaño a escaño, sobre la tabla de cocientes |
| `<BigOrSmall />` | Los mismos votos en zonas grandes o pequeñas |
| `<SplitYear />` | Un euro al 100 % cobrando los intereses cada vez más a menudo |
| `<MortgageYears />` | Qué parte de cada cuota de una hipoteca son intereses |
| `<Outbreak />` | Gente que se mueve por una caja y se contagia |
| `<FlattenCurve />` | La curva de una epidemia al cambiar los contactos |
| `<FullHotel />` | El hotel infinito: hacer sitio a uno o a un autobús sin fin |
| `<EveryBus />` | Infinitos autobuses en el hotel, y de quién es cada habitación |
| `<NineZoom />` | Una lupa entre 0,999… y 1 |
| `<BeatIt />` | Un número menor que 1 y los nueves que lo pasan |
| `<SquaresInside />` | La raíz de 2: dos cuadrados dentro de otro, y otra vez |
| `<TryFractions />` | La mejor fracción para la raíz de 2 con cada denominador |
| `<RulerCoast />` | Una costa medida con reglas cada vez más cortas |
| `<Snowflake />` | El copo de Koch: borde infinito y superficie finita |
| `<OpenPadlock />` | RSA: el candado abierto que viaja y vuelve cerrado |
| `<SplitIsHard />` | Multiplicar dos primos frente a separarlos |
| `<SignedOrder />` | El candado al revés: firmar y comprobar |
| `<TwoPrints />` | Dos textos casi iguales y sus huellas SHA-256 |
| `<SaltedTable />` | Una lista de contraseñas robada, con y sin sal |
| `<CrackTime />` | Cuánto aguanta cada tipo de contraseña |
| `<EnigmaLamp />` | Una tecla de Enigma y el camino de la corriente |
| `<SlideTheGuess />` | Deslizar una palabra sospechada y tachar sitios |
| `<BlameBack />` | La culpa del error hacia atrás en una red de tres números |
| `<FadingBlame />` | La culpa que se apaga o se dispara con muchas capas |
| `<FillGaps />` | Una tabla de notas con huecos que se rellenan |
| `<YourTaste />` | Tus notas te mueven por el plano de los gustos |
| `<MixTones />` | Notas que se suman en una onda (suena al pulsar) |
| `<TryTone />` | Preguntar a una onda si lleva un tono dentro |
| `<PullApart />` | Una onda separada en barras, y quitar un pitido |
| `<ZoomCurve />` | La lupa sobre una curva suave, un pico y una arrugada |
| `<ZoomGrid />` | Una cuadrícula deformada que de cerca es recta |
| `<ZoomArrows />` | El campo de un péndulo cerca de su reposo |
| `<DropShadow />` | El punto de una recta que queda más cerca |
| `<MeanShadow />` | La media como el número que menos se equivoca |
| `<WaveByWave />` | Copiar una forma onda a onda |
| `<SameTrick />` | La diagonal en una tabla de números y en otra de programas |
| `<Barber />` | El barbero que no puede existir |
| `<ReadStatement />` | Un enunciado por partes: qué se da y qué se quiere |
| `<BreakTheProof />` | El teorema de Bolzano sin una de sus hipótesis |
| `<FindTheBug />` | La demostración de que 2 = 1: buscar la trampa |
| `<TenOrders />` | Diez órdenes de LaTeX para probar |
| `<CopyFormula />` | Copiar una fórmula en LaTeX, y comprobar si es igual |
| `<ErrorDoctor />` | Los errores típicos de LaTeX y su arreglo |

## Vídeo con Manim

Hacen falta LaTeX, `ffmpeg`, y las librerías `cairo` y `pango`. Manim va en un entorno aparte, fuera del repo:

```bash
uv venv --python 3.13 ~/manim-env
uv pip install --python ~/manim-env/bin/python manim

cd docs/animaciones/manim
~/manim-env/bin/manim -ql --media_dir /tmp/manim secante_tangente.py SecanteTangente          # borrador rápido
~/manim-env/bin/manim -qh --fps 30 --media_dir /tmp/manim secante_tangente.py SecanteTangente  # final
```

Después se comprime y se saca la portada:

```bash
ffmpeg -i /tmp/manim/videos/secante_tangente/1080p30/SecanteTangente.mp4 -vf scale=1280:-2 -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart -an public/animaciones/secante-tangente.mp4
ffmpeg -ss 5.5 -i public/animaciones/secante-tangente.mp4 -frames:v 1 -q:v 4 public/animaciones/secante-tangente.jpg
```

El script se guarda en `docs/animaciones/manim/` para poder corregir el vídeo más adelante. Uno de 15 segundos ocupa unos 200 KB. En el texto de los vídeos, coma decimal.

## Descartado: manim-web

[manim-web](https://github.com/maloyan/manim-web) dibuja escenas de Manim en el navegador, pero son 0,55 MB comprimidos para una sola animación (el vídeo entero de la misma escena ocupa 0,2 MB). Está en la galería para comparar y no se puede usar en los artículos.
