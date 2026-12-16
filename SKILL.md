---
name: freechess-product-engineering
version: 2.0.0
description: Guía maestra de producto, UX/UI, diseño visual, ajedrez, juego local y contra bots, puzzles, aprendizaje, análisis, arquitectura Next.js, accesibilidad, rendimiento, seguridad y calidad para desarrollar FreeChess como una plataforma de ajedrez web pulida, coherente y fiable.
---

# FreeChess — Skill Maestra de Producto, Diseño y Desarrollo

> **Versión 2.0.0** · Estándar de trabajo para cualquier IA o desarrollador que diseñe, implemente, revise o amplíe FreeChess.
>
> **Objetivo:** construir una plataforma de ajedrez excelente de usar, visualmente cuidada, técnicamente sólida y con identidad propia. No basta con que una pantalla se vea bien en una captura: cada flujo debe funcionar, ser comprensible, adaptarse a distintos dispositivos y mantener la integridad del ajedrez.

---

# PARTE I — IDENTIDAD, ALCANCE Y FORMA DE TRABAJAR

## 1. Misión de FreeChess

FreeChess es una plataforma web de ajedrez cuyo valor está en reunir una experiencia de juego agradable con herramientas útiles para aprender, practicar, analizar y entender las propias partidas. Debe sentirse como un producto terminado, no como un conjunto de demos, paneles inconexos o componentes montados deprisa.

La experiencia debe combinar:

- La claridad y rapidez de una buena interfaz de juego.
- La profundidad de herramientas de aprendizaje y análisis.
- La presentación visual contemporánea de un producto digital premium.
- La filosofía de acceso sencillo: las funciones principales deben ser fáciles de encontrar y no esconderse detrás de pantallas innecesarias.
- Una identidad visual reconocible como **FreeChess**, sin copiar literalmente la marca, los diseños, los textos, los recursos propietarios ni la composición exacta de Chess.com, Chessigma, Lichess u otra plataforma.

### 1.1 Criterio de éxito

Una función se considera bien construida únicamente cuando cumple las cuatro condiciones siguientes:

1. **Funciona:** sus controles y estados hacen lo que prometen.
2. **Se entiende:** una persona puede descubrir cómo usarla sin leer un manual.
3. **Se siente bien:** responde con rapidez, consistencia y feedback apropiado.
4. **Es fiable:** no rompe reglas del ajedrez, datos, navegación, accesibilidad ni otras partes de la aplicación.

Una interfaz bonita con controles falsos no está terminada. Una función técnicamente correcta pero confusa tampoco.

## 2. Cuándo aplicar esta skill

Aplicar estas reglas al trabajar en:

- Dashboard, navegación, menú principal y páginas de producto.
- Tablero, partidas, controles, relojes y modos de juego.
- Partidas contra bots y partidas locales/en persona.
- Puzzles, táctica, ejercicios y lecciones.
- Revisión de partidas, análisis, gráficas y estadísticas.
- Historial, perfil, progreso, preferencias y ajustes.
- Componentes compartidos, sistema visual y estados globales.
- Refactorizaciones que afecten experiencia, estructura o comportamiento.
- Pruebas, corrección de errores y preparación para desplegar.

No limitar esta skill a cambios puramente visuales. El comportamiento de una función forma parte de su diseño.

## 3. Alcance del producto y decisiones de implementación

### 3.1 Alcance funcional de referencia

El núcleo previsto de FreeChess incluye:

- Jugar en el mismo dispositivo/persona a persona cuando el flujo local esté implementado.
- Jugar contra bots, con controles comprensibles de dificultad y color.
- Resolver puzzles y entrenar patrones tácticos.
- Aprender mediante recursos, ejercicios o lecciones disponibles en el proyecto.
- Revisar partidas y comprender errores, aciertos y evolución.
- Consultar estadísticas útiles y progreso personal.
- Utilizar herramientas de ajedrez que aporten valor real.

**No asumir que existe multijugador online en tiempo real.** No construir matchmaking, salas, chat, presencia, sincronización en vivo ni infraestructura competitiva online salvo que el usuario lo solicite expresamente o el repositorio ya contenga una implementación que deba mantenerse. Diseñar componentes de forma que una futura ampliación no obligue a reescribir todo, pero no anticipar complejidad que no forma parte del alcance confirmado.

### 3.2 La realidad del repositorio tiene prioridad

Antes de implementar cualquier cosa:

1. Inspeccionar la estructura real del repositorio.
2. Leer `package.json`, scripts, configuración, rutas y componentes relacionados.
3. Identificar el framework, versión, gestor de paquetes, sistema de estilos, librería de iconos, motor de ajedrez, persistencia y recursos ya disponibles.
4. Revisar el flujo existente antes de reemplazarlo.
5. Detectar convenciones de nombres, patrones de componentes y decisiones arquitectónicas.

No inventar que una librería, endpoint, tabla, asset o variable de entorno existe. No asumir que una tecnología está conectada solo porque aparezca en documentación antigua.

### 3.3 Jerarquía para resolver conflictos

Cuando dos reglas parezcan contradecirse, decidir en este orden:

1. Reglas de legalidad, seguridad y privacidad.
2. Requisitos explícitos más recientes del usuario para la tarea actual.
3. Comportamiento real y restricciones del repositorio.
4. Principios de esta skill.
5. Preferencias estéticas o ejemplos de implementación.

No conservar una decisión antigua por inercia si perjudica la calidad o contradice un requisito nuevo. Explicar de forma breve cualquier cambio que altere una decisión relevante.

## 4. Principios irrenunciables de producto

### 4.1 Claridad antes que decoración

- La función principal de cada pantalla debe reconocerse rápidamente.
- Evitar texto de relleno, párrafos que repitan lo evidente y etiquetas redundantes.
- Preferir títulos cortos, datos bien jerarquizados, iconos reconocibles y acciones visibles.
- No sacrificar comprensión para conseguir una captura más vistosa.

### 4.2 Profundidad sin saturación

FreeChess puede ofrecer métricas y herramientas avanzadas, pero debe presentarlas progresivamente. La vista principal muestra lo que la mayoría necesita; las opciones avanzadas aparecen cuando aportan valor y sin bloquear el flujo.

### 4.3 Una sola verdad para cada estado

El tablero, la notación, el reloj, la evaluación, el historial y los controles deben derivarse de un estado de partida coherente. No mantener copias independientes que puedan contradecirse.

### 4.4 Feedback siempre que importe

Toda acción importante debe responder visualmente: selección, movimiento, guardado, carga, error, éxito, pausa, finalización o cambio de modo. No usar animaciones como sustituto de una respuesta funcional.

### 4.5 Consistencia transversal

Un botón, modal, tooltip, badge, campo, tarjeta o estado equivalente debe comportarse de la misma forma en toda la aplicación, salvo que exista una razón funcional clara para diferenciarlo.

### 4.6 No simular capacidades

Nunca mostrar análisis falso, porcentajes inventados, partidas que no se guardan, controles que no hacen nada, botones deshabilitados sin explicación o resultados que no provienen de datos reales.

---

# PARTE II — EXPERIENCIA Y ARQUITECTURA DE INFORMACIÓN

## 5. Arquitectura de información

La navegación debe ayudar a responder tres preguntas: **¿qué puedo hacer?, ¿dónde estoy?, ¿cómo continúo?**

### 5.1 Áreas principales recomendadas

La organización exacta depende del producto ya construido, pero como mapa mental se recomiendan estas áreas:

- **Inicio:** acceso rápido a jugar, entrenar, aprender y continuar.
- **Jugar:** partida local, contra bot y opciones de configuración.
- **Entrenar:** puzzles, táctica y ejercicios.
- **Aprender:** lecciones, conceptos, aperturas o recursos educativos disponibles.
- **Analizar:** importar/revisar partidas y explorar errores o momentos clave.
- **Progreso:** estadísticas, historial, actividad y evolución.
- **Ajustes:** tablero, piezas, sonido, tema, accesibilidad y preferencias.

No crear una ruta vacía solo para que el menú parezca completo. Una sección debe existir cuando tenga contenido y un flujo definido.

### 5.2 Navegación

- Mantener las funciones principales a un máximo de uno o dos pasos de navegación desde Inicio.
- Usar nombres claros; evitar nombres creativos que oculten el propósito.
- Indicar la sección activa con un estado visual inequívoco.
- En escritorio, una barra lateral puede funcionar bien si deja espacio al contenido.
- En móvil, usar navegación compacta, menú desplegable o barra inferior únicamente si facilita el acceso y no compite con el tablero.
- Mantener visible el contexto en subpáginas: título, acción principal y una forma clara de volver.
- Evitar menús con demasiados niveles y opciones duplicadas.

### 5.3 Dashboard / Inicio

El Inicio debe ser una consola útil, no una página publicitaria.

Prioridad visual recomendada:

1. Acción principal para empezar a jugar.
2. Continuar actividad reciente cuando exista.
3. Acceso directo a puzzles o entrenamiento.
4. Resumen pequeño de progreso, si los datos existen.
5. Accesos secundarios a análisis, aprendizaje o historial.

Reglas:

