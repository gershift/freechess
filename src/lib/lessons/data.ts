export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  fen?: string;
  moves?: string[];
}

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  level: "Inicial" | "Intermedio" | "Avanzado";
  minutes: number;
  sections: LessonSection[];
  practiceFen?: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "reglas-y-notacion",
    title: "Reglas esenciales y notación",
    summary: "Las reglas que más dudas generan y cómo leer y escribir jugadas en notación algebraica.",
    level: "Inicial",
    minutes: 8,
    sections: [
      {
        heading: "El objetivo y el jaque mate",
        paragraphs: [
          "El objetivo del ajedrez es dar jaque mate al rey contrario. El jaque mate es una posición en la que el rey está atacado y no puede escapar, capturar la pieza atacante ni bloquear el ataque.",
          "No se puede dejar al propio rey en jaque. Si una jugada expone al rey, es ilegal y no debe permitirse en el tablero.",
        ],
      },
      {
        heading: "Enroque",
        paragraphs: [
          "El enroque es la única jugada que mueve dos piezas a la vez: el rey y una torre. El rey se mueve dos casillas hacia la torre y la torre salta al otro lado.",
          "Para enrocar se necesita: que ni el rey ni la torre hayan movido, que no haya piezas entre ellos, que el rey no esté en jaque y que las casillas que atraviesa y ocupa no estén atacadas.",
        ],
        bullets: [
          "Enroque corto: rey de e1 a g1 y torre de h1 a f1 (con blancas).",
          "Enroque largo: rey de e1 a c1 y torre de a1 a d1 (con blancas).",
          "El enroque se anota O-O (corto) y O-O-O (largo).",
        ],
      },
      {
        heading: "Captura al paso y coronación",
        paragraphs: [
          "Cuando un peón avanza dos casillas desde su posición inicial y queda junto a un peón rival, este puede capturarlo al paso como si hubiera avanzado una sola casilla. La captura al paso solo es posible en la jugada inmediatamente posterior.",
          "Cuando un peón llega a la última fila, debe coronarse. Se elige dama, torre, alfil o caballo. La coronación no es opcional: siempre se cambia el peón por una pieza.",
        ],
        fen: "rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 2",
        moves: ["d4", "e4", "d5"],
      },
      {
        heading: "Tablas y finales de partida",
        paragraphs: [
          "Una partida termina en tablas por ahogado (el jugador que mueve no tiene jugadas legales y no está en jaque), por material insuficiente, por triple repetición de posiciones o por la regla de los cincuenta movimientos sin capturas ni movimientos de peón.",
          "La regla de los setenta y cinco movimientos es automática en muchas implementaciones; la de cincuenta puede reclamarse. FreeChess aplica las reglas de chess.js y muestra el motivo del final.",
        ],
      },
      {
        heading: "Notación algebraica",
        paragraphs: [
          "Cada casilla tiene un nombre: la letra de la columna (a-h) y el número de la fila (1-8). Las piezas se escriben con su inicial en español (R, D, T, A, C) y el peón no lleva inicial.",
          "Una captura se indica con x, el jaque con + y el mate con #. La coronación se escribe con la pieza elegida: e8=D. El enroque se anota O-O y O-O-O.",
        ],
        bullets: [
          "e4: peón de e2 a e4.",
          "Cf3: caballo a f3.",
          "Axc6: alfil captura en c6.",
          "O-O: enroque corto.",
          "e8=D#: coronación con mate.",
        ],
      },
    ],
    practiceFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    id: "valor-de-piezas",
    title: "Valor de las piezas y cambios",
    summary: "Cómo comparar piezas, cuándo cambiar y por qué la actividad puede pesar más que el material.",
    level: "Inicial",
    minutes: 7,
    sections: [
      {
        heading: "Valores orientativos",
        paragraphs: [
          "Los valores de las piezas son una guía, no una regla absoluta. Se suelen usar: peón 1, caballo 3, alfil 3, torre 5 y dama 9. El rey no tiene valor de cambio porque no puede capturarse.",
          "Estos valores sirven para calcular cambios rápidos, pero la posición puede modificarlos. Un alfil encerrado puede valer menos que un caballo activo; una torre en una columna abierta puede valer más que su valor nominal.",
        ],
      },
      {
        heading: "Cambios ganadores, iguales y perdedores",
        paragraphs: [
          "Un cambio es ganador si ganas material neto, igual si el balance es el mismo y perdedor si pierdes material. Antes de cambiar, revisa qué piezas quedan activas y qué estructura de peones resulta.",
          "Cambiar la dama no es ni bueno ni malo por sí mismo. Si tienes una ventaja posicional, cambiar damas suele simplificar; si estás atacando, puede ser el momento de mantenerlas.",
        ],
        bullets: [
          "No cambies una pieza activa por una pieza pasiva sin compensación.",
          "Evita cambiar si tu rival queda con la única pieza buena del tablero.",
          "Al cambiar peones, revisa si quedan debilidades en tu enroque.",
        ],
      },
      {
        heading: "Desarrollo e iniciativa",
        paragraphs: [
          "El desarrollo es el proceso de sacar las piezas de su casilla inicial y conectar las torres. Una pieza desarrollada suele valer más que un peón extra si la posición está abierta.",
          "La iniciativa es la capacidad de crear amenazas que obligan al rival a responder. A veces merece la pena ceder material para no perder la iniciativa.",
        ],
        fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
        moves: ["Nf3", "Nc6", "Bb5"],
      },
    ],
    practiceFen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
  },
  {
    id: "mate-dama-rey",
    title: "Mate con dama y rey",
    summary: "El procedimiento básico para rematar con dama y rey sin ahogar al rival.",
    level: "Inicial",
    minutes: 6,
    sections: [
      {
        heading: "La idea general",
        paragraphs: [
          "Con dama y rey contra rey, el bando fuerte debe empujar al rey rival hacia el borde del tablero. La dama corta las casillas de escape y el rey propio se acerca para apoyar el mate.",
          "El error más común es ahogar al rival. Antes de mover, comprueba si el rey contrario tiene alguna casilla legal; si no la tiene y no está en jaque, la partida termina en tablas.",
        ],
      },
      {
        heading: "Método paso a paso",
        paragraphs: [
          "Coloca la dama a distancia de caballo del rey rival para limitar su movimiento sin dar jaque innecesario. Acércalo con tu rey. Cuando los dos reyes estén enfrentados o cerca, la dama da mate en el borde.",
          "Si el rey rival está en una esquina, la dama puede dar mate en la fila o columna contigua, siempre que tu rey proteja la casilla.",
        ],
        bullets: [
          "Empuja al rey rival al borde con la dama.",
          "Acércalo con tu rey sin dejarlo en jaque.",
          "Evita ahogar: comprueba las casillas legales.",
        ],
        fen: "7k/8/8/8/8/8/8/K6Q w - - 0 1",
        moves: ["Qh7#"],
      },
    ],
    practiceFen: "7k/8/8/8/8/8/8/K6Q w - - 0 1",
  },
  {
    id: "mate-torre-rey",
    title: "Mate con torre y rey",
    summary: "La técnica para dar mate con torre y rey, la base de muchos finales.",
    level: "Inicial",
    minutes: 7,
    sections: [
      {
        heading: "La caja y la espera",
        paragraphs: [
          "La torre corta una fila o columna y forma una caja con el rey rival. El rey propio se acerca y la torre va reduciendo el espacio.",
          "Cuando el rey rival está en el borde, la torre da jaque mate en la misma fila, protegida por el rey. Si el rey está en la esquina, hay que vigilar el ahogado.",
        ],
      },
      {
        heading: "Errores frecuentes",
        paragraphs: [
          "No des jaques laterales sin necesidad: permiten al rey escapar. Tampoco acerques tu rey a una casilla controlada por el rey rival.",
          "La regla práctica es: reduce la caja, acerca el rey y solo entonces da jaque mate.",
        ],
        bullets: [
          "Usa la torre para cortar el tablero.",
          "Mantén la torre protegida cuando el rey rival pueda atacarla.",
          "Si el rey rival está en la esquina y tu rey está lejos, cuidado con el ahogado.",
        ],
        fen: "7k/8/8/8/8/8/8/K6R w - - 0 1",
        moves: ["Rh7#"],
      },
    ],
    practiceFen: "7k/8/8/8/8/8/8/K6R w - - 0 1",
  },
  {
    id: "oposicion",
    title: "Oposición y finales de peones",
    summary: "La oposición es la clave para ganar finales de rey y peón.",
    level: "Intermedio",
    minutes: 9,
    sections: [
      {
        heading: "Qué es la oposición",
        paragraphs: [
          "Dos reyes están en oposición cuando están en la misma columna con una casilla vacía entre ellos. El jugador que no tiene que mover tiene la oposición y suele ganar terreno.",
          "La oposición puede ser directa (misma columna) o lateral (misma fila). Dominar la oposición permite empujar al rey rival y apoyar la promoción de un peón.",
        ],
      },
      {
        heading: "La regla del cuadrado",
        paragraphs: [
          "Si un peón pasado está dentro del cuadrado formado por su casilla y la fila de coronación, el rey puede alcanzarlo. El cuadrado se cuenta desde la casilla del peón hasta la fila de coronación.",
          "Esta regla permite decidir rápidamente si un peón corona sin ayuda del rey. Si el rey está fuera del cuadrado, hay que calcular los tiempos.",
        ],
        bullets: [
          "Rey en e5 y peón en e4: el rey está en el cuadrado.",
          "La oposición se gana cediendo el turno.",
          "Un peón en la fila 2 avanza más rápido de lo que parece.",
        ],
        fen: "4k3/8/4K3/8/8/8/4P3/8 w - - 0 1",
        moves: ["Kd6", "Kd8", "e4", "Kc8", "e5", "Kd8", "e6", "Ke8", "e7"],
      },
      {
        heading: "Peones pasados y rey activo",
        paragraphs: [
          "Un peón pasado es el que no tiene peones rivales en su columna ni en las columnas adyacentes. Es una ventaja duradera en el final.",
          "El rey activo es una pieza de ataque en el final. Centralizar al rey y crear un peón pasado suelen ser los planes prioritarios.",
        ],
      },
    ],
    practiceFen: "4k3/8/4K3/8/8/8/4P3/8 w - - 0 1",
  },
  {
    id: "estructuras-de-peones",
    title: "Estructuras de peones",
    summary: "Cadenas, peones aislados, doblados y pasados: cómo leer la estructura antes de planificar.",
    level: "Intermedio",
    minutes: 10,
    sections: [
      {
        heading: "La cadena de peones",
        paragraphs: [
          "Una cadena de peones se forma cuando varios peones se apoyan entre sí. La base de la cadena es el peón que no tiene apoyo y suele ser el objetivo del rival.",
          "Atacar la base de la cadena obliga al rival a decidir si avanza o defiende. Si avanza, puede quedar débil; si no, la presión aumenta.",
        ],
      },
      {
        heading: "Peón aislado",
        paragraphs: [
          "Un peón aislado no tiene peones vecinos en las columnas adyacentes. Suele ser una debilidad en el final, pero en el medio juego puede dar actividad y espacio.",
          "El bando con peón aislado debe buscar actividad y evitar cambiar piezas sin compensación. El rival debe bloquear el peón y atacarlo.",
        ],
      },
      {
        heading: "Peones doblados y pasados",
        paragraphs: [
          "Los peones doblados son dos peones del mismo bando en la misma columna. Suelen ser débiles, aunque el peón de adelante puede controlar casillas útiles.",
          "Un peón pasado es una ventaja si el rival no puede detenerlo. La regla del cuadrado y la oposición ayudan a decidir si corona.",
        ],
        bullets: [
          "Identifica la base de la cadena antes de atacar.",
          "Con peón aislado, evita el final y busca piezas activas.",
          "Con peón pasado, activa el rey y elimina los bloqueadores.",
        ],
        fen: "rnbqkbnr/pp3ppp/4p3/2pp4/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
        moves: ["d4", "d5", "e6", "c5"],
      },
    ],
    practiceFen: "rnbqkbnr/pp3ppp/4p3/2pp4/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
  },
  {
    id: "tactus-basicas",
    title: "Tácticas básicas: clavadas, horquillas y descubiertas",
    summary: "Los motivos tácticos que aparecen una y otra vez, explicados con ejemplos.",
    level: "Inicial",
    minutes: 9,
    sections: [
      {
        heading: "Horquilla",
        paragraphs: [
          "Una horquilla es una jugada que ataca dos o más piezas a la vez desde una sola casilla. El caballo es el especialista, pero también puede hacerla el peón o la dama.",
          "La idea es atacar piezas de mayor valor para ganar material. Antes de jugar una horquilla, comprueba que las piezas atacadas no puedan capturar al atacante.",
        ],
        fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
        moves: ["Nxe5"],
      },
      {
        heading: "Clavada",
        paragraphs: [
          "Una clavada ocurre cuando una pieza no puede moverse sin exponer a una pieza de mayor valor, normalmente el rey. La pieza clavada queda inmovilizada y puede ser atacada.",
          "Una clavada absoluta es contra el rey: la pieza no puede moverse. Una clavada relativa es contra otra pieza y se puede romper si la compensación es suficiente.",
        ],
        bullets: [
          "Busca clavadas en diagonales y columnas abiertas.",
          "Ataca la pieza clavada con piezas de menor valor.",
          "Cuidado con las clavadas relativas: no siempre son definitivas.",
        ],
      },
      {
        heading: "Ataque descubierto",
        paragraphs: [
          "Un ataque descubierto ocurre cuando una pieza se mueve y abre la acción de otra pieza que estaba detrás. Si la pieza que se mueve también ataca, se produce un jaque doble.",
          "Los descubiertos son especialmente fuertes con la dama y la torre, o con el alfil y la dama en la misma diagonal.",
        ],
        fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
        moves: ["Qh5", "Nc6", "Qxf7#"],
      },
    ],
    practiceFen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
  },
  {
    id: "analizar-partidas",
    title: "Cómo analizar tus partidas",
    summary: "Un método simple para revisar partidas sin depender del motor desde el primer segundo.",
    level: "Intermedio",
    minutes: 8,
    sections: [
      {
        heading: "Primero, una pasada humana",
        paragraphs: [
          "Antes de encender el motor, recorre la partida y anota los momentos en los que dudaste, cambiaste el plan o sentiste que algo fallaba. Esa información es valiosa y no aparece en la evaluación.",
          "Intenta recordar qué consideraste en cada jugada. Si no lo recuerdas, no pasa nada: la revisión sirve para entrenar el hábito de buscar jugadas candidatas.",
        ],
      },
      {
        heading: "Jugadas candidatas",
        paragraphs: [
          "En cada posición, busca entre dos y cuatro jugadas candidatas antes de decidir. Pregúntate cuál es la amenaza del rival, qué piezas están mal colocadas y qué cambio de estructura sería favorable.",
          "El cálculo disciplinado empieza por las jugadas forzadas: jaques, capturas y amenazas inmediatas. Luego pasa a las jugadas posicionales.",
        ],
        bullets: [
          "Revisa jaques, capturas y amenazas antes de evaluar.",
          "Compara tu jugada con la mejor del motor.",
          "Anota el motivo del error, no solo la jugada correcta.",
        ],
      },
      {
        heading: "Métricas con cabeza",
        paragraphs: [
          "La precisión y la pérdida de centipeones son útiles para comparar partidas propias, pero no son una escala universal. Distintas plataformas usan fórmulas y umbrales diferentes.",
          "En FreeChess puedes ajustar los umbrales de clasificación y consultar cómo se calculan las métricas. Úsalas como guía, no como veredicto.",
        ],
      },
    ],
    practiceFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
];

export function findLesson(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}
