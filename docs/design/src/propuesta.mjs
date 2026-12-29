import { BASE_CSS, DECK_INK, FONT_LINK, pinta } from "./base.mjs";
import { PHONES } from "./pantallas.mjs";

const phone = (i, w) =>
  `<div class="phone" style="width:${w}mm;height:${(w * 844) / 390}mm;border-radius:${w * 0.13}mm"><img src="pantallas.png" style="width:${w * PHONES}mm;left:${-w * i}mm"></div>`;

// Real captures of the app, taken by e2e/game.spec.ts (SHOTS=<dir>)
const capture = (name, w) =>
  `<div class="phone" style="width:${w}mm;height:${(w * 844) / 390}mm;border-radius:${w * 0.13}mm"><img src="../capturas/${name}.jpg" style="width:${w}mm;left:0"></div>`;

const table = (head, rows, widths = []) =>
  `<table><thead><tr>${head.map((h, i) => `<th${widths[i] ? ` style="width:${widths[i]}"` : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

const box = (x, y, w, h, title, sub, cls = "") =>
  `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><text x="${x + w / 2}" y="${y + (sub ? h / 2 - 5 : h / 2 + 5)}" class="t">${title}</text>${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 15}" class="s">${sub}</text>` : ""}</g>`;

const defs = `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#0A2A21"/></marker></defs>`;

const archDiagram = `<svg class="dia" viewBox="0 0 700 316">${defs}
  ${box(10, 104, 150, 92, "Celulares", "App web instalable")}
  ${box(284, 14, 174, 84, "Cloud Run", "Next.js, se apaga solo", "hot")}
  ${box(284, 202, 174, 84, "Firestore", "Cartas y salas activas", "hot")}
  ${box(540, 14, 150, 84, "Identity Platform", "Invitados, sin cuenta")}
  ${box(540, 202, 150, 84, "GitHub Actions", "Prueba y publica")}
  <path d="M160 126 C220 118 220 58 282 56"/><text x="84" y="66" class="l">Crear, votar, seguir</text>
  <path d="M282 244 C220 242 220 182 162 174"/><text x="104" y="246" class="l">Cambios en vivo</text>
  <path d="M371 98V200"/><text x="381" y="154" class="l">Única que escribe</text>
  <path d="M458 56H538"/><text x="466" y="46" class="l">Verifica</text>
  <path class="dash" d="M600 202C600 140 510 130 440 100"/><text x="566" y="146" class="l">Despliega</text>
</svg>`;

const lane = (x, name) => `<g><rect x="${x - 62}" y="4" width="124" height="32" rx="9"/><text x="${x}" y="25" class="t">${name}</text><path class="life" d="M${x} 38V392"/></g>`;
const msg = (y, a, b, text) => `<path d="M${a} ${y}H${b > a ? b - 3 : b + 3}"/><text x="${(a + b) / 2}" y="${y - 7}" class="m">${text}</text>`;
const seqDiagram = `<svg class="dia" viewBox="0 0 700 396">${defs}
  ${lane(80, "Anfitrión")}${lane(260, "Jugadores")}${lane(440, "Cloud Run")}${lane(620, "Firestore")}
  ${msg(66, 80, 440, "Siguiente carta")}
  ${msg(94, 440, 620, "Carta y hora de cierre")}
  ${msg(122, 620, 260, "Todos ven la carta y el reloj")}
  <rect x="190" y="142" width="500" height="92" rx="10" class="phase"/><text x="203" y="160" class="l b">Hasta 10 segundos</text>
  ${msg(178, 260, 440, "Mi voto")}
  ${msg(194, 440, 620, "Voto secreto y «ya votó»")}
  ${msg(222, 620, 260, "Quiénes votaron, sin decir qué")}
  ${msg(264, 260, 440, "Se cumplió el tiempo")}
  ${msg(292, 440, 620, "Revela una sola vez")}
  ${msg(320, 620, 260, "Porcentajes y nombres")}
  <text x="350" y="354" class="s">Si el último que falta vota antes, el servidor revela en ese momento</text>
  <text x="350" y="373" class="s">y el aviso de «se cumplió el tiempo» no hace falta.</text>
</svg>`;