- No llenar la primera pantalla con diez tarjetas del mismo peso.
- No mostrar estadísticas vacías como `0%` sin explicar que todavía no hay datos.
- No inventar rachas, nivel, rating, ránking ni actividad.
- Usar una acción principal visualmente dominante y acciones secundarias discretas.
- Si la persona es nueva, mostrar una bienvenida breve con un siguiente paso útil.
- Si ya existe actividad, dar prioridad a continuar o revisar algo reciente.

### 5.4 Flujos principales

Diseñar el recorrido completo, no solo la pantalla de entrada.

**Jugar contra un bot:** elegir color → elegir dificultad o nivel → iniciar → jugar → recibir estado final → revisar o iniciar otra partida.

**Partida local:** configurar o iniciar rápidamente → indicar turnos de ambos jugadores → jugar → finalizar → ofrecer revancha o revisión.

**Puzzle:** entrar → entender el objetivo en una frase breve → intentar la solución → recibir feedback → completar, reintentar o pasar al siguiente.

**Revisar una partida:** elegir una partida/importar un archivo válido → validar y cargar → recorrer la partida → consultar momentos críticos → entender el resumen → volver al historial o guardar/exportar cuando esté soportado.

Cada flujo debe definir estados de carga, error, vacío, éxito, cancelación y recuperación.

## 6. Microcopy y lenguaje de interfaz

El tono debe ser directo, respetuoso, claro y ligeramente cercano. FreeChess puede tener personalidad, pero no debe parecer infantil, excesivamente competitivo ni una plantilla corporativa.

### 6.1 Reglas de escritura

- Usar verbos concretos: `Jugar`, `Reintentar`, `Analizar`, `Continuar`, `Guardar`, `Deshacer`.
- Preferir frases cortas a párrafos explicativos.
- Mantener el mismo término para la misma función en toda la app.
- Evitar jerga ajedrecística o técnica cuando no sea necesaria para el público al que se dirige esa pantalla.
- No usar textos de marketing grandilocuentes para describir funciones normales.
- No usar mayúsculas sostenidas en frases largas.
- Los mensajes de error deben indicar qué pasó y cómo recuperarse.

### 6.2 Ejemplos de microcopy

- Bien: `No se pudo cargar la partida. Comprueba el archivo e inténtalo de nuevo.`
- Mal: `¡Ups! Algo salió terriblemente mal en el sistema.`
- Bien: `Todavía no hay partidas guardadas.`
- Mal: `Aquí aparecerán todas tus increíbles aventuras ajedrecísticas.`
- Bien: `Análisis en preparación…`
- Mal: `El motor está calculando 48.392 nodos por segundo…` en una vista para principiantes.

---

# PARTE III — SISTEMA VISUAL Y DIRECCIÓN DE ARTE

## 7. Identidad visual de FreeChess

FreeChess debe tener una personalidad visual propia: moderna, elegante, enfocada, accesible y reconocible. Se puede estudiar la calidad de interacción de otras plataformas, pero no copiar su interfaz pantalla por pantalla.

### 7.1 Dirección visual

- Diseño contemporáneo, limpio y con profundidad controlada.
- Superficies diferenciadas por tono, espacio, borde y elevación sutil.
- Acentos cromáticos usados con intención, no como decoración permanente.
- Tablero y contenido de juego con el protagonismo que necesitan.
- Componentes compactos, pero nunca apretados.
- Evitar gradientes llamativos en cada tarjeta, brillos excesivos, glassmorphism indiscriminado y sombras enormes.

### 7.2 Tema oscuro y claro

Ofrecer un tema oscuro bien diseñado y, cuando sea viable, un tema claro igualmente cuidado. No tratar el tema claro como una versión invertida del oscuro.

Ejemplo de tokens iniciales —no son colores obligatorios si el repositorio ya cuenta con una paleta mejor—:

**Tema oscuro**

- Fondo general: `#0D1117` o equivalente.
- Superficie principal: `#141A23`.
- Superficie elevada: `#1B2430`.
- Superficie secundaria: `#202B38`.
- Borde sutil: `rgba(255,255,255,0.08)`.
- Texto principal: `#F3F6FA`.
- Texto secundario: `#A7B2C2`.
- Texto tenue: `#7E8A9B`.
- Acento principal: verde equilibrado, por ejemplo `#22C55E`.
- Acento alternativo: azul, por ejemplo `#3B82F6`.

**Tema claro**

- Fondo general: `#F4F6F8`.
- Superficie principal: `#FFFFFF`.
- Superficie secundaria: `#F8FAFC`.
- Borde: `#E2E8F0`.
- Texto principal: `#17202B`.
- Texto secundario: `#526071`.
- Acento principal: verde con contraste suficiente sobre blanco.

Los colores son punto de partida. Validar contraste real y consistencia antes de fijarlos.

### 7.3 Tokens de diseño

Centralizar los valores visuales en variables/tokens reutilizables:

- Colores semánticos: background, surface, elevated, border, text, muted, primary, success, warning, danger, info.
- Espaciado: una escala consistente, por ejemplo múltiplos de 4 px.
- Radios: pequeño, medio, grande y redondo/pill.
- Sombras: baja, media y overlay.
- Tipografía: familias, tamaños, pesos y alturas de línea.
- Z-index: dropdown, sticky, overlay, modal, toast y tooltip.
- Motion: duraciones y curvas comunes.

No repetir valores arbitrarios por toda la aplicación. Los tokens facilitan que toda la plataforma evolucione sin perder consistencia.

### 7.4 Espaciado y composición

- Usar una escala consistente; no elegir márgenes al azar en cada componente.
- Mantener separación suficiente entre grupos que representan acciones distintas.
- Evitar tarjetas dentro de tarjetas dentro de tarjetas.
- Agrupar elementos por relación semántica, no solo para llenar espacio.
- La alineación de títulos, valores, iconos y controles debe ser deliberada.
- Evitar que cada bloque tenga un borde visible. El espacio también separa.

### 7.5 Bordes, radios y sombras

- Usar radios coherentes entre componentes del mismo nivel.
- Reservar los radios grandes para paneles, diálogos y contenedores principales.
- Los controles pequeños no necesitan parecer cápsulas gigantes.
- Usar sombras discretas para indicar elevación, no para decorar cada elemento.
- En tema claro, no depender solo de sombras para separar superficies; usar contraste de fondo y bordes suaves.

### 7.6 Tipografía

- Elegir una familia sans-serif legible y mantenerla en toda la UI.
- No mezclar muchas familias ni pesos sin motivo.
- Mantener jerarquías claras entre título de página, título de panel, etiqueta y dato.
- Para relojes, puntuaciones, porcentajes y datos que cambian, usar números tabulares (`font-variant-numeric: tabular-nums`).
- Evitar tamaños diminutos para metadatos importantes.
- No usar texto gris de bajo contraste sobre fondos oscuros.

### 7.7 Iconografía

- Usar un único lenguaje de iconos vectoriales, preferiblemente la librería ya instalada.
- Mantener tamaños, grosor de trazo y alineación coherentes.
- No combinar emojis, iconos de distintas familias y SVG improvisados en una misma barra de acciones.
- Un icono sin etiqueta debe ser universalmente reconocible o disponer de tooltip y nombre accesible.
- No usar iconos como sustituto de una etiqueta cuando la acción pueda resultar ambigua.

### 7.8 Elementos de interfaz

**Botones**

- Definir variantes: primario, secundario, sutil/ghost, peligro y enlace.
- Cada botón debe tener estados hover, active, focus-visible, disabled y loading cuando corresponda.
- Una pantalla no debe tener varios botones primarios compitiendo por la misma acción.
- No usar botones para elementos que sean únicamente navegación si un enlace semántico es lo apropiado.

**Campos**

- Etiqueta visible o nombre accesible persistente.
- Error junto al campo y asociado programáticamente.
- Placeholder como ejemplo, nunca como única etiqueta.
- Estados de foco, deshabilitado y lectura claramente diferenciados.

**Tarjetas**

- Usarlas para agrupar contenido relacionado.
- Evitar que todas las tarjetas tengan el mismo tamaño y el mismo peso visual.
- No hacer clicable toda una tarjeta si dentro contiene botones independientes sin resolver correctamente los eventos.

**Badges**

- Reservarlos para estados o clasificaciones reales.
- No convertir cada texto en una etiqueta de color.
- No comunicar estados solo mediante color.

**Modales y diálogos**

- Usarlos para decisiones puntuales o tareas enfocadas, no para navegar por toda la app.
- Permitir cerrar con Escape cuando sea apropiado.
- Gestionar foco, fondo modal, scroll y retorno del foco.
- En móvil, comprobar altura, teclado virtual y controles inferiores.

**Tooltips**

- Complementan controles icon-only o conceptos secundarios.
- No esconder información imprescindible solo en hover.
- Deben poder activarse con teclado y ser utilizables en pantallas táctiles.

---

# PARTE IV — DISEÑO RESPONSIVE Y ERGONOMÍA

## 8. Responsive de verdad

No basta con que el contenido se reduzca. Cada breakpoint debe conservar jerarquía, contexto y facilidad de interacción.

### 8.1 Estrategia

- Diseñar mobile-first cuando simplifique la estructura; adaptar después a escritorio.
- Usar contenedores fluidos y límites de ancho razonables.
- Evitar anchos fijos que provoquen desbordamiento.
- Preferir Grid y Flexbox para composición; evitar posicionamientos absolutos para organizar todo el layout.
- Usar `min-width: 0` en elementos flex/grid que puedan desbordarse por contenido largo.
- Considerar `100dvh` y `100svh` para interfaces de pantalla completa, pero incluir fallback y evitar que el teclado móvil rompa el layout.
- Respetar safe areas en dispositivos con notch cuando existan controles pegados a bordes.

