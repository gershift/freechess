export interface OpeningLine {
  id: string;
  eco: string;
  name: string;
  variation?: string;
  color: "w" | "b" | "both";
  moves: string[];
  plan: string;
  ideas: string[];
  trap?: string;
}

/**
 * Repertorio semilla curado para FreeChess. No es una base de datos de
 * partidas: no incluye frecuencias ni resultados inventados. Las líneas
 * sirven como punto de partida y el usuario puede ampliarlas.
 */
export const OPENINGS: OpeningLine[] = [
  {
    id: "ruy-lopez",
    eco: "C60",
    name: "Apertura española",
    variation: "Defensa morphy",
    color: "w",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7"],
    plan: "Presionar el centro con c3 y d4, mantener el alfil en la diagonal a4-e8 y buscar la tensión en la columna e.",
    ideas: [
      "El alfil de b5 dificulta el desarrollo del caballo de c6.",
      "O-O permite rearmar la torre en e1 para apoyar e5.",
      "La jugada a6 obliga al alfil a decidir entre retirarse o cambiar.",
    ],
    trap: "Después de ...axb5, el cambio de alfil por caballo puede dejar la casilla d4 débil; valora la estructura antes de capturar.",
  },
  {
    id: "ruy-lopez-closed",
    eco: "C88",
    name: "Apertura española",
    variation: "Variante cerrada",
    color: "w",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
    plan: "Construir el centro con c3 y d4, mantener la tensión y atacar el flanco de rey tras el enroque.",
    ideas: [
      "La estructura de peones blanca es flexible y permite d3 o d4.",
      "El alfil de b3 apunta a e6 y dificulta el enroque negro.",
      "Con ...d6, las negras preparan ...Be6 y ...d5.",
    ],
  },
  {
    id: "italian",
    eco: "C50",
    name: "Apertura italiana",
    variation: "Giuoco Piano",
    color: "w",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
    plan: "Jugar de forma tranquila con d3, O-O y luego Re1 o h3; el centro se refuerza con c3 y d4 en el momento adecuado.",
    ideas: [
      "El alfil de c4 controla la diagonal hacia f7.",
      "c3 prepara d4 sin debilitar el enroque.",
      "El cambio de alfiles en c5 puede dejar la casilla d4 favorable.",
    ],
  },
  {
    id: "two-knights",
    eco: "C55",
    name: "Apertura italiana",
    variation: "Defensa de los dos caballos",
    color: "w",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "d6", "O-O", "Be7", "c3", "O-O"],
    plan: "Mantener la tensión central y evitar el avance prematuro d4; el alfil de c4 presiona f7.",
    ideas: [
      "La jugada ...Nf6 ataca e4 antes de desarrollarse.",
      "d3 protege e4 y permite enrocarse.",
      "El salto ...Ng4 puede ser una idea táctica a vigilar.",
    ],
  },
  {
    id: "scotch",
    eco: "C45",
    name: "Apertura escocesa",
    color: "w",
    moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6", "e5", "Qe7"],
    plan: "Abrir el centro y activar las piezas; tras el cambio en c6, la estructura negra queda con peones doblados.",
    ideas: [
      "El cambio en d4 abre líneas para las blancas.",
      "Tras ...bxc6, el peón de c6 puede ser débil.",
      "e5 gana espacio y expulsa el caballo de f6.",
    ],
  },
  {
    id: "sicilian-najdorf",
    eco: "B90",
    name: "Defensa siciliana",
    variation: "Najdorf",
    color: "b",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
    plan: "Crear tensión asimétrica, controlar d5 y preparar ...e5 o ...b5 según la respuesta blanca.",
    ideas: [
      "La jugada ...a6 evita el salto del caballo a b5 y prepara ...b5.",
      "El peón de d6 sostiene el centro y permite ...e5.",
      "La estructura asimétrica ofrece juego de flanco a las negras.",
    ],
    trap: "Cuidado con los sacrificios en e6 y con la columna abierta c; revisa las amenazas antes de avanzar ...b5.",
  },
  {
    id: "sicilian-dragon",
    eco: "B70",
    name: "Defensa siciliana",
    variation: "Dragón",
    color: "b",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"],
    plan: "Enrocar en el flanco de rey, controlar la diagonal larga con el alfil de g7 y atacar el enroque blanco.",
    ideas: [
      "El alfil de g7 presiona la diagonal h8-a1.",
      "El enroque largo deja el rey lejos del centro.",
      "La estructura de peones puede quedar débil en el flanco de dama.",
    ],
    trap: "El ataque Yugoslavo con Be3, Qd2 y O-O-O es la idea crítica; no descuides la columna c.",
  },
  {
    id: "sicilian-classical",
    eco: "B56",
    name: "Defensa siciliana",
    variation: "Clásica",
    color: "b",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "Nc6"],
    plan: "Desarrollar el caballo a c6 y controlar d4; el alfil de e7 o g7 completa el desarrollo.",
    ideas: [
      "El caballo de c6 ataca el peón de d4.",
      "La estructura permite ...e6 y ...Be7.",
      "La tensión en d4 puede favorscer un cambio central.",
    ],
  },
  {
    id: "french-advance",
    eco: "C02",
    name: "Defensa francesa",
    variation: "Avance",
    color: "b",
    moves: ["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3", "Qb6"],
    plan: "Atacar la base del peón blanco de d4 con ...c5 y ...Qb6; el alfil de c8 tiene una diagonal útil.",
    ideas: [
      "El peón de e5 blanco puede convertirse en un objetivo.",
      "...c5 presiona d4 y abre la columna c.",
      "El alfil de c8 suele desarrollarse por a6 o b7.",
    ],
  },
  {
    id: "french-winawer",
    eco: "C18",
    name: "Defensa francesa",
    variation: "Winawer",
    color: "b",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Bb4"],
    plan: "Fijar el caballo de c3 y debilitar la estructura blanca con ...dxe4 y ...c5.",
    ideas: [
      "El alfil de b4 incomoda al caballo de c3.",
      "El cambio en c3 deja peones doblados a las blancas.",
      "El flanco de dama negro puede quedar con espacio reducido.",
    ],
  },
  {
    id: "caro-kann",
    eco: "B13",
    name: "Defensa Caro-Kann",
    color: "b",
    moves: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nf6", "Nxf6+", "exf6"],
    plan: "Usar la estructura sólida ...c6 y ...d5, cambiar el peón de e4 y completar el desarrollo sin debilidades.",
    ideas: [
      "El peón de c6 evita la jugada ...e5 y sostiene d5.",
      "Tras ...dxe4, el caballo blanco debe recapturar.",
      "La estructura negra es compacta y fácil de jugar.",
    ],
  },
  {
    id: "caro-kann-advance",
    eco: "B12",
    name: "Defensa Caro-Kann",
    variation: "Avance",
    color: "b",
    moves: ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6"],
    plan: "Desarrollar el alfil fuera de la cadena de peones con ...Bf5 y luego ...e6 y ...Nd7.",
    ideas: [
      "El alfil de f5 evita quedar encerrado por ...e6.",
      "El caballo de d7 apoya ...c5.",
      "La estructura es sólida y sin debilidades inmediatas.",
    ],
  },
  {
    id: "pirc",
    eco: "B07",
    name: "Defensa Pirc",
    color: "b",
    moves: ["e4", "d6", "d4", "Nf6", "Nc3", "g6"],
    plan: "Permitir el centro blanco y contraatacarlo con ...e5 o ...c5 tras el fianchetto.",
    ideas: [
      "El alfil de g7 controla el centro a larga distancia.",
      "La jugada ...e5 desafía el centro.",
      "El enroque y la presión central son las ideas principales.",
    ],
  },
  {
    id: "modern",
    eco: "B06",
    name: "Defensa moderna",
    color: "b",
    moves: ["e4", "g6", "d4", "Bg7", "Nc3", "d6", "Be3", "a6"],
    plan: "Construir un fianchetto y dejar que las blancas ocupen el centro para atacarlo después.",
    ideas: [
      "El alfil de g7 es la pieza clave de la estructura.",
      "...d6 prepara ...e5 o ...c5.",
      "La jugada ...a6 evita pinchazos del caballo en b5.",
    ],
  },
  {
    id: "alekhine",
    eco: "B02",
    name: "Defensa Alekhine",
    color: "b",
    moves: ["e4", "Nf6", "e5", "Nd5", "d4", "d6"],
    plan: "Provocar el avance de los peones blancos y luego atacarlos desde atrás.",
    ideas: [
      "El caballo de d5 es difícil de desalojar.",
      "...d6 desafía el peón de e5.",
      "Las blancas obtienen espacio, pero sus peones pueden quedar débiles.",
    ],
  },
  {
    id: "scandinavian",
    eco: "B01",
    name: "Defensa escandinava",
    color: "b",
    moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5"],
    plan: "Recuperar el peón con la dama y desarrollar con ...Nf6, ...Bf5 y ...c6.",
    ideas: [
      "La dama activa puede tener problemas si se desarrolla demasiado pronto.",
      "...Nf6 ataca la dama y desarrolla.",
      "El alfil de c8 suele salir a f5 antes de ...e6.",
    ],
  },
  {
    id: "kings-indian",
    eco: "E60",
    name: "Defensa india de rey",
    color: "b",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O"],
    plan: "Construir un centro sólido y lanzar ...e5 o ...c5; el alfil de g7 presiona la diagonal larga.",
    ideas: [
      "El enroque se completa antes de abrir el centro.",
      "El peón de e4 blanco puede ser atacado con ...e5.",
      "El fianchetto controla casillas negras.",
    ],
  },
  {
    id: "nimzo-indian",
    eco: "E20",
    name: "Defensa nimzoindia",
    color: "b",
    moves: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4"],
    plan: "Fijar el caballo de c3 y disputar el centro con ...d5 o ...c5; el cambio puede debilitar las casillas blancas.",
    ideas: [
      "El alfil de b4 presiona el caballo de c3.",
      "La estructura permite ...d5 y ...c5.",
      "El doblado de peones tras ...Bxc3 puede ser una debilidad duradera.",
    ],
  },
  {
    id: "queens-gambit",
    eco: "D06",
    name: "Gambito de dama",
    color: "w",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5"],
    plan: "Presionar el peón de d5 y desarrollar las piezas rápidamente; el cambio en c4 abre la columna c.",
    ideas: [
      "El alfil de g5 incomoda al caballo de f6.",
      "c4 desafía el centro.",
      "Tras ...dxc4, el alfil puede recuperar el peón.",
    ],
  },
  {
    id: "qgd",
    eco: "D30",
    name: "Gambito de dama declinado",
    color: "w",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O"],
    plan: "Mantener la tensión central, desarrollar con e3 y enrocar; el cambio de alfil en f6 puede dejar la estructura negra rígida.",
    ideas: [
      "El alfil de g5 presiona f6.",
      "e3 abre el alfil de f1.",
      "El enroque completo es prioritario.",
    ],
  },
  {
    id: "slav",
    eco: "D10",
    name: "Defensa eslava",
    color: "b",
    moves: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4"],
    plan: "Proteger el peón de d5 con ...c6 y capturar en c4 para desarrollar el alfil sin quedarse encerrado.",
    ideas: [
      "El peón de c6 evita el cambio en d5.",
      "Tras ...dxc4, el alfil de c8 puede salir a f5 o g4.",
      "La estructura es sólida y flexible.",
    ],
  },
  {
    id: "london",
    eco: "D02",
    name: "Sistema Londres",
    color: "w",
    moves: ["d4", "d5", "Bf4", "Nf6", "e3", "e6", "Nf3", "c5", "c3"],
    plan: "Formar una pirámide sólida con e3, c3 y d4; el alfil de f4 controla la diagonal y facilita el enroque.",
    ideas: [
      "El alfil de f4 sale antes de enrocarse.",
      "La estructura es compacta y difícil de atacar.",
      "El peón de c3 apoya d4 y prepara b3 o e3.",
    ],
  },
  {
    id: "colle",
    eco: "D04",
    name: "Sistema Colle",
    color: "w",
    moves: ["d4", "d5", "Nf3", "Nf6", "e3", "e6", "Bd3", "c5", "b3"],
    plan: "Desarrollar el alfil a d3 y el caballo a f3; el enroque y la presión central son suficientes para el medio juego.",
    ideas: [
      "El alfil de d3 apunta a h7.",
      "e3 permite desarrollar el alfil de f1.",
      "b3 prepara el alfil de b2 y la columna b.",
    ],
  },
  {
    id: "catalan",
    eco: "E00",
    name: "Apertura catalana",
    color: "w",
    moves: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2"],
    plan: "Fianchetar el alfil y presionar la diagonal larga; el centro se apoya con d4 y c4.",
    ideas: [
      "El alfil de g2 controla la diagonal h1-a8.",
      "La estructura permite e4 o Nf3.",
      "El enroque blanco es seguro.",
    ],
  },
  {
    id: "grunfeld",
    eco: "D70",
    name: "Defensa Grünfeld",
    color: "b",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "d5"],
    plan: "Dejar que las blancas formen un centro grande y atacarlo con ...dxc4 o ...e5.",
    ideas: [
      "El centro blanco puede ser móvil pero vulnerable.",
      "El alfil de g7 presiona el centro.",
      "El cambio en c4 abre líneas para las negras.",
    ],
  },
  {
    id: "benoni",
    eco: "A56",
    name: "Defensa Benoni",
    color: "b",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6"],
    plan: "Crear tensión con ...e6 y ...d6; el alfil de g7 y la columna e son las ideas principales.",
    ideas: [
      "El peón de d5 es fuerte pero puede quedar aislado.",
      "...e6 desafía el centro.",
      "El alfil de g7 presiona la diagonal larga.",
    ],
  },
  {
    id: "benko",
    eco: "A57",
    name: "Gambito Benko",
    color: "b",
    moves: ["d4", "Nf6", "c4", "c5", "d5", "b5"],
    plan: "Sacrificar el peón de b5 para abrir la columna a y la diagonal del alfil de g7.",
    ideas: [
      "La columna a ofrece contrajuego.",
      "El alfil de g7 presiona la diagonal larga.",
      "El peón de d5 blanco puede quedar débil.",
    ],
  },
  {
    id: "dutch",
    eco: "A80",
    name: "Defensa holandesa",
    color: "b",
    moves: ["d4", "f5"],
    plan: "Controlar e4 y preparar ...Nf6, ...e6 y ...Be7; el alfil de f8 puede quedar algo pasivo.",
    ideas: [
      "El peón de f5 controla e4.",
      "...e6 abre el alfil de f8.",
      "El enroque puede ser arriesgado si el centro se abre.",
    ],
  },
  {
    id: "english",
    eco: "A20",
    name: "Apertura inglesa",
    color: "w",
    moves: ["c4", "e5", "Nc3", "Nf6", "g3", "d5", "cxd5", "Nxd5", "Bg2"],
    plan: "Controlar el centro desde el flanco, fianchetar el alfil y disputar d5.",
    ideas: [
      "El alfil de g2 controla la diagonal larga.",
      "La estructura permite d4 o e4.",
      "El caballo de c3 y el alfil de g2 presionan d5.",
    ],
  },
  {
    id: "reti",
    eco: "A09",
    name: "Apertura Réti",
    color: "w",
    moves: ["Nf3", "d5", "c4", "e6", "g3", "Nf6", "Bg2", "Be7"],
    plan: "Desarrollar rápidamente y controlar el centro a distancia; c4 presiona d5.",
    ideas: [
      "El fianchetto controla la diagonal h1-a8.",
      "c4 desafía el peón de d5.",
      "La estructura es flexible y permite d4 o e4.",
    ],
  },
  {
    id: "kings-indian-attack",
    eco: "A07",
    name: "Ataque indio de rey",
    color: "w",
    moves: ["Nf3", "d5", "g3", "Nf6", "Bg2", "e6", "O-O", "Be7", "d3"],
    plan: "Construir un centro compacto y atacar el flanco de rey con f4, g4 y h4.",
    ideas: [
      "El fianchetto controla la diagonal larga.",
      "El enroque rápido y la presión central son las ideas clave.",
      "El plan se apoya en c4, Nc3 y d3.",
    ],
  },
  {
    id: "vienna",
    eco: "C25",
    name: "Apertura vienesa",
    color: "w",
    moves: ["e4", "e5", "Nc3", "Nf6", "f4"],
    plan: "Presionar e5 con f4 y desarrollar rápidamente; el gambito vienés es una idea agresiva.",
    ideas: [
      "f4 desafía el centro negro.",
      "El caballo de c3 apoya e4.",
      "El alfil de c4 o d3 completan el desarrollo.",
    ],
  },
  {
    id: "kings-gambit",
    eco: "C30",
    name: "Gambito de rey",
    color: "w",
    moves: ["e4", "e5", "f4"],
    plan: "Sacrificar el peón de f4 para abrir la columna f y el alfil de f1; el desarrollo rápido es esencial.",
    ideas: [
      "El cambio ...exf4 abre la diagonal del alfil de f1.",
      "El centro blanco puede quedar con peones adelantados.",
      "El enroque y la iniciativa compensan el peón.",
    ],
  },
  {
    id: "philidor",
    eco: "C41",
    name: "Defensa Philidor",
    color: "b",
    moves: ["e4", "e5", "Nf3", "d6"],
    plan: "Mantener un centro sólido con ...d6 y desarrollar con ...Nf6 y ...Be7; evita presiones tempranas.",
    ideas: [
      "...d6 protege e5.",
      "El caballo de b8 puede ir a c6 o d7.",
      "La estructura es compacta y sin debilidades.",
    ],
  },
  {
    id: "petroff",
    eco: "C42",
    name: "Defensa Petroff",
    color: "b",
    moves: ["e4", "e5", "Nf3", "Nf6"],
    plan: "Imitar el desarrollo blanco y contraatacar e4; el cambio de damas puede llevar a un final igualado.",
    ideas: [
      "...Nf6 ataca e4.",
      "La simetría puede ser cómoda para las negras.",
      "El enroque y la pérdida de tiempo son ideas clave.",
    ],
  },
];

export const OPENINGS_BY_ECO = OPENINGS.reduce<Record<string, OpeningLine[]>>((acc, line) => {
  acc[line.eco] ??= [];
  acc[line.eco].push(line);
  return acc;
}, {});

export function findOpening(id: string): OpeningLine | undefined {
  return OPENINGS.find((line) => line.id === id);
}