const page = (n, title, intro, body, cls = "") =>
  `<section class="page ${cls}"><h2 class="wide">${title}</h2>${intro ? `<p class="intro">${intro}</p>` : ""}${body}<footer><span>Bancamos, propuesta de diseño</span><span>${n}</span></footer></section>`;

export const propuestaHtml = (decks) => {
  const total = decks.reduce((t, d) => t + d.cartas.length, 0);
  let n = 1;
  const p = (...a) => page(++n, ...a);
  const cover = `<section class="page cover">
    <h1 class="wide">¿Bancás<br>o no bancás?</h1>
    <p>Un juego para la mesa: sale una frase, cada uno vota desde su celular y se revela quién banca y quién no.</p>
    <div class="cv a">${phone(3, 74)}</div><div class="cv b">${phone(5, 74)}</div>
    <div class="coverfoot"><b>Propuesta de diseño y técnica</b><span>Diciembre de 2026</span></div></section>`;

  const pages = [
    p("Así se juega", "Una persona crea la sala y las demás se suman con un código, un QR o un link. Nadie crea una cuenta: alcanza con poner un nombre. Son diez cartas y no hay ganador: el juego es la discusión que viene después.",
      `<div class="flow">${[[1, "Armá la sala", "Ponés tu nombre y elegís los mazos. Podés mezclar los que quieras."], [2, "Se suman todos", "Escanean el QR o escriben cuatro letras. Aparecen en la mesa al instante."], [4, "Votan", "Diez segundos. Se ve quién ya votó, pero no qué votó."], [5, "Se revela", "Porcentaje y nombres de cada lado. Empieza a hablar quien levante la voz primero."]].map(([i, t, d], k) => `<div>${phone(i, 39)}<h3><span class="num">${k + 1}</span>${t}</h3><p>${d}</p></div>`).join("")}</div>
      <div class="cols two gap"><div><h3>Qué cambia frente al original</h3><p>El juego de Otra Ronda usa un solo celular para todo el grupo, con una cuenta de tres y pulgares en el aire. Acá cada jugador vota en su pantalla, el voto es secreto hasta el final y queda claro quién votó qué.</p></div>
      <div><h3>Qué se mantiene</h3><p>Una frase por carta, mazos por tema, sin cartas repetidas en la partida, sin ganadores, para mayores de 18 y con la opción de pasar una carta que incomoda.</p></div></div>`),

    p("Votar es lo único que importa", "Durante la ronda la pantalla tiene tres cosas: la carta, el reloj y el voto. Todo queda al alcance del pulgar.",
      `<div class="show mid">${phone(3, 72)}${phone(4, 72)}</div><div class="cols three gap"><div>
      <h3>El reloj</h3><p>Arranca en 10 cuando aparece la carta. Todos ven el mismo tiempo, aunque un celular tenga la hora corrida. Desde el 3, el número rebota.</p></div><div>
      <h3>La mesa</h3><p>Cada jugador se enciende cuando vota. Eso apura a los demás sin adelantar nada.</p></div><div>
      <h3>El voto</h3><p>Al tocar, la lente de vidrio se desliza hacia tu lado. Tu elección queda estampada en la carta y podés cambiarla hasta que se revele.</p></div></div>`),

    p("La revelación parte la pantalla", "El momento fuerte de cada ronda. Los dos colores entran desde los bordes y el lado con más votos se queda con más pantalla.",
      `<div class="show">${phone(5, 74)}<div class="notes wideNotes">
      <h3>El porcentaje</h3><p>Se calcula sobre los que votaron. Quien no llegó aparece aparte y no cuenta para ningún lado.</p>
      <h3>Los nombres</h3><p>Se ve a cada participante en su lado, con el nombre que eligió al entrar.</p>
      <h3>Tu veredicto</h3><p>Cada celular dice cómo te fue. Si votaste con la mayoría, caen papelitos.</p>
      <h3>Casos especiales</h3>${table(["Resultado", "Qué dice la pantalla"], [["Empate", "«¡Empate! Mesa partida al medio»."], ["Unanimidad", "Un solo color y papelitos. «Acá no hay nada que discutir»."], ["Uno contra todos", "«¡Vos contra todos!», solo en su celular."], ["Nadie votó", "«Se durmieron. No votó nadie»."]], ["34%"])}
      <h3>Seguir</h3><p>El anfitrión pasa a la próxima carta cuando la discusión se agota.</p></div></div>`),

    p("Diez cartas y la mesa se conoce", "La partida termina en la décima carta. Ahí cada uno ve cuánto coincidió con los demás.",
      `<div class="show three">${capture("revelacion", 55)}${capture("contra-todos", 55)}${capture("resumen", 55)}</div>
      <div class="cols three gap"><div><h3>La revelación</h3><p>Los colores empujan hasta su lugar, aparecen los números y cae el veredicto de cada uno.</p></div><div><h3>Tu coincidencia</h3><p>Un porcentaje con cada jugador y el promedio con la mesa. Solo cuentan las cartas que votaron los dos.</p></div><div><h3>Jugar otra vez</h3><p>El anfitrión reinicia y todos vuelven a la sala de espera, con los mismos nombres y mazos.</p></div></div>`),

    p("Entrar tiene que tomar segundos", "La mayoría va a llegar por un mensaje o un QR, con la partida por arrancar. El recorrido está pensado para esa persona.",
      `<div class="show three">${phone(0, 55)}${phone(1, 55)}${phone(2, 55)}</div>
      <div class="cols three gap"><div><h3>Sin cuenta</h3><p>El QR y el link abren la sala directamente. Quien llega por ahí solo escribe su nombre y toca «Entrar».</p></div><div><h3>Tu nombre en la mesa</h3><p>El celular lo recuerda para la próxima partida. Si se repite en la sala, te pide otro.</p></div><div><h3>El código</h3><p>Cuatro letras fáciles de dictar, sin las que se confunden, como la O y la I. Hasta 20 jugadores.</p></div></div>`),

    p("Una mesa de paño y naipes españoles", "La identidad es propia y no toma el violeta, las ilustraciones ni la tipografía del juego original. Sale de la mesa de truco: paño verde, cartas blancas y dos bandos.",
      `<div class="sw">${[["#0C4636", "Paño", 1], ["#072E24", "Paño hondo", 1], ["#FFFFFF", "Naipe", 0], ["#0A2A21", "Tinta", 1], ["#FFC72C", "Banco", 0], ["#E5354B", "No banco", 1]].map(([c, t, w]) => `<div style="background:${c};color:${w ? "#fff" : "#0A2A21"}"><b>${t}</b><span>${c}</span></div>`).join("")}</div>
      <h3>La pinta de cada mazo</h3><p class="mb">En la baraja española, los cortes del marco dicen el palo sin mostrar la carta entera. Acá dicen el mazo.</p>
      <div class="pintas">${decks.map((d, i) => `<div><span class="nc" style="--ink:${DECK_INK[d.id]};--paper:#fff">${pinta(i)}<b>${d.nombre}</b></span></div>`).join("")}</div>
      <div class="cols two gap"><div><h3>Tipografía</h3><div class="wide spec">Archivo</div><p>Una sola familia, hecha en Argentina por Omnibus-Type. Ancha y pesada para las frases, normal para el resto.</p></div>
      <div><h3>Liquid Glass</h3><p>La misma librería de Zancada, con el mismo criterio: solo donde algo flota o se desliza. Acá son la barra de voto con su lente, el código de sala y la barra de la revelación. Las cartas son opacas para que la frase se lea siempre.</p><p>Si el celular no soporta WebGL2, o la persona pidió menos movimiento, queda una versión simple sin animación.</p></div></div>`),

    p("Reglas para que la partida no se trabe", "En una mesa real alguien se queda sin batería, atiende el teléfono o llega tarde. Esto es lo que pasa en cada caso.",
      table(["Situación", "Qué hace el juego"], [
        ["Alguien no vota", "A los 10 segundos se revela igual. Figura como que no llegó a votar."],
        ["No vota dos cartas seguidas", "Queda como ausente y la mesa deja de esperarlo. Vuelve a contar apenas vota."],
        ["Se corta internet o recarga", "Al volver con el mismo navegador retoma la sala, la carta y su voto."],
        ["Llega tarde", "Entra cuando quiera y puede votar la carta que está en la mesa."],
        ["Se va el anfitrión", "Pasa a ser anfitrión el jugador que lleva más tiempo en la sala."],
        ["El anfitrión desaparece sin avisar", "Si pasan dos minutos sin carta nueva, cualquiera puede tocar «Tomar la posta»."],
        ["Una carta incomoda", "El anfitrión toca «Pasar carta». No se revela ningún voto."],
        ["Se terminan las cartas", "Se mezclan de nuevo. Entre partidas de la misma sala no se repiten hasta agotar los mazos."],
        ["Juegan dos personas", "Funciona igual. Con uno solo no se puede empezar."],
        ["Se apaga la pantalla", "La app pide mantenerla encendida mientras la sala está abierta."],
        ["Cambia de celular o de navegador", "Entra como jugador nuevo. El anterior queda como ausente."],
        ["Se suma alguien que sobra", "El anfitrión lo saca tocando su nombre en la mesa."],
      ], ["36%"]) +
      `<h3 class="mt">Los estados de una sala</h3><div class="states"><span>Esperando</span><i></i><span class="y">Votando</span><i></i><span class="r">Revelada</span><i></i><span>Resumen</span></div><p>Entre «Votando» y «Revelada» se va y vuelve diez veces. Desde el resumen, el anfitrión vuelve a «Esperando» o termina la sala, que se borra.</p>`),

    p("Cómo funciona por dentro", "Los celulares leen los cambios directo de Firestore y le piden las acciones al servidor. Así Cloud Run trabaja solo cuando alguien toca un botón y puede apagarse mientras la mesa discute.",
      `${archDiagram}
      <div class="cols two gap"><div><h3>Por qué no WebSockets en Cloud Run</h3><p>Una conexión abierta mantiene la instancia activa y facturando, aunque nadie juegue. Además, con dos instancias habría que sincronizarlas entre sí. Firestore ya resuelve las dos cosas.</p></div>
      <div><h3>Qué pasa si está apagado</h3><p>El primer toque despierta al servidor y puede demorar unos segundos. Le toca a quien crea la sala. Si se durmió en una charla larga, se demora la carta nueva, pero nunca se come tiempo del reloj.</p></div></div>
      ${table(["Pieza", "Elección", "Motivo"], [
        ["Aplicación", "Next.js, React, TypeScript, Tailwind", "La misma base que Zancada y Freezer."],
        ["Entrada", "Identity Platform en modo anónimo", "Cada navegador recibe una identidad invisible, sin mail ni contraseña. Con ella Firestore sabe quién vota y qué puede leer."],
        ["Tiempo real", "Escucha de Firestore", "Sin servidor propio prendido."],
        ["Movimiento", "Motion y Liquid Glass UI", "Ya probados en Zancada."],
        ["Pruebas", "Vitest, emulador y Playwright", "Con varios celulares simulados en la misma sala."],
      ], ["17%", "35%"])}`),

    p("Una ronda, paso a paso", "El servidor es el único que decide. El reloj de cada celular es solo un dibujo de la hora de cierre que fijó el servidor.",
      `${seqDiagram}
      <div class="cols three gap"><div><h3>No depende de un temporizador</h3><p>Un Cloud Run apagado no puede contar hasta 10. Por eso avisan los celulares y el servidor comprueba que la hora realmente pasó.</p></div><div><h3>Se revela una vez</h3><p>Si diez celulares avisan juntos, una transacción acepta el primero y descarta el resto.</p></div><div><h3>Votos sin pisarse</h3><p>Cada voto se guarda en su propio documento. Veinte personas pueden votar en el mismo segundo.</p></div></div>`),

    p("Qué se guarda y por cuánto tiempo", "Quedan las cartas y un conteo total de cada una. Las partidas no.",
      table(["Documento en Firestore", "Contenido", "Quién lo lee"], [
        ["<code>decks/{mazo}</code>", "Nombre, descripción y sus frases", "Servidor"],
        ["<code>stats/{carta}</code>", "Cuántas veces se bancó y cuántas no, sin nombres", "Nadie desde la app"],
        ["<code>rooms/{código}</code>", "Estado, anfitrión, carta actual, hora de cierre y resultados de la partida", "Jugadores de la sala"],
        ["<code>rooms/{código}/players/{uid}</code>", "Nombre en la mesa y última carta que votó", "Jugadores de la sala"],
        ["<code>rooms/{código}/votes/{uid}</code>", "Voto de la carta actual", "Solo quien votó"],
        ["<code>rooms/{código}/private/pile</code>", "Orden mezclado de las cartas que faltan", "Servidor"],
      ], ["40%", "38%"]) +
      `<div class="cols two gap"><div><h3>Borrado</h3><p>Cada voto pisa al anterior. Las diez cartas de la partida quedan en la sala solo para calcular el resumen. Al reiniciar se borran, y al terminar la sala se borra todo.</p><p>Si nadie la termina, vence a las 12 horas: la app la da por cerrada y Firestore la elimina sola, normalmente dentro de las 24 horas siguientes. No hay copias de respaldo ni registros con nombres o votos.</p></div>
      <div><h3>Lo que sí queda</h3><p>Una identidad anónima por navegador: un código al azar, sin nombre, mail ni foto. Se borra sola a partir de los 30 días. Terminada la partida, el nombre que usaste queda guardado solo en tu celular.</p></div></div>
      <h3 class="mt">Seguridad</h3>${table(["Riesgo", "Protección"], [
        ["Espiar votos antes de tiempo", "Las reglas de Firestore no entregan votos ajenos. No alcanza con abrir las herramientas del navegador."],
        ["Votar dos veces o fuera de hora", "Un voto por jugador y cierre controlado por el servidor. Alguien podría sumarse dos veces con otro navegador, pero se ve en la mesa y el anfitrión lo puede sacar."],
        ["Adivinar códigos de sala", "Hay un límite de intentos por jugador y por conexión."],
        ["Abuso del servicio", "Máximo de dos instancias, 20 jugadores por sala y un tope de salas nuevas por conexión."],
      ], ["36%"])}`),

    p("Infraestructura, como en Zancada", "Terraform, Cloud Run y GitHub Actions sin claves guardadas. Se toma lo mejor de los dos repos y se ajusta lo que cambia por ser un repo público.",
      table(["Tema", "De dónde sale", "En Bancamos"], [
        ["Terraform en archivos por tema", "Zancada", "Igual, en <code>infra/</code>, con estado en un bucket privado y versionado."],
        ["Región", "Los dos", "<code>us-east1</code> para Cloud Run y Firestore."],
        ["Cloud Run", "Los dos", "De 0 a 2 instancias, 1 CPU, 512 MB y CPU solo durante cada pedido."],
        ["Acceso de GitHub a GCP", "Freezer", "Identidad federada limitada a este repo y a la rama <code>main</code>."],
        ["Publicación separada de la infraestructura", "Zancada", "<code>deploy.yml</code> publica la app. <code>infra.yml</code> aplica Terraform con tu aprobación."],
        ["Imágenes", "Zancada", "Se guardan las últimas 2 y se borran las de más de 7 días."],
        ["Presupuesto", "Zancada", "Avisos al 50, 90 y 100% de USD 5. Avisa, pero no corta el gasto."],
        ["Lista de mails permitidos", "Los dos la usan", "No va: entra cualquiera que tenga el código."],
        ["Secret Manager", "Los dos lo usan", "No hace falta: esta app no tiene secretos propios."],
      ], ["29%", "17%"]) +
      `<h3 class="mt">De un cambio a producción</h3><div class="states pipe"><span>Pull request</span><i></i><span>Pruebas</span><i></i><span>Merge a main</span><i></i><span>Imagen</span><i></i><span>Cloud Run</span><i></i><span>Control de salud</span></div>
      <div class="note"><h3>Cuidados por ser un repo público</h3><p>Zancada publica el plan de Terraform como comentario y como archivo en cada pull request. En un repo público lo vería cualquiera, así que acá los pull requests solo validan formato y sintaxis, sin credenciales. El presupuesto se crea a mano, para que la cuenta de facturación no aparezca en el repo. Las librerías copiadas llevan su licencia.</p></div>`),

    p("Cuánto cuesta", "Para juntadas de amigos debería quedar dentro de la capa gratuita. El límite que se alcanza primero es el de lecturas de Firestore.",
      table(["Servicio", "Gratis", "Cuatro partidas seguidas de 10 personas"], [
        ["Lecturas de Firestore", "50.000 por día", "Unas 7.000"],
        ["Escrituras de Firestore", "20.000 por día", "Unas 900"],
        ["Borrados de Firestore", "20.000 por día", "Menos de 100"],
        ["Pedidos a Cloud Run", "2 millones por mes", "Unos 500"],
        ["CPU de Cloud Run", "180.000 segundos por mes", "Unos pocos minutos"],
      ], ["30%", "28%"]) +
      `<p class="mt">Alcanza para unas <b>28 partidas de diez personas por día</b> sin pagar. Pasado ese punto se cobra el excedente. El consumo es una estimación hecha a partir del diseño, no una medición. Los borrados automáticos por vencimiento se cobran aparte, pero solo ocurren en salas abandonadas. La capa gratuita de Cloud Run se comparte entre todos los proyectos de la misma cuenta de facturación, incluidos Zancada y Freezer.</p>
      <h3 class="mt">Etapas</h3>${table(["Etapa", "Qué queda funcionando"], [
        ["1. Base", "App vacía publicada en Cloud Run desde GitHub, con Terraform y entrada como invitado."],
        ["2. Partida", "Crear sala, unirse, votar, revelar y terminar. Reglas de Firestore y pruebas con varios jugadores."],
        ["3. Diseño", "Naipes, Liquid Glass, animación de la revelación, sonido y vibración donde el celular lo permita."],
        ["4. Mesa real", "Casos raros, instalación en el celular y una partida de prueba con amigos."],
      ], ["20%"])}`),

    p("Qué queda en tus manos", "La app ya está hecha y se publica sola con cada cambio en main.",
      `<ol class="todo"><li><h3>Aprobar los cambios de infraestructura</h3><p>GitHub te pide confirmación antes de cada cambio de Terraform.</p></li>
      <li><h3>Jugar una partida real</h3><p>Con varios celulares distintos. Es la única prueba que no se puede simular.</p></li>
      <li><h3>Leer las cartas</h3><p>Están en las páginas siguientes, numeradas. Decime qué números sacar o cambiar.</p></li></ol>
      <h3 class="mt">Decisiones que tomé y podés cambiar</h3>${table(["Decisión", "Alternativa"], [
        ["Los 10 segundos arrancan cuando aparece la carta", "Que el anfitrión la lea en voz alta y después largue el reloj"],
        ["Solo el anfitrión pasa de carta", "Que pueda hacerlo cualquiera"],
        ["La partida dura diez cartas", "Que el anfitrión elija cuántas"],
        ["Se puede cambiar el voto hasta la revelación", "Que el primer toque sea definitivo"],
        ["Se juega como invitado, sin cuenta", "Entrar con Google. Suma un paso y solo serviría para guardar algo entre partidas"],
        ["Las cartas están a la vista en el repo público", "Cargarlas solo en Firestore, para no arruinar la sorpresa"],
      ], ["50%"])}
      <div class="note"><h3>Sobre el juego original</h3><p>Bancamos, de Otra Ronda, es un producto pago con derechos reservados. Esta versión toma la mecánica, pero no copia sus cartas, dibujos ni estética. El nombre sí es el mismo. Entre amigos no debería molestar a nadie, pero si pensás difundirla conviene elegir otro.</p></div>`),
  ];

  let num = 0;
  const eq = { "la-banda": "Códigos", polemica: "Sin filtro", "y-si": "Tentaciones", "en-pareja": "Límites", subidita: "Picante" };
  const cardsIntro = p(`${total} cartas para discutir`, "Seis mazos de cincuenta. Cinco cubren los mismos temas que muestra la página del original y el sexto es nuevo.",
    `${table(["Mazo", "De qué va", "En el original", "Cartas"], decks.map((d, i) => [`<b style="color:${DECK_INK[d.id]}">${d.nombre}</b>`, d.descripcion, eq[d.id] ?? "Ninguno, es nuevo", `${i * 50 + 1} a ${(i + 1) * 50}`]), ["18%", "44%", "22%"])}
    <div class="cols two gap"><div><h3>Cómo están escritas</h3><p>Las cartas del original son pagas y no están publicadas. Tomé como guía de tono los temas de sus mazos y las cinco cartas de muestra de su página, y escribí todas desde cero. Ninguna de esas cinco está en la lista.</p></div><div><h3>Qué hace buena a una carta</h3><p>Se entiende en una leída, se responde con banco o no banco y puede partir la mesa. Las que salgan siempre por unanimidad conviene cambiarlas después de probarlas.</p></div></div>
    <div class="fan">${[["la-banda", 0], ["y-si", 2], ["muy-argento", 5]].map(([id, b]) => { const d = decks.find((x) => x.id === id); return `<div class="nc big" style="--ink:${DECK_INK[id]};--paper:#fff">${pinta(b)}<b>${d.nombre}</b><p>${d.cartas[{ "la-banda": 9, "y-si": 5, "muy-argento": 4 }[id]]}</p></div>`; }).join("")}</div>`);

  const lists = decks.map((d, i) => {
    n++;
    return `<section class="page deckpage"><div class="sheet" style="--ink:${DECK_INK[d.id]};--paper:#fff">${pinta(i)}<h2 class="wide">${d.nombre}</h2><p class="desc">${d.descripcion}</p><ol start="${num + 1}">${d.cartas.map((c) => `<li><span>${++num}</span>${c}</li>`).join("")}</ol></div></section>`;
  });

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Bancamos: propuesta de diseño</title>${FONT_LINK}<style>${BASE_CSS}
@page{size:210mm 297mm;margin:0}
body{font-size:11pt;line-height:1.46}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;padding:19mm 18mm 20mm;break-after:page;background:#fff}
.page:last-child{break-after:auto}
.page>h2{font-size:27pt;max-width:165mm;margin-bottom:4.5mm}
.intro{font-size:12.2pt;line-height:1.45;color:var(--gris);max-width:152mm;margin-bottom:8mm}
h3{font-size:12pt;font-weight:780;margin-bottom:1.2mm;line-height:1.25}
p+p{margin-top:2mm}.mt{margin-top:7mm}.mb{margin-bottom:4mm}
footer{position:absolute;left:18mm;right:18mm;bottom:9mm;display:flex;justify-content:space-between;font-size:8.4pt;color:var(--gris)}
code{font-family:Archivo;font-stretch:88%;font-weight:600;background:#E6F0EC;border-radius:1mm;padding:.2mm 1.1mm;font-size:.95em}
.phone{position:relative;overflow:hidden;flex:none;box-shadow:0 0 0 1.1mm #0A2A21}.phone img{position:absolute;top:0;max-width:none}
.cover{background:radial-gradient(90% 60% at 50% 62%,#1B7D64,#0C4636 55%,#072E24);color:#fff}
.cover h1{font-size:62pt;margin-top:2mm}.cover>p{font-size:15pt;line-height:1.4;max-width:128mm;margin-top:8mm}
.cv{position:absolute}.cv.a{left:25mm;top:125mm;transform:rotate(-5deg)}.cv.b{left:108mm;top:112mm;transform:rotate(4deg)}
.cover .phone{box-shadow:0 0 0 1.4mm #04201A}
.coverfoot{position:absolute;left:0;right:0;bottom:0;height:19mm;padding:0 18mm;background:#04201A;display:flex;justify-content:space-between;align-items:center;font-size:11pt}
.flow{display:grid;grid-template-columns:repeat(4,39mm);justify-content:space-between}.flow h3{margin-top:5mm;display:flex;gap:2mm;align-items:center}
.num{width:5.6mm;height:5.6mm;border-radius:50%;background:var(--banco);display:grid;place-items:center;font-size:9.5pt}
.cols{display:grid}.two{grid-template-columns:1fr 1fr;gap:9mm}.cols.three{grid-template-columns:repeat(3,1fr);gap:7mm}.gap{margin-top:9mm}
.show{display:flex;gap:7mm}.show.mid{justify-content:center;gap:14mm}.show.three{justify-content:space-between;gap:0}.notes h3{margin-top:6mm}.notes h3:first-child{margin-top:0}.wideNotes{flex:1}.show .notes{min-width:0}
.gap+table{margin-top:7mm}table{width:100%;border-collapse:collapse;font-size:10.2pt;line-height:1.38;margin-top:1mm}th{text-align:left;font-weight:700;color:var(--gris);padding:0 3mm 1.6mm 0;border-bottom:.5mm solid var(--tinta)}
td{vertical-align:top;padding:1.9mm 3mm 1.9mm 0;border-bottom:.2mm solid #C5D4CE}td:first-child{font-weight:650}
.sw{display:grid;grid-template-columns:repeat(6,1fr);border-radius:4mm;overflow:hidden;margin-bottom:9mm;border:.3mm solid #C5D4CE}.sw div{height:31mm;padding:3mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:9pt}
.pintas{background:var(--pano);border-radius:4mm;padding:7mm;display:grid;grid-template-columns:repeat(6,1fr);gap:4.5mm}
.nc{--inset:1.6mm;--line:.42mm;--rad:1.4mm;--cut:1.4mm;display:block;position:relative;background:#fff;border-radius:2.6mm;height:35mm}.nc>b{position:absolute;left:3.6mm;right:2mm;top:4.4mm;font-size:9.4pt;line-height:1.15;color:var(--ink)}
.spec{font-size:33pt;margin:1mm 0 3mm}
.dia{width:100%;display:block;margin-bottom:2mm}.dia rect{fill:#E6F0EC}.dia .hot rect{fill:var(--pano)}.dia .hot text{fill:#fff}
.dia text{font-family:Archivo;fill:#0A2A21;text-anchor:middle}.dia .t{font-weight:780;font-size:15px}.dia .s{font-size:12px}.dia .l{font-size:12px;text-anchor:start;font-weight:550}.dia .b{font-weight:750}.dia .m{font-size:12px;font-weight:550;paint-order:stroke;stroke:#fff;stroke-width:4px}
.dia path[d^="M"]{fill:none;stroke:#0A2A21;stroke-width:1.6;marker-end:url(#a)}.dia marker path{fill:#0A2A21!important;stroke:none!important;marker-end:none!important}
.dia path.dash{stroke-dasharray:5 4}.dia path.life{marker-end:none;stroke:#9DB5AC;stroke-width:1;stroke-dasharray:3 4}.dia rect.phase{fill:#FFF3CC}.dia .phase~.m{stroke:none}
.states{display:flex;align-items:center;margin:2.5mm 0 3mm}.states span{border-radius:99px;padding:1.8mm 4.6mm;background:#E6F0EC;font-weight:700;white-space:nowrap}.states i{flex:1;height:.5mm;background:var(--tinta);margin:0 1.5mm}.states .y{background:var(--banco)}.states .r{background:var(--nobanco);color:#fff}.pipe span{padding:1.8mm 3mm;font-size:9pt}
.note{background:#E6F0EC;border-radius:3mm;padding:5mm 6mm;margin-top:7mm}
.todo{list-style:none;counter-reset:t;display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}.todo li{counter-increment:t;padding-left:9mm;position:relative}.todo li:before{content:counter(t);position:absolute;left:0;top:0;width:6mm;height:6mm;border-radius:50%;background:var(--banco);display:grid;place-items:center;font-weight:800;font-size:9.5pt}
.fan{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;background:var(--pano);border-radius:4mm;padding:7mm 9mm;margin-top:7mm}.nc.big{--inset:2.3mm;--line:.5mm;--rad:2.4mm;--cut:2.6mm;height:52mm;border-radius:4mm}.nc.big>b{left:6mm;top:6.5mm;font-size:10.5pt}.nc.big p{position:absolute;left:6mm;right:5mm;top:15mm;font-size:14pt;line-height:1.13;font-weight:800;letter-spacing:-.015em}
.deckpage{background:var(--pano);padding:8mm}.sheet{--inset:4mm;--line:.7mm;--rad:4.5mm;--cut:6mm;position:relative;height:281mm;background:#fff;border-radius:8mm;padding:14mm 13mm 11mm}
.sheet h2{font-size:33pt;color:var(--ink)}.desc{font-size:11.4pt;color:var(--gris);margin:2mm 0 6mm}
.sheet ol{list-style:none;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(25,1fr);grid-auto-flow:column;column-gap:8mm;height:228mm}.sheet li{padding:0 0 0 9mm;position:relative;font-size:10.2pt;line-height:1.22;font-weight:560}.sheet li span{position:absolute;left:0;color:var(--ink);font-weight:800;font-variant-numeric:tabular-nums}
</style></head><body>${cover}${pages.join("")}${cardsIntro}${lists.join("")}</body></html>`;
};