### 8.2 Escritorio

- Aprovechar el espacio horizontal sin estirar texto o paneles innecesariamente.
- En partida, disponer tablero y panel de control de forma equilibrada.
- Mantener el tablero suficientemente grande para jugar con precisión.
- Evitar scroll de toda la página cuando una vista de juego puede usar su propio panel desplazable.
- No forzar `100dvh` si provoca recortes en pantallas pequeñas o con zoom.

### 8.3 Tablet

- Recalcular la disposición: no asumir que es un escritorio pequeño.
- Reducir columnas secundarias antes de reducir el tablero hasta hacerlo incómodo.
- Usar pestañas o paneles plegables si hay demasiada información.

### 8.4 Móvil

- El tablero debe ser cuadrado (`aspect-ratio: 1`) y dimensionarse según el ancho disponible, sin salirse del viewport.
- Evitar controles pequeños o demasiado próximos.
- Paneles de movimientos, métricas y controles pueden apilarse o convertirse en pestañas.
- Mantener acciones críticas accesibles con el pulgar.
- No poner overlays que tapen casillas importantes durante la partida.
- El contenido secundario debe desplazarse sin desplazar accidentalmente el tablero.
- Comprobar móvil vertical y horizontal.

### 8.5 El tablero no tiene un porcentaje universal

El tablero es la pieza central durante una partida, un puzzle o una revisión. Sin embargo, no imponer un porcentaje fijo de atención en todos los tamaños, orientaciones o tareas. El criterio real es:

- El tablero debe ser el elemento interactivo principal.
- Debe ser suficientemente grande para distinguir piezas y tocar casillas.
- Paneles auxiliares no deben competir con él.
- En móviles estrechos, es preferible un tablero legible y paneles secundarios plegables.
- En análisis, el espacio de la gráfica y la lista de jugadas puede aumentar si el flujo lo necesita.

### 8.6 Validación responsive

Probar como mínimo:

- Móvil estrecho de aproximadamente 320–360 px.
- Móvil común de 375–430 px.
- Tablet vertical y horizontal.
- Portátil de 1280 px de ancho.
- Escritorio amplio.
- Zoom del navegador al 200% para detectar pérdida de contenido.

No confiar únicamente en el modo responsive del navegador: probar interacciones táctiles reales o emuladas.

---

# PARTE V — TABLERO Y REGLAS DEL AJEDREZ

## 9. El tablero: centro de la experiencia

El tablero debe ser visualmente atractivo, reconocible y extremadamente fiable. El aspecto visual no puede poner en riesgo la precisión del movimiento.

### 9.1 Renderizado de piezas

- Inspeccionar primero qué set de piezas y renderer están integrados.
- Reutilizar assets existentes cuando su licencia y procedencia lo permitan.
- No duplicar sistemas de renderizado sin una razón clara.
- Permitir cambiar el tema de piezas únicamente si hay varios sets válidos disponibles o si se implementa una solución completa y consistente.
- Las piezas deben conservar proporciones, nitidez y contraste en todas las densidades de pantalla.
- No sustituir piezas por emojis del sistema.
- Evitar que un SVG o imagen se vea borroso al escalar.

### 9.2 Casillas y colores

- Elegir dos tonos que permitan distinguir casillas sin fatigar la vista.
- Mantener contraste suficiente entre piezas y casillas.
- No usar colores saturados como fondo permanente de todo el tablero.
- Los overlays deben ser translúcidos y preservar la lectura de la pieza.
- El tema de tablero debe mantenerse consistente al girar.

### 9.3 Coordenadas y orientación

- Mostrar coordenadas de filas y columnas de forma discreta, pero legible.
- Al girar el tablero, rotar coordenadas y perspectiva correctamente.
- La orientación nunca debe alterar el estado real del juego.
- El color que mueve y la orientación visual son conceptos separados.
- En posiciones personalizadas, no asumir que las blancas siempre están abajo si el usuario eligió otra orientación.

### 9.4 Indicadores visuales

El tablero puede mostrar, según el contexto:

- Último movimiento: origen y destino destacados.
- Selección actual: casilla seleccionada con estado claramente visible.
- Movimientos legales: indicadores discretos en destinos vacíos y capturas.
- Jaque: indicador visible sobre el rey amenazado, sin ocultar la pieza.
- Flechas: planes, mejor jugada o sugerencias, con colores coherentes.
- Casillas comentadas: anotaciones visuales cuando el modo de análisis lo requiera.
- Movimiento de puzzle: feedback de acierto o error.

No mostrar todos los indicadores a la vez si dificultan la lectura. Cada overlay debe tener prioridad visual y reglas claras de superposición.

### 9.5 Interacción por clic y arrastre

Ofrecer ambas opciones siempre que el renderer lo permita:

1. Clic en una pieza propia para seleccionarla.
2. Clic en una casilla legal para mover.
3. Arrastrar y soltar una pieza.
4. Tocar origen y destino en dispositivos táctiles.

Reglas:

- El arrastre debe conservar la relación entre cursor y pieza.
- No aceptar movimientos ilegales.
- No permitir que un doble evento de pointer/touch ejecute dos movimientos.
- Cancelar correctamente el arrastre si el usuario sale del tablero, pierde foco o cancela la interacción.
- Al elegir una pieza y tocar otra pieza propia, cambiar la selección de forma predecible.
- Al tocar un destino no válido, limpiar o conservar la selección según un comportamiento consistente y visible.
- No hacer que el movimiento dependa únicamente de hover.

### 9.6 Animaciones de movimiento

- La animación debe ayudar a seguir el movimiento, no ocultar el estado final.
- Usar duraciones breves y una curva natural; como referencia, 140–220 ms para movimientos normales.
- Ajustar la duración según distancia solo si el resultado sigue siendo predecible.
- Evitar saltos de layout, piezas duplicadas o piezas que desaparecen al terminar la transición.
- Las acciones rápidas y los controles de revisión deben seguir funcionando durante una transición o bloquearse de manera explícita.
- Desactivar o simplificar animaciones bajo `prefers-reduced-motion`.

### 9.7 Promoción

- Al promocionar un peón, ofrecer una selección clara entre dama, torre, alfil y caballo.
- La promoción debe funcionar tanto con clic como con arrastre/touch.
- No asumir automáticamente dama sin una regla configurable o una decisión de UX deliberada.
- Mostrar la selección cerca del tablero sin salir del viewport.
- Gestionar cancelación y foco del selector.

### 9.8 Enroque, captura al paso y estados especiales

- Enroque corto y largo deben actualizar rey, torre, derechos de enroque y notación correctamente.
- Captura al paso debe eliminar el peón correcto y actualizar el estado.
- Promoción debe registrar la pieza elegida.
- El sistema debe impedir mover al rey a jaque y cualquier otra jugada ilegal.
- El renderer no decide la legalidad; la determina la lógica de ajedrez.

## 10. Integridad de las reglas de ajedrez

**No implementar un motor de reglas incompleto a mano.** Inspeccionar si el repositorio ya incluye una librería o módulo de ajedrez fiable. Mantenerlo si cubre las necesidades. Si hace falta una dependencia, elegir una mantenida y apropiada, justificando su incorporación y evitando duplicar motores.

### 10.1 Requisitos mínimos de legalidad

- Movimiento legal por tipo de pieza.
- Bloqueo de piezas en trayectorias cuando corresponda.
- Capturas correctas.
- Turnos alternos.
- Jaque y jaque mate.
- Ahogado.
- Enroque y derechos asociados.
- Captura al paso.
- Coronación.
- Reglas de tablas aplicables.
- Historial completo y posibilidad de deshacer/recorrer jugadas sin perder estado.

### 10.2 Estados de partida

Distinguir con claridad:

- En curso.
- En jaque.
- Jaque mate.
- Ahogado.
- Tablas por material insuficiente.
- Tablas por repetición o regla de movimientos, si el motor lo soporta.
- Abandono o finalización manual, si existe en el modo de juego.
- Partida pausada, cuando el modo permita pausarla.
- Estado inválido o posición no válida al importar.

No declarar finalizada una partida por una condición visual que no corresponda a las reglas.

### 10.3 Representación de movimientos

Mantener separadas las representaciones que cumplen propósitos distintos:

- Estado estructurado del tablero.
- Coordenadas internas del movimiento, si las usa el motor.
- Notación algebraica SAN para lectura humana.
- UCI u otra representación de movimiento para comunicación interna, si aplica.
- FEN para guardar o transportar una posición.
- PGN para exportar/importar partidas completas.

No mostrar representaciones internas en la vista principal sin que el usuario las solicite.

### 10.4 Historial y deshacer

- Cada movimiento debe generar un estado o registro recuperable.
- Deshacer debe restaurar exactamente la posición y los derechos especiales.
- En partida contra bot, definir explícitamente si deshacer revierte una o dos medias jugadas.
- En modo local, deshacer debe tener comportamiento coherente con el formato de partida.
- Al saltar a una jugada anterior, no borrar la partida futura accidentalmente.
- Diferenciar navegar por el historial de modificar la línea principal.

### 10.5 FEN y PGN

- Validar FEN antes de aceptar una posición.
- Validar PGN y mostrar errores de importación comprensibles.
- Conservar etiquetas y resultado cuando sea posible.
- No confiar en datos importados sin validarlos.
- Proporcionar errores accionables, por ejemplo: `El archivo contiene una jugada que no es válida en esta posición.`
- No inventar nombres, fechas, rating ni resultado si no vienen en el archivo.

### 10.6 Pruebas de reglas

Crear pruebas para posiciones y secuencias especiales: enroque, captura al paso, coronación, jaque descubierto, clavadas, mate, ahogado, repetición y deshacer. Incluir al menos una prueba que recorra una partida completa y compruebe que la lista de jugadas coincide con las posiciones resultantes.

## 11. Controles y contexto de partida

### 11.1 Panel de jugadores

- Mostrar nombre o etiqueta de jugador, color y estado de turno.
- Si hay avatar, no hacerlo obligatorio para iniciar una partida local.
- El reloj debe ser legible, usar números tabulares y destacar al jugador activo.
- En bots, distinguir visualmente que el rival es controlado por la aplicación.
- No mostrar rating ficticio ni un nivel de fuerza sin correspondencia real con la configuración.

### 11.2 Relojes

Si hay partidas con tiempo:

- Definir controles para ritmo e incremento.
- Empezar el reloj únicamente cuando corresponda según el modo.
- Pausar o terminar al recibir el estado final correcto.
- Evitar que una re-renderización reinicie el reloj.
- Medir con referencias temporales robustas y reconciliar la interfaz con el estado real.
- Gestionar pestañas inactivas y cambios de foco sin regalar ni quitar tiempo de forma accidental.
- En modo local, permitir pausar cuando las reglas del producto lo definan.
- En modo bot, no dejar que el bot actúe después de terminarse el tiempo.
- No simular incrementos si no están configurados.

### 11.3 Acciones de partida

Las acciones pueden incluir nueva partida, reiniciar, deshacer, girar tablero, silenciar, abandonar o revisar. Mostrar solo las acciones válidas para el modo y estado actuales.

Las acciones destructivas o que pierdan progreso requieren confirmación cuando el impacto no sea obvio. No pedir confirmación para cada movimiento normal.

---

# PARTE VI — BOTS, ENTRENAMIENTO Y APRENDIZAJE

## 12. Partidas contra bots

El flujo contra bots debe sentirse justo, comprensible y ágil.

### 12.1 Configuración

Permitir configurar lo necesario sin convertir el inicio de partida en un formulario enorme:

- Color del jugador, cuando proceda.
- Nivel/dificultad, si existen niveles reales.
- Control de tiempo, si está implementado.
- Variante, solo si el motor y la interfaz la soportan realmente.

Ofrecer una opción rápida para iniciar sin tener que ajustar muchos controles.

### 12.2 Dificultad honesta

- No llamar `principiante`, `intermedio` o `experto` a perfiles que no se distinguen de forma medible.
- Si la fuerza del bot se controla con un motor, documentar cómo se mapea la opción de UI a esa configuración.
- No atribuir al bot una personalidad, rating o estilo que no tenga una implementación real.
- Evitar movimientos ilegales, repetidos por bug o claramente fuera de turno.
- No permitir que el bot juegue en una partida ya terminada.

### 12.3 Flujo y feedback

- Mostrar `Pensando…` o un indicador discreto mientras calcula.
- Mantener el tablero bloqueado solo durante el turno rival, no durante tareas ajenas al movimiento.
- Recuperarse de errores de inicialización o timeout del bot con un mensaje útil.
- Permitir configurar una nueva partida sin recargar toda la aplicación si la arquitectura lo permite.
- Al acabar, mostrar resultado, motivo y siguiente acción clara.

## 13. Puzzles y táctica

Los puzzles deben priorizar el aprendizaje y la comprensión, no castigar al usuario con feedback confuso.

### 13.1 Antes de empezar

- Mostrar el tablero y el turno correcto.
- Dar una consigna breve: `Encuentra la mejor continuación.` o la instrucción específica del ejercicio.
- No revelar la solución antes del intento salvo que el usuario pida una pista o solución.
- Mostrar dificultad o tema solo si el dato existe.

### 13.2 Lógica del puzzle

- Definir la posición inicial, el bando que resuelve y la secuencia de solución.
- Validar todos los movimientos de la línea con el motor de ajedrez.
- Distinguir entre movimiento correcto, alternativa aceptable y movimiento incorrecto, si los datos disponibles permiten esa distinción.
- Responder de forma coherente a movimientos intermedios del rival.
- No considerar resuelto un puzzle por alcanzar una posición parecida si la solución exige una secuencia concreta.
- No forzar movimientos ilegales para completar una línea.

### 13.3 Feedback de acierto

- Resaltar suavemente la casilla o la jugada correcta.
- Usar un estado positivo claro y no invasivo.
- Mostrar una explicación breve cuando aporte aprendizaje.
- Ofrecer `Siguiente puzzle` o `Ver solución` según el estado.
- No usar partículas pesadas que afecten el rendimiento o distraigan.

### 13.4 Feedback de error

- Comunicar el error sin ridiculizar al usuario.
- Resaltar brevemente el movimiento incorrecto y permitir recuperarse.
- Si el modo es de reintento, restaurar el tablero a la posición anterior de forma fiable.
- Si se muestra la solución, usar flecha, movimiento o explicación con jerarquía visual clara.
- No mantener destellos rojos permanentes.
- Respetar `prefers-reduced-motion`; una sacudida fuerte no debe ser obligatoria.

### 13.5 Pistas

- La primera pista debe orientar la idea, no revelar toda la jugada.
- Las pistas posteriores pueden revelar progresivamente la pieza, casilla o secuencia.
- Indicar si una pista afecta puntuación o progreso solo si esa regla existe y está implementada.
- No penalizar ocultamente al usuario.

### 13.6 Progreso

- Guardar progreso solo cuando exista persistencia real.
- Diferenciar puzzles intentados, resueltos y abandonados.
- No confundir una racha de aciertos con una estadística general.
- Ofrecer repetición de ejercicios fallados si existe historial.

## 14. Aprendizaje y lecciones

Si FreeChess incluye lecciones, aperturas, conceptos o cursos:

- Dividir el contenido en unidades breves con un objetivo claro.
- Introducir una idea por pantalla o paso.
- Alternar explicación corta, tablero interactivo y práctica.
- Evitar grandes bloques de teoría antes de permitir experimentar.
- Mostrar variaciones de una línea sin perder la posición principal.
- Permitir volver a pasos previos.
- Usar ejemplos legales y validados.
- Diferenciar hechos, recomendaciones prácticas y simplificaciones didácticas.
- No presentar una regla estratégica como ley universal.
- Guardar avance de forma transparente si hay cuenta o persistencia.

### 14.1 Explicaciones de jugadas

Una buena explicación responde a una pregunta concreta: ¿qué amenaza?, ¿qué defiende?, ¿qué cambia?, ¿qué plan habilita? Evitar frases vacías como `Es una buena jugada porque mejora la posición` sin explicar cómo.

### 14.2 Accesibilidad educativa

- No depender solo de colores para enseñar una amenaza.
- Acompañar flechas y resaltados con texto breve cuando sea necesario.
- Usar notación compatible con el idioma de la interfaz o explicar la notación elegida.
- Permitir controles por teclado cuando sea posible.

---

# PARTE VII — REVISIÓN, ANÁLISIS Y ESTADÍSTICAS

## 15. Revisión de partidas: objetivo y estructura

La revisión debe ayudar a comprender una partida, no convertirse en una tabla de números. El usuario debe poder reproducirla, saltar a momentos relevantes, identificar errores y entender alternativas.

### 15.1 Layout de escritorio

Una composición habitual:

- Tablero como elemento central.
- Barra de evaluación junto al tablero, si existe evaluación fiable.
- Panel de jugadas sincronizado.
- Gráfica de evolución de ventaja.
- Resumen y métricas en una zona secundaria.

La disposición debe adaptarse al contenido real; no llenar cada espacio con tarjetas por obligación.

### 15.2 Layout móvil

- Mantener tablero y navegación de jugadas accesibles.
- Convertir estadísticas y detalles en secciones plegables o pestañas.
- Evitar mostrar simultáneamente tablero, gráfica, métricas y lista de jugadas a un tamaño ilegible.
- Mantener el movimiento anterior/siguiente cerca del tablero.

### 15.3 Navegación de jugadas

Incluir controles para inicio, anterior, reproducir/pausar, siguiente y final cuando la revisión lo necesite.

- La jugada seleccionada debe verse claramente.
- Seleccionar una jugada en el historial actualiza el tablero y las métricas relacionadas.
- Al reproducir, mantener la lista desplazada de forma razonable sin secuestrar el scroll.
- El teclado puede usar flechas izquierda/derecha cuando la vista esté activa.
- No interceptar flechas si el foco está dentro de un input, textarea, selector u otro control que las necesite.
- `Home` y `End` pueden saltar al inicio/final si no interfieren con controles accesibles.
- El usuario debe poder pausar una reproducción en cualquier momento.

### 15.4 Gráfica de evaluación

- Usar una curva simple, legible y con eje centrado cuando corresponda.
- Indicar qué lado tiene ventaja sin depender solo de color.
- Hover muestra información resumida; clic selecciona la jugada.
- El estado seleccionado debe coincidir con el tablero y la lista.
- En pantallas táctiles, el punto debe poder seleccionarse sin exigir hover.
- No convertir valores de motor en una precisión visual exagerada.
- Si no hay evaluación completa, mostrar un estado vacío o parcial honesto.

### 15.5 Barra de evaluación

- Solo mostrarla si hay datos reales de evaluación.
- Mantener coherencia de orientación al girar el tablero.
- Animar el cambio suavemente, sin hacer que la lectura tarde en actualizarse.
- Mostrar mate y ventaja de una forma comprensible.
- Evitar escalas que exageren diferencias pequeñas.

## 16. Evaluación y clasificación de jugadas

### 16.1 Regla principal: no inventar análisis

La IA frontend no debe inferir una etiqueta de jugada solo por mirar el movimiento, ni inventar evaluaciones, precisión o calidad. La clasificación debe venir de un motor, un servicio de análisis o una lógica de clasificación documentada y probada.

Si el repositorio todavía no tiene motor de análisis, construir primero la experiencia de navegación y dejar un estado honesto como `Análisis no disponible`, en vez de mostrar un resumen ficticio.

### 16.2 Categorías de presentación

Se pueden utilizar estas etiquetas, siempre que la lógica real pueda respaldarlas:

- **Brillante:** recurso excepcional, normalmente con dificultad táctica o impacto sobresaliente.
- **Genial:** jugada muy fuerte y poco evidente.
- **Mejor:** mejor movimiento encontrado por el análisis.
- **Excelente:** muy buena jugada, cercana a la mejor.
- **Bien:** jugada razonable que conserva la situación sin pérdida importante.
- **Libro:** movimiento reconocido como teoría de apertura por una fuente fiable.
- **Imprecisión:** pérdida pequeña o concesión limitada, si se decide incluir esta categoría.
- **Error:** pérdida significativa de calidad.
- **Error grave:** pérdida grande, recurso táctico fallado o ventaja decisiva entregada.
- **Engañosa:** usar solo si hay una definición concreta de jugada práctica/complicada; no confundir automáticamente con una jugada mala.
- **Omisión:** reservar para una oportunidad clara que se dejó pasar, cuando el análisis pueda demostrarla.

No es obligatorio mostrar todas las categorías en todas las partidas. El catálogo debe reflejar el motor y el criterio de producto, no forzar una cuota de etiquetas.

### 16.3 Color semántico de referencia

- Brillante: cian/turquesa.
- Genial: azul.
- Mejor: verde esmeralda.
- Excelente: verde medio.
- Bien: verde suave.
- Libro: ámbar.
- Imprecisión: amarillo/ámbar claro.
- Error: naranja.
- Error grave: rojo.
- Engañosa: violeta, solo si se mantiene como categoría diferenciada.

Validar contraste en tema oscuro y claro. Acompañar siempre el color con nombre, icono o texto; nunca comunicar únicamente mediante el color.

### 16.4 Precisión

- Mostrar porcentaje solo si existe una metodología real y consistente.
- Documentar qué significa el porcentaje y cómo se calcula.
- No prometer que representa literalmente el nivel de juego.
- No comparar porcentajes calculados por métodos distintos.
- No usar decimales innecesarios que sugieran exactitud falsa.
- Si no hay datos suficientes, mostrar `—` o `Aún no disponible`.

### 16.5 Fases de la partida

Las fases pueden agruparse como apertura, medio juego y final, pero sus límites deben derivarse de una regla explícita o del análisis. No clasificar por un número fijo de jugadas sin considerar la posición. Mostrar métricas por fase únicamente cuando haya datos válidos.

### 16.6 Lista de movimientos

- Mostrar notación SAN de manera legible.
- Alinear números de jugada y blancas/negras.
- Identificar la pieza con un icono o glifo discreto si realmente mejora el escaneo.
- Usar el símbolo de pieza correcto; no imponer un caballo alado u otro estilo específico.
- La calificación de una jugada puede mostrarse como etiqueta pequeña encima o al lado, pero sin saturar cada fila.
- Resaltar la jugada activa y mantener el scroll sincronizado sin movimientos bruscos.
- Incluir comentarios cuando existan y sean relevantes.

## 17. Resumen de análisis

El resumen debe priorizar hallazgos accionables:

- Resultado de la partida.
- Momentos decisivos.
- Mejores oportunidades aprovechadas.
- Errores o imprecisiones relevantes.
- Una recomendación concreta de práctica, si se puede justificar.

No llenar el resumen con diez métricas sin interpretación. Una o dos observaciones útiles valen más que una tabla enorme.

## 18. Estadísticas y progreso

### 18.1 Métricas posibles

Solo incluir cuando existan datos suficientes:

- Partidas jugadas y resultados.
- Distribución de victorias, tablas y derrotas.
- Evolución temporal.
- Actividad de entrenamiento.
- Puzzles intentados y resueltos.
- Rendimiento por modalidad o control de tiempo.
- Distribución de errores por tipo.
- Actividad reciente.

### 18.2 Reglas de visualización

- Cada métrica debe tener contexto: periodo, muestra o filtro.
- Mostrar cantidad de partidas junto al porcentaje cuando ayude a interpretarlo.
- Evitar gráficas 3D y visualizaciones decorativas sin propósito.
- Usar formatos y unidades consistentes.
- Incluir tooltip o leyenda si la lectura no es evidente.
- Proporcionar un estado vacío útil para usuarios nuevos.
- No comparar al usuario con otros si el producto no tiene una base fiable y un consentimiento apropiado.

### 18.3 Integridad de estadísticas

- Definir de dónde viene cada dato.
- Evitar contar dos veces la misma partida.
- No incluir partidas incompletas como terminadas sin una regla definida.
- Distinguir datos locales de datos sincronizados.
- Gestionar borrado y corrección de partidas sin dejar estadísticas desactualizadas.

---

# PARTE VIII — AUDIO, ANIMACIÓN Y FEEDBACK

## 19. Sistema de audio

El sonido debe mejorar la percepción del juego sin resultar molesto.

### 19.1 Reglas

- Inspeccionar y reutilizar primero los sonidos disponibles en el repositorio.
- Verificar procedencia y licencia de cualquier recurso nuevo.
- No asumir que un archivo existe por tener un nombre esperado; inspeccionar la ruta real.
- Mantener volumen razonable y permitir silenciar.
- Recordar la preferencia si el producto tiene persistencia y el usuario lo acepta.
- No reproducir sonidos inesperados en la primera carga de la página.
- Respetar las restricciones de autoplay de los navegadores.
- Evitar superposición excesiva de sonidos cuando varios eventos ocurren casi a la vez.

### 19.2 Eventos de audio posibles

- Movimiento.
- Captura.
- Jaque.
- Enroque.
- Coronación.
- Error o acierto en puzzle.
- Fin de partida.
- Acción de interfaz, solo si aporta valor.

No todos los eventos necesitan sonido. El usuario debe poder desactivar efectos sin perder información esencial.

## 20. Motion design

### 20.1 Principios

- Cada animación debe comunicar causa, cambio o jerarquía.
- Las transiciones comunes deben sentirse consistentes.
- No animar grandes áreas sin necesidad.
- Evitar animaciones infinitas en elementos no informativos.
- No retrasar acciones para completar una transición decorativa.
- Preferir `transform` y `opacity` cuando sea posible para mantener fluidez.

### 20.2 Duraciones orientativas

- Microfeedback: 100–160 ms.
- Hover/pressed: 100–180 ms.
- Panel o menú: 160–240 ms.
- Movimiento de pieza: 140–220 ms según distancia y renderer.
- Transiciones de navegación: breves y no bloqueantes.

Estos valores son referencias, no mandatos rígidos. La prueba en dispositivos reales tiene prioridad.

### 20.3 Reducir movimiento

Respetar `prefers-reduced-motion`:

- Eliminar o simplificar sacudidas, partículas y desplazamientos largos.
- Mantener feedback mediante contraste, texto e iconos.
- No depender de animación para señalar un error o éxito.

### 20.4 Feedback de acciones

- Loading: indicador contextual y texto si la espera puede generar duda.
- Success: confirmación breve que no tape el contenido.
- Error: mensaje visible, específico y recuperable.
- Disabled: estilo claro y explicación si el motivo no es obvio.
- Selected: estado persistente mientras la selección siga vigente.

---

# PARTE IX — ACCESIBILIDAD E INCLUSIÓN

## 21. Accesibilidad como requisito de calidad

No tratar la accesibilidad como una mejora opcional de última hora.

### 21.1 Teclado

- Toda acción importante debe poder alcanzarse con teclado siempre que su naturaleza lo permita.
- El orden de tabulación debe seguir el orden visual y lógico.
- El foco debe ser visible y no quedar oculto bajo barras sticky o modales.
- Escape debe cerrar overlays cuando sea apropiado.
- No atrapar el teclado en un diálogo sin permitir salir de él.

### 21.2 Semántica y lectores de pantalla

- Usar elementos HTML semánticos.
- Los botones deben ser botones, los enlaces deben ser enlaces y los campos deben tener etiquetas.
- Iconos decorativos deben ocultarse a lectores de pantalla.
- Controles icon-only necesitan nombre accesible.
- Estados dinámicos importantes pueden anunciarse mediante regiones live sin provocar anuncios excesivos.
- No usar `div` clickable como sustituto de un botón accesible.

### 21.3 Contraste y color

- Mantener contraste suficiente en texto, controles, focus y estados.
- No depender solo de verde/rojo para acierto/error o ventaja/desventaja.
- Probar con simulación de daltonismo cuando se usen varios colores de estado.
- No usar texto pequeño de bajo contraste para datos funcionales.

### 21.4 Tablero accesible

El tablero es visual por naturaleza, pero se debe facilitar su uso alternativo:

- Proporcionar instrucciones y controles de teclado cuando sea viable.
- Dar nombres accesibles a casillas/piezas o una representación textual equivalente.
- Comunicar movimientos y estados importantes en un área accesible.
- Evitar que lector de pantalla anuncie las 64 casillas de forma caótica en cada actualización.
- Ofrecer una lista de movimientos alternativa y navegable.

### 21.5 Tamaños táctiles

- Diseñar controles con áreas cómodas para dedo.
- Separar acciones destructivas de acciones frecuentes.
- No colocar controles críticos en bordes difíciles de alcanzar.
- Probar con una mano en móvil cuando sea razonable.

---

# PARTE X — ARQUITECTURA Y CALIDAD DEL CÓDIGO

## 22. Arquitectura frontend

La arquitectura concreta debe respetar el repositorio actual. Si el proyecto usa Next.js, seguir sus convenciones vigentes y separar con claridad servidor y cliente.

### 22.1 Responsabilidades

Separar, como mínimo conceptual:

- Presentación visual.
- Estado e interacción de la interfaz.
- Lógica de ajedrez.
- Reglas de modo de juego.
- Comunicación con bot o motor.
- Persistencia y acceso a datos.
- Analítica y cálculos derivados.

No concentrar tablero, motor, datos, modales, reloj y análisis en un componente gigante.

### 22.2 Componentes

Componentes reutilizables posibles:

- `ChessBoard` / `BoardView`.
- `BoardControls`.
- `PlayerPanel`.
- `GameClock`.
- `MoveList`.
- `PromotionDialog`.
- `GameResultDialog`.
- `PuzzleFeedback`.
- `EvaluationBar`.
- `EvaluationChart`.
- `MoveQualityBadge`.
- `AccuracySummary`.
- `PhaseBreakdown`.
- `AnalysisControls`.

Los nombres son orientativos. Reutilizar lo que ya exista y evitar crear componentes diminutos sin valor real.

### 22.3 Server y Client Components (Next.js)

- Mantener componentes de servidor por defecto cuando sea posible.
- Usar componentes de cliente donde realmente se necesite estado, eventos, APIs del navegador, canvas, audio o interacción.
- No convertir una página entera en cliente solo porque un tablero lo necesita.
- No pasar objetos no serializables a través de fronteras de servidor/cliente.
- Mantener secretos y lógica privilegiada en servidor.
- No exponer credenciales, tokens privados ni claves de motor al bundle del navegador.
- Seguir la versión y convenciones reales del proyecto; no copiar ejemplos de documentación de otra versión sin verificarlos.

### 22.4 Estado

- Definir cuál es la fuente de verdad para cada dominio.
- Mantener estado de partida separado de estado puramente visual.
- Derivar valores calculables en lugar de duplicarlos.
- Evitar efectos que sincronizan dos estados que deberían ser uno.
- Evitar estados imposibles: por ejemplo, partida finalizada con reloj activo o promoción pendiente tras abandonar la partida.
- Al cambiar de partida, limpiar listeners, timers, estados y referencias anteriores.

### 22.5 Estado de una partida

La estructura debe poder representar, según el alcance:

- Posición actual.
- Historial de movimientos.
- Estado del turno.
- Derechos de enroque y captura al paso a través del motor.
- Estado de reloj, si aplica.
- Resultado y motivo de finalización.
- Modo (local, bot, puzzle, revisión).
- Estado de carga/pensamiento del bot.
- Progreso de puzzle o revisión.

No inventar un tipo paralelo que duplique completamente el estado interno de una librería de ajedrez sin necesidad.

### 22.6 Tipado

- Usar TypeScript si el repositorio lo utiliza.
- Evitar `any` salvo frontera temporal muy justificada.
- Definir tipos compartidos para modos, estados, resultados y categorías.
- Validar datos externos en runtime; TypeScript no valida JSON recibido de red o archivos.
- No reutilizar un mismo tipo para entidades con significados diferentes solo por conveniencia.

### 22.7 Estructura de archivos

- Seguir la estructura existente antes de crear una nueva.
- Agrupar por dominio o feature cuando ayude a mantener el código.
- Separar utilidades puras de componentes.
- Mantener estilos cercanos a componentes o tokens globales según la convención del repo.
- Evitar carpetas `misc`, `stuff`, `helpers2` o archivos gigantes sin responsabilidad clara.

## 23. Dependencias y recursos externos

- Inspeccionar dependencias antes de añadir una nueva.
- Preferir lo que ya está instalado si cumple el propósito.
- Evitar librerías pesadas para tareas pequeñas.
- Verificar mantenimiento, tamaño, compatibilidad, licencia y seguridad.
- No añadir dos librerías para resolver el mismo problema.
- No instalar paquetes solo porque aparecen en un tutorial.
- No actualizar grandes bloques de dependencias como parte de una tarea visual sin necesidad.
- No usar recursos con licencia incierta.
- No copiar código o assets de terceros sin verificar permisos y atribuciones requeridas.

## 24. Datos, persistencia y backend

### 24.1 Persistencia

Antes de guardar datos, decidir qué debe persistir y por qué:

- Preferencias de interfaz.
- Partidas terminadas.
- Partidas en curso, si se admite reanudar.
- Progreso en puzzles o lecciones.
- Estadísticas derivadas.
- Perfil o preferencias de cuenta, si existe autenticación.

No guardar por guardar. Definir formato, validación, actualizaciones y borrado.

### 24.2 Datos locales y datos de cuenta

- Diferenciar partidas locales de datos sincronizados con una cuenta.
- Informar cuando una acción se guarde solo en el dispositivo.
- No prometer sincronización si no existe.
- Gestionar el caso de usuario sin sesión.
- Evitar perder partidas al cerrar una vista si el producto promete guardado.

### 24.3 Base de datos

Si existe una base de datos conectada:

- Inspeccionar esquema y migraciones reales.
- No crear tablas duplicadas por desconocimiento.
- Definir relaciones, índices y restricciones según consultas y datos reales.
- Validar datos en servidor.
- Evitar confiar en el cliente para identidad, permisos, rating o resultados.
- Diseñar consultas con paginación cuando el historial pueda crecer.
- No almacenar datos derivados duplicados si pueden calcularse de forma barata y fiable, salvo que exista una razón de rendimiento.

### 24.4 Errores y consistencia

- Mostrar fallos de guardado o sincronización.
- Evitar indicar `Guardado` antes de que la operación termine realmente.
- Definir qué pasa si el usuario navega mientras se guarda.
- Evitar sobrescribir partidas nuevas con respuestas de solicitudes antiguas.
- Manejar reintentos de forma idempotente cuando corresponda.

## 25. Seguridad y privacidad

- No exponer secretos en código cliente, logs públicos ni mensajes de error.
- Validar inputs y archivos importados.
- Aplicar autorización en servidor para cada operación protegida.
- No confiar en el cliente para el resultado de una partida competitiva o para datos de perfil.
- Limitar tamaño y tipo de archivos importados.
- Sanitizar contenido renderizado que pueda venir de comentarios o archivos.
- Evitar almacenar datos personales innecesarios.
- No registrar contenido privado de partidas o cuenta sin necesidad.
- No incluir credenciales en capturas, reportes o mensajes de depuración.
- Mantener actualizadas dependencias vulnerables siguiendo un proceso controlado.

---

# PARTE XI — RENDIMIENTO Y ROBUSTEZ

## 26. Rendimiento

Una UI de ajedrez debe responder con rapidez incluso en equipos modestos y móviles.

### 26.1 Renderizado

- Evitar re-renderizar toda la aplicación por cada cambio de casilla.
- Mantener el estado del tablero lo más localizado posible.
- Memorizar únicamente donde exista un problema de rendimiento medible o probable.
- Evitar cálculos costosos en cada render.
- No reconstruir listas grandes de jugadas si solo cambió la selección.
- Limpiar timers, observers y event listeners.

### 26.2 Animaciones

- Preferir animaciones de transform y opacity.
- Evitar animar propiedades que fuerzan layout constantemente.
- No ejecutar múltiples loops de animación por la misma pieza.
- No mantener partículas o efectos fuera de pantalla.
- Probar con CPU limitada y dispositivos reales cuando sea posible.

### 26.3 Carga de datos

- Cargar análisis bajo demanda cuando no sea necesario al abrir la partida.
- Mostrar skeletons que reflejen la estructura real del contenido.
- Evitar skeletons interminables o que parezcan datos reales.
- Gestionar cancelación de solicitudes obsoletas.
- Usar paginación o carga progresiva en historiales largos.

### 26.4 Objetivos de calidad

Como guía, buscar una experiencia que se sienta inmediata en acciones locales; evitar bloqueos largos y saltos de layout. Medir Core Web Vitals y rendimiento cuando el proyecto tenga infraestructura para ello. No afirmar un FPS, puntuación Lighthouse o tiempo de carga sin medirlo.

## 27. Robustez y recuperación

- Una excepción en una gráfica no debe inutilizar el tablero.
- Un fallo de análisis no debe borrar la partida.
- Un fallo del bot debe permitir reiniciar o recuperar la partida cuando sea posible.
- Una importación inválida debe dejar la aplicación en un estado estable.
- Los errores deben registrarse con contexto útil sin filtrar secretos ni datos privados.
- Incluir límites y fallbacks razonables.
- Evitar que un modal abierto o un timer huérfano sobreviva al cambio de ruta.

---

# PARTE XII — ESTADOS, ERRORES Y DETALLES DE EXPERIENCIA

## 28. Estados de interfaz obligatorios

Cada feature debe diseñarse para estos estados cuando apliquen:

1. Inicial / vacío.
2. Cargando.
3. Listo.
4. En proceso.
5. Éxito.
6. Error recuperable.
7. Error no recuperable.
8. Sin conexión o servicio no disponible, si aplica.
9. Deshabilitado por una condición válida.
10. Finalizado.

No diseñar solo el estado ideal.

### 28.1 Loading

- Usar skeletons cuando ayuden a anticipar la estructura.
- Usar spinner solo para acciones pequeñas o procesos sin forma de contenido.
- Mostrar progreso real si se conoce; no inventar porcentajes.
- Mantener la acción que inició el proceso en estado loading para evitar duplicados.
- No bloquear controles que no dependan del proceso.

### 28.2 Empty states

Un estado vacío debe explicar brevemente la situación y proponer una acción útil.

Ejemplos:

- Sin partidas: `Todavía no hay partidas. Empieza una nueva.`
- Sin análisis: `Esta partida aún no tiene análisis.`
- Sin puzzles guardados: `No tienes ejercicios pendientes.`

### 28.3 Errores

- Explicar el problema en lenguaje normal.
- Indicar si la acción se puede reintentar.
- Mantener los datos ya introducidos siempre que sea seguro.
- No exponer stack traces, rutas internas ni mensajes crudos del servidor al usuario final.
- Registrar detalles técnicos en un canal apropiado.

### 28.4 Notificaciones / Toasts

- Usarlas para confirmaciones breves, no para mensajes que requieren una decisión.
- No apilar notificaciones sin límite.
- No ocultar errores importantes demasiado rápido.
- Permitir que la información crítica permanezca visible en contexto.

---

# PARTE XIII — PRUEBAS Y VALIDACIÓN

## 29. Estrategia de pruebas

Cada cambio debe probarse de acuerdo con su impacto. No basta con que compile.

### 29.1 Pruebas unitarias

Usar para:

- Conversión de notación y posiciones.
- Cálculos derivados.
- Clasificación de estados.
- Reglas de validación.
- Formateo de relojes y resultados.
- Utilidades de estadísticas.

### 29.2 Pruebas de integración

Verificar interacciones entre:

- Tablero y motor.
- Tablero e historial.
- Reloj y turno.
- Puzzle y secuencia de solución.
- Revisión y selección de jugada.
- Persistencia y recuperación.
- Bot y estado de partida.

### 29.3 Pruebas end-to-end

Recorrer los flujos importantes en un navegador:

- Iniciar una partida local.
- Empezar una partida contra bot.
- Realizar movimientos legales e intentar uno ilegal.
- Promocionar un peón.
- Finalizar una partida y revisar el resultado.
- Resolver un puzzle y fallar otro.
- Importar una partida válida e inválida.
- Navegar jugadas y usar teclado.
- Ajustar tema y sonido.

Adaptar estos escenarios a las funciones realmente existentes.

### 29.4 Pruebas visuales y responsive

- Revisar capturas en tema claro y oscuro.
- Comprobar tamaños móvil, tablet y escritorio.
- Detectar overflow, solapamientos y cortes.
- Comprobar estados focus, hover, active, loading, empty y error.
- Revisar el tablero en diferentes orientaciones.
- Verificar que los números, iconos y casillas no se deformen.

### 29.5 Pruebas de accesibilidad

- Navegación por teclado.
- Foco visible.
- Etiquetas y nombres accesibles.
- Contraste.
- Modal y retorno del foco.
- Reducción de movimiento.
- Controles táctiles.

## 30. Checklist de revisión de código

Antes de declarar un cambio terminado, revisar:

- [ ] ¿Se inspeccionó el código existente antes de modificarlo?
- [ ] ¿Se reutilizaron componentes, tokens y recursos cuando correspondía?
- [ ] ¿La función hace realmente lo que su interfaz promete?
- [ ] ¿Los estados de carga, error, vacío y éxito están contemplados?
- [ ] ¿El estado principal tiene una fuente de verdad clara?
- [ ] ¿No se duplicó lógica de ajedrez ni se aceptan movimientos ilegales?
- [ ] ¿No se introdujeron dependencias innecesarias?
- [ ] ¿Se comprobó responsive y accesibilidad?
- [ ] ¿Se ejecutaron los scripts de lint, typecheck y test disponibles?
- [ ] ¿Se comprobó que no se rompieran otras rutas o modos?
- [ ] ¿Los datos mostrados son reales y están correctamente etiquetados?
- [ ] ¿Se documentaron limitaciones o pruebas que no pudieron ejecutarse?

---

# PARTE XIV — PROTOCOLO DE TRABAJO PARA AGENTES DE IA

## 31. Antes de escribir código

La IA debe seguir este protocolo en cada tarea significativa:

### Paso 1 — Entender la solicitud

- Identificar el resultado que el usuario espera.
- Separar requisitos obligatorios de preferencias.
- Detectar si la tarea modifica una función existente o crea una nueva.
- No pedir aclaraciones si el repositorio y el contexto permiten tomar una decisión razonable.
- Preguntar únicamente cuando falte una decisión que cambie de forma sustancial el producto, los datos o el comportamiento y no pueda inferirse de forma segura.

### Paso 2 — Inspeccionar

- Leer archivos relacionados y dependencias.
- Identificar componentes compartidos y posibles efectos secundarios.
- Comprobar rutas, tipos, estilos y datos.
- Localizar assets y recursos existentes antes de crear otros.

### Paso 3 — Definir el alcance

- Enumerar qué archivos o áreas probablemente se tocarán.
- Evitar refactorizaciones no solicitadas.
- Elegir el cambio mínimo que resuelva bien el problema.
- Pensar en estados vacíos, carga, error y responsive desde el principio.

### Paso 4 — Implementar

- Mantener convenciones del proyecto.
- Crear componentes reutilizables solo cuando aporten claridad o uso repetido.
- Separar la lógica de ajedrez de la presentación.
- Mantener estilos consistentes con el sistema visual.
- No dejar botones falsos, datos mock sin etiquetar ni TODOs silenciosos en flujos principales.

### Paso 5 — Verificar

- Ejecutar los comandos disponibles y pertinentes.
- Corregir errores de TypeScript, lint, tests o build relacionados.
- Probar manualmente los flujos afectados cuando sea posible.
- Revisar cambios colaterales y diferencias del repositorio.

### Paso 6 — Informar

Al terminar, entregar un resumen breve y verificable:

- Qué cambió.
- Qué archivos o áreas se modificaron.
- Qué comportamiento nuevo quedó implementado.
- Qué pruebas se ejecutaron y sus resultados reales.
- Qué queda pendiente o qué limitación no se pudo verificar.

No afirmar `todo funciona` si únicamente se editó el código y no se probó. No ocultar fallos de build ni presentar un mock como funcionalidad completa.

## 32. Reglas especiales al usar herramientas de desarrollo

- No borrar repositorios, ramas, tablas, archivos, buckets o servicios sin autorización explícita para esa operación.
- No sobrescribir archivos completos si una edición localizada es suficiente.
- No cambiar variables de entorno ni secretos sin motivo y autorización.
- No ejecutar migraciones destructivas sobre datos existentes sin revisar su impacto.
- No desplegar a producción si la tarea solo requiere desarrollo local o si el usuario no ha autorizado el despliegue.
- Antes de borrar código aparentemente sin uso, buscar referencias y verificar rutas dinámicas.
- Mantener cambios pequeños y rastreables.
- Si una herramienta falla, informar el fallo y probar una alternativa segura cuando exista.

## 33. Cómo priorizar el trabajo

Cuando haya muchas mejoras posibles, priorizar en este orden:

1. Errores de legalidad, datos, seguridad o pérdida de progreso.
2. Flujos principales que no funcionan.
3. Problemas de comprensión o navegación.
4. Problemas graves de responsive y accesibilidad.
5. Rendimiento perceptible.
6. Inconsistencias visuales.
7. Microdetalles y decoración.

No invertir tiempo en partículas, gradientes o sombras mientras una acción principal está rota.

---

# PARTE XV — ANTIPATRONES PROHIBIDOS

## 34. Errores visuales

Evitar:

- Interfaces genéricas que parecen una plantilla sin identidad.
- Exceso de tarjetas, bordes, gradientes y sombras.
- Todo el contenido centrado en cajas del mismo tamaño.
- Títulos enormes que dejan poco espacio para la función.
- Texto gris ilegible o metadatos diminutos.
- Botones de estilos distintos sin sistema común.
- Iconos mezclados sin consistencia.
- Animaciones que distraen o retrasan acciones.
- Paneles apretados junto al tablero.
- Responsive que solo oculta contenido sin reorganizarlo.

## 35. Errores de UX

Evitar:

- Pantallas que no ofrecen una acción siguiente.
- Modales para tareas que podrían resolverse en contexto.
- Formularios enormes para empezar una partida sencilla.
- Navegación redundante.
- Acciones destructivas sin feedback ni protección razonable.
- Hover como único mecanismo de interacción.
- Mensajes que explican lo obvio o culpan al usuario.
- Estados deshabilitados sin motivo comprensible.

## 36. Errores funcionales

Evitar:

- Aceptar movimientos ilegales.
- Actualizar el tablero sin actualizar el historial.
- Historial que no coincide con las posiciones.
- Reloj que sigue después de terminar.
- Bot que responde fuera de turno.
- Puzzle que marca como correcto un movimiento que no forma parte de la solución aceptada.
- Revisión que muestra una jugada y una evaluación de posiciones diferentes.
- Estadísticas inventadas o desactualizadas.
- Guardado anunciado antes de confirmarse.
- Controles decorativos sin acción.

## 37. Errores de arquitectura

Evitar:

- Un componente gigante con toda la lógica de aplicación.
- Duplicar la fuente de verdad del tablero.
- Usar `any` para silenciar errores de tipos de forma generalizada.
- Añadir dependencias por comodidad sin evaluar el impacto.
- Mezclar secretos de servidor con código cliente.
- Hacer que una gráfica o modal determine las reglas de ajedrez.
- Reescribir módulos estables sin necesidad.
- Ocultar warnings o errores en vez de resolverlos.

---

# PARTE XVI — CRITERIOS ESPECÍFICOS POR PANTALLA

## 38. Pantalla de inicio

- Una acción principal claramente visible.
- Accesos secundarios agrupados.
- Actividad reciente solo si existe.
- Métricas compactas y explicables.
- Estado nuevo/vacío útil.
- Responsive sin una pared interminable de tarjetas.

## 39. Pantalla de selección de partida

- Pocas decisiones obligatorias.
- Opción de inicio rápido.
- Dificultad del bot explicada de forma concreta.
- Configuración de tiempo clara si aplica.
- Color y orientación comprensibles.
- Resumen de configuración antes de iniciar cuando haya varias opciones.
- Evitar opciones que todavía no funcionen.

## 40. Pantalla de partida

- Tablero central, grande y legible.
- Panel de jugador y reloj ordenados.
- Estado de turno visible.
- Controles accesibles y sin ruido.
- Última jugada y movimientos legales claramente indicados.
- Capturas, jaque, promoción y fin de partida correctamente representados.
- Acceso rápido a nueva partida, reinicio o revisión según modo.
- En móvil, controles no deben tapar casillas.

## 41. Pantalla de puzzle

- Tablero y objetivo visibles sin scroll inicial innecesario.
- Progreso breve y no invasivo.
- Feedback de acierto/error coherente.
- Pistas graduales.
- Solución disponible cuando corresponda.
- Acción clara para continuar.

## 42. Pantalla de revisión

- Tablero sincronizado con jugada seleccionada.
- Historial legible y navegable.
- Gráfica interactiva cuando existan evaluaciones.
- Resumen que priorice momentos importantes.
- Precisión y categorías solo con método definido.
- Paneles secundarios plegables en móvil.
- Exportación/importación solo si funciona realmente.

## 43. Perfil e historial

- Separar identidad del usuario de estadísticas de juego.
- Mostrar filtros útiles si el historial es grande.
- Proporcionar estados vacíos claros.
- Permitir abrir una partida guardada sin rutas confusas.
- Diferenciar partidas locales, partidas contra bot y otros modos.
- No mostrar rating o ranking si no existe un sistema que los sustente.

## 44. Ajustes

Agrupar preferencias por tema:

- Apariencia: tema, tablero y piezas disponibles.
- Juego: orientación, confirmación de movimientos si existe y controles.
- Audio: efectos y volumen, si está soportado.
- Accesibilidad: movimiento reducido y otras opciones relevantes.
- Datos: exportar, borrar o gestionar información cuando exista esa función.

Los cambios deben reflejarse inmediatamente cuando sea seguro y tener persistencia real si la interfaz indica que se guardan.

---

# PARTE XVII — DEFINICIONES DE CALIDAD Y ENTREGA

## 45. Definition of Done (DoD)

Una tarea de FreeChess solo se considera terminada cuando:

1. Se implementó el objetivo solicitado, no únicamente una aproximación visual.
2. Se respetaron las reglas reales de ajedrez cuando la función lo requiere.
3. La interfaz tiene estados normales, vacíos, de carga y error pertinentes.
4. La experiencia funciona en móvil y escritorio.
5. Los controles tienen semántica y feedback apropiados.
6. No se introdujeron datos falsos ni capacidades simuladas.
7. No se dejaron errores conocidos de TypeScript, lint o build relacionados con el cambio.
8. Se ejecutaron las pruebas que el entorno permite y se reportaron con honestidad.
9. No se rompieron funciones cercanas.
10. El resultado mantiene la identidad visual de FreeChess.

Si algún punto no se puede cumplir por falta de infraestructura o recursos, dejarlo explícito y no declarar la tarea completamente terminada.

## 46. Checklist global de FreeChess

### Producto

- [ ] La función resuelve una necesidad reconocible.
- [ ] Se entiende qué hacer y cuál es el siguiente paso.
- [ ] El alcance coincide con lo solicitado y con el producto real.
- [ ] No se han añadido secciones vacías o promesas sin implementar.

### Diseño

- [ ] La jerarquía visual es clara.
- [ ] Colores, tipografía, espaciado y radios son consistentes.
- [ ] No hay ruido visual ni texto de relleno.
- [ ] El tema claro y oscuro son legibles si ambos existen.
- [ ] Los estados de controles están diseñados.

### Ajedrez

- [ ] La legalidad depende de una lógica de ajedrez fiable.
- [ ] Tablero, historial, notación y turno coinciden.
- [ ] Promoción, enroque y captura al paso están cubiertos.
- [ ] Jaque, mate, ahogado y tablas se resuelven correctamente.
- [ ] Deshacer y navegación de jugadas restauran el estado correcto.

### Responsive y accesibilidad

- [ ] No hay overflow horizontal accidental.
- [ ] El tablero mantiene una proporción cuadrada.
- [ ] Los controles táctiles son cómodos.
- [ ] Se puede navegar por teclado donde corresponda.
- [ ] El foco es visible.
- [ ] El color no es la única señal.
- [ ] Se respeta movimiento reducido.

### Calidad técnica

- [ ] La lógica está separada de la UI.
- [ ] No hay dependencias innecesarias.
- [ ] No hay secretos expuestos.
- [ ] Los errores son recuperables cuando es posible.
- [ ] Se ejecutaron y reportaron las pruebas relevantes.

## 47. Formato recomendado de informe al terminar una tarea

Usar este formato breve y verificable:

**Implementado**
- Resumen de lo que quedó hecho.

**Archivos modificados**
- Lista de archivos relevantes.

**Verificación**
- Comandos ejecutados y resultado real.
- Flujos comprobados manualmente, si aplica.

**Pendiente / limitaciones**
- Solo si existe algo que no pudo completarse o verificarse.

No incluir una lista enorme de detalles internos si el usuario solo necesita saber qué se hizo. No ocultar problemas relevantes.

---

# PARTE XVIII — REFERENCIAS DE IMPLEMENTACIÓN Y DECISIONES

## 48. Reglas para escoger soluciones

Al elegir entre varias opciones:

- Priorizar simplicidad mantenible frente a complejidad prematura.
- Priorizar librerías ya presentes si son correctas y mantenidas.
- Priorizar funciones reales frente a prototipos visuales.
- Priorizar estados accesibles frente a interacciones dependientes del ratón.
- Priorizar datos trazables frente a estimaciones opacas.
- Priorizar diseño consistente frente a componentes espectaculares aislados.

## 49. Referencias de inspiración

Se pueden estudiar productos como Lichess, Chess.com, Chessigma y otras plataformas para entender patrones, flujos, densidad de información y calidad de interacción.

Condiciones:

- No copiar marca, logos, nombres, textos, ilustraciones o recursos con derechos reservados.
- No replicar exactamente el layout de una pantalla.
- No asumir que una característica observada debe añadirse a FreeChess.
- Traducir lo aprendido a un sistema visual y funcional propio.
- Evaluar cada idea por utilidad, complejidad, accesibilidad y coherencia con el producto.

## 50. Regla final

**Construye FreeChess como un producto real.** Cada pantalla debe ser bella porque está bien resuelta, no porque acumula efectos. Cada función debe ser potente sin ser confusa. Cada movimiento debe ser legal. Cada dato debe ser honesto. Cada control debe funcionar. Cada cambio debe respetar el proyecto existente y mejorar su conjunto.

Cuando haya que elegir entre impresionar en una captura y ofrecer una experiencia fiable, elegir siempre la experiencia fiable.
