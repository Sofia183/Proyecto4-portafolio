// Sirve el video vertical en móvil y el horizontal en escritorio.
// Solo se descarga el que se usa.
const videoHero = document.querySelector('.video-presentacion');
if (videoHero) {
  const consultaMovil = window.matchMedia('(max-width: 768px)');
  const seccionHero = videoHero.closest('#presentacion');
  let fuenteActual = null;

  function cargarVideoHero() {
    const fuente = consultaMovil.matches
      ? videoHero.dataset.videoMovil
      : videoHero.dataset.videoEscritorio;

    if (fuente === fuenteActual) return;
    fuenteActual = fuente;

    videoHero.src = fuente;
    videoHero.load();
    // autoplay puede rechazarse si el navegador aún no permite reproducir
    videoHero.play().catch(() => {});
  }

  // Red de seguridad, NO código pendiente: assets/hero-mobile.mp4 ya
  // existe. Esto es para el día en que ese archivo falle, se renombre o no
  // llegue a cargar: en vez de dejar la cabecera en negro, se vuelve al
  // vídeo horizontal completo (sin recortar). Si se quita, un fallo de
  // carga en móvil se vería como un hueco negro y sin pista de por qué.
  videoHero.addEventListener('error', () => {
    if (fuenteActual !== videoHero.dataset.videoMovil) return;
    seccionHero.classList.add('hero-sin-version-movil');
    fuenteActual = videoHero.dataset.videoEscritorio;
    videoHero.src = fuenteActual;
    videoHero.load();
    videoHero.play().catch(() => {});
  });

  cargarVideoHero();
  consultaMovil.addEventListener('change', cargarVideoHero);
}


document.querySelectorAll('a[href^="#"]').forEach(enlace => {
  enlace.addEventListener('click', function (e) {
    e.preventDefault();
    const destino = document.querySelector(this.getAttribute('href'));
    if (destino) {
      destino.scrollIntoView({ behavior: 'smooth' });
    }
  });
});


/* ============================================================
   EL AJÍ DE LA CABECERA: VOLVER AL PRINCIPIO

   Dos cosas al pulsarlo: la página sube con un barrido y el ají se
   tambalea en su sitio. El tambaleo ocurre SIEMPRE, también si ya
   estamos arriba y no hay nada que barrer: así el botón siempre
   responde a la pulsación.

   El barrido se programa a mano y no con behavior:'smooth' del
   navegador. Motivo: la duración de 'smooth' la decide el navegador y
   no se puede tocar desde el código; en Chrome sale tan corta que no
   se lee como un barrido, solo como un salto. Haciéndolo a mano la
   duración es nuestra y se ajusta en las constantes de abajo.

   El viaje tiene tres tramos seguidos: la subida, un rebote y un
   segundo rebote más pequeño. El rebote se consigue pasándose de
   largo... hacia abajo: la página no puede subir por encima de 0, así
   que al tocar el techo baja unos píxeles y vuelve, como una pelota
   que rebota contra el suelo.
   ============================================================ */
const botonInicio = document.querySelector('.boton-inicio');

if (botonInicio) {
  // Quien haya pedido menos movimiento en su sistema sube de golpe y sin
  // tambaleo. El CSS apaga la animación por su lado; esto apaga el barrido.
  const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Velocidad de la subida ----
     La duración se reparte según la distancia: desde el final de la
     página tarda lo máximo, desde cerca de arriba tarda menos, porque
     un trayecto corto a duración fija se vería lentísimo.
     Fórmula: distancia x MS_POR_PIXEL, recortada entre el mínimo y el
     máximo. Bajar estos números = subida más rápida. */
  const BARRIDO_MAS_LARGO = 800; // ms, techo de duración
  const BARRIDO_MAS_CORTO = 380; // ms, suelo de duración
  const MS_POR_PIXEL = 0.35;     // a 2000px de scroll pide 700ms

  /* ---- El rebote del final ----
     Cuánto baja la página al tocar el techo y cuánto tarda en ir y
     volver. El segundo rebote sale de estos mismos números, más
     pequeño y más corto, que es lo que hace que parezca que se apaga
     en vez de repetirse igual. */
  const REBOTE_ALTURA = 26;    // px que cede la página al llegar arriba
  const REBOTE_DURACION = 150; // ms que tarda en bajar y volver

  // Guarda el fotograma pedido para poder cancelarlo. null = no hay
  // barrido en marcha.
  let fotogramaBarrido = null;

  /* Corta el barrido y se desengancha de los avisos de rueda y dedo.
     Se llama al terminar, y también si la persona mueve el scroll a
     media subida: un scroll programado que ignora a quien lo está
     usando se siente secuestrado. behavior:'smooth' hacía esto solo,
     así que al programarlo a mano hay que devolverlo a mano. */
  const pararBarrido = () => {
    if (fotogramaBarrido === null) return;
    cancelAnimationFrame(fotogramaBarrido);
    fotogramaBarrido = null;
    window.removeEventListener('wheel', pararBarrido);
    window.removeEventListener('touchstart', pararBarrido);
  };

  const barrerArriba = () => {
    pararBarrido(); // si se pulsa dos veces, manda la última

    const desde = window.scrollY;
    if (desde === 0) return; // ya está arriba: no hay nada que barrer

    const duracionSubida = Math.min(
      BARRIDO_MAS_LARGO,
      Math.max(BARRIDO_MAS_CORTO, desde * MS_POR_PIXEL)
    );

    /* El rebote no puede ser más grande que el propio viaje: si alguien
       pulsa el ají estando a 30px del principio, un rebote de 26px
       sería casi todo el recorrido y parecería un tirón. Por eso se
       limita a un tercio de la distancia recorrida. */
    const altura1 = Math.min(REBOTE_ALTURA, desde / 3);
    const altura2 = altura1 / 3.2;      // el segundo, mucho más corto
    const duracion2 = REBOTE_DURACION * 0.66;

    // Los tres tramos, uno detrás de otro, en milisegundos.
    const finSubida = duracionSubida;
    const finRebote1 = finSubida + REBOTE_DURACION;
    const finRebote2 = finRebote1 + duracion2;

    const salida = performance.now();

    window.addEventListener('wheel', pararBarrido, { passive: true });
    window.addEventListener('touchstart', pararBarrido, { passive: true });

    const paso = ahora => {
      const transcurrido = ahora - salida;
      let posicion;

      if (transcurrido < finSubida) {
        const avance = transcurrido / duracionSubida;

        /* Suavizado de la subida. Arranca despacio y va acelerando
           hasta llegar arriba a toda velocidad.
           Ojo con esto: la versión anterior frenaba al final, y frenar
           es justo lo contrario de rebotar. Algo que se detiene solo
           no puede dar un bote. Así que el frenado se ha quitado y lo
           que para la página ahora es el propio rebote. */
        const suave = 1 - Math.cos((avance * Math.PI) / 2);
        posicion = desde * (1 - suave);

      } else if (transcurrido < finRebote1) {
        /* Primer rebote. Math.sin recorre de 0 a 1 y vuelve a 0 cuando
           su argumento va de 0 a PI, o sea exactamente un ida y vuelta
           suave: baja hasta "altura1" y regresa al techo. */
        const u = (transcurrido - finSubida) / REBOTE_DURACION;
        posicion = altura1 * Math.sin(u * Math.PI);

      } else if (transcurrido < finRebote2) {
        // Segundo rebote, el mismo gesto en pequeño.
        const u = (transcurrido - finRebote1) / duracion2;
        posicion = altura2 * Math.sin(u * Math.PI);

      } else {
        posicion = 0; // aterrizaje limpio en el píxel 0
      }

      window.scrollTo(0, posicion);

      if (transcurrido < finRebote2) {
        fotogramaBarrido = requestAnimationFrame(paso);
      } else {
        pararBarrido();
      }
    };

    fotogramaBarrido = requestAnimationFrame(paso);
  };

  /* ============================================================
     EL TAMBALEO QUE SE REPITE SOLO

     Para que se entienda de un vistazo para qué sirve el ají, se
     tambalea por su cuenta cada 5 segundos: es la pista de que ahí
     hay una acción esperando.

     Dos condiciones, las dos necesarias:
       - que la página se haya movido alguna vez (el primer scroll es
         el interruptor que pone el reloj en marcha),
       - y que en ese momento no se esté arriba del todo.

     Estando arriba el botón no tiene nada que hacer, así que se
     calla: un icono moviéndose sin motivo es ruido, no una pista.
     Ahí solo se tambalea si se le hace clic o se le pulsa.
     ============================================================ */
  const CADA_CUANTO_TAMBALEA = 5000; // ms entre tambaleos automáticos

  // Guarda el reloj para poder reiniciarlo. null = todavía no arrancó.
  let relojTambaleo = null;

  /* Dispara un tambaleo. Si se pide dos veces seguidas, volver a poner
     una clase que YA está puesta no reinicia nada: el navegador no ve
     ningún cambio. Hay que quitarla, forzarle a recalcular el diseño
     leyendo offsetWidth, y entonces volver a ponerla. */
  const tambalear = () => {
    botonInicio.classList.remove('tambaleando');
    void botonInicio.offsetWidth;
    botonInicio.classList.add('tambaleando');
  };

  /* El tambaleo automático, que a diferencia del del clic se calla
     cuando la página está arriba.
     El reloj no se detiene: sigue latiendo cada 5 segundos y lo que
     hace es saltarse los latidos mientras se está arriba. Así, en
     cuanto se vuelve a bajar, el ají retoma el aviso sin tener que
     rearrancar nada.
     Se compara con < 1 y no con === 0 porque con ciertos niveles de
     zoom el navegador deja posiciones con decimales (0,4px) y un
     === 0 nunca se cumpliría. */
  const tambalearSiProcede = () => {
    if (window.scrollY < 1) return;
    tambalear();
  };

  const arrancarRelojTambaleo = () => {
    // Quien pidió menos movimiento no recibe tambaleos automáticos.
    if (relojTambaleo !== null || menosMovimiento.matches) return;
    relojTambaleo = setInterval(tambalearSiProcede, CADA_CUANTO_TAMBALEA);
  };

  /* El primer scroll es el que pone el reloj en marcha. once:true lo
     desengancha solo en cuanto llega, así no queda un oyente de scroll
     ejecutándose en cada rueda durante el resto de la visita. */
  window.addEventListener('scroll', arrancarRelojTambaleo, {
    passive: true,
    once: true
  });

  botonInicio.addEventListener('click', () => {
    /* Con el movimiento reducido no hay barrido ni tambaleo: sube de
       golpe. Y no se pone la clase, porque el CSS la deja en
       animation:none, no salta ningún 'animationend' y se quedaría
       pegada para siempre. */
    if (menosMovimiento.matches) {
      window.scrollTo(0, 0);
      return;
    }

    barrerArriba();
    tambalear();

    /* Si el reloj estaba a punto de dispararse, se pone a cero: así no
       se encadena un tambaleo automático justo detrás del de la
       pulsación, que se vería como un tirón doble. La cuenta de los 5
       segundos empieza de nuevo desde este clic. */
    if (relojTambaleo !== null) {
      clearInterval(relojTambaleo);
      relojTambaleo = setInterval(tambalearSiProcede, CADA_CUANTO_TAMBALEA);
    }
  });

  // La animación va en la imagen de dentro, pero el evento sube hasta el
  // botón, así que se puede escuchar aquí.
  botonInicio.addEventListener('animationend', () => {
    botonInicio.classList.remove('tambaleando');
  });
}


const toggleBtn = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.cabecera-menu');
/* Ya no se busca ningún ".close-menu": el botón de cerrar dejó de
   existir como elemento aparte. Abre y cierra el mismo botón de la
   hamburguesa, que al abrirse cambia las tres barras por cerrar.webp.
   Importante: antes la condición de abajo exigía que ese botón
   existiera, así que al quitarlo del HTML se habría quedado el menú
   entero sin funcionar. */
if (toggleBtn && navLinks) {

  /* Congelar la página de detrás mientras el menú está abierto.
     Al pasar el <body> a position:fixed el navegador lo suelta arriba
     del todo, así que primero se apunta por dónde iba y se compensa
     con un "top" negativo del mismo valor. Al cerrar se deshace y se
     devuelve a esa posición exacta: el usuario no nota el truco. */
  let posicionGuardada = 0;

  const cabecera = document.querySelector('header');

  const congelarFondo = () => {
    posicionGuardada = window.scrollY;

    /* Reservar el hueco que deja la cabecera al abrirse el menú.
       El CSS la pasa de sticky a fixed mientras el menú está abierto
       (lo necesita para que la X de cerrar siga alcanzable). Al pasar a
       fixed sale del flujo y deja de ocupar su altura, así que TODO lo
       de debajo subía de golpe esos píxeles. No se veía antes porque el
       menú tapaba el fondo; se nota desde que el panel es
       semitransparente. Este padding devuelve ese hueco.
       Se mide en vivo con offsetHeight y no se escribe el número a mano
       porque la cabecera no mide lo mismo en móvil que en escritorio.
       Se mide ANTES de poner la clase, mientras sigue ocupando su sitio
       en el flujo. */
    const altoCabecera = cabecera ? cabecera.offsetHeight : 0;

    document.body.style.top = (-posicionGuardada) + 'px';
    document.body.classList.add('menu-abierto');

    /* Y el padding se pone DESPUÉS y solo si la cabecera ha pasado de
       verdad a fixed. Las reglas de "menu-abierto" viven dentro de la
       media query del móvil (max-width: 768px), así que en escritorio no
       se aplican y la cabecera sigue en su sitio: allí este padding no
       compensaría nada, solo empujaría la página 74px hacia abajo.
       Preguntarle al navegador qué ha pasado de verdad es más seguro que
       repetir ese 768px aquí, que quedaría desparejado el día que se
       cambie el punto de corte. */
    if (cabecera && getComputedStyle(cabecera).position === 'fixed') {
      document.body.style.paddingTop = altoCabecera + 'px';
    }
  };

  const descongelarFondo = () => {
    document.body.classList.remove('menu-abierto');
    document.body.style.top = '';
    document.body.style.paddingTop = '';
    window.scrollTo(0, posicionGuardada);
  };

  /* aria-expanded es lo único que le dice a un lector de pantalla si el
     menú está abierto o cerrado. La clase "nav-open" no sirve para eso:
     las clases de CSS no las anuncia nadie, solo mueven píxeles.
     Va en las dos funciones de abajo y no en el listener del click para
     que no se pueda abrir el menú por otro camino y dejar el atributo
     desparejado: quien abre, lo pone; quien cierra, lo quita.
     Se escribe como texto ("true" / "false") porque es un atributo de
     HTML. Un booleano de JavaScript acabaría convertido en esa misma
     cadena, pero dejarlo explícito evita la duda al leerlo. */
  const abrirMenu = () => {
    navLinks.classList.add('nav-open');
    toggleBtn.setAttribute('aria-expanded', 'true');
    congelarFondo();
  };

  const cerrarMenu = () => {
    navLinks.classList.remove('nav-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    descongelarFondo();
  };

  toggleBtn.addEventListener('click', () => {
    if (navLinks.classList.contains('nav-open')) {
      cerrarMenu();
    } else {
      abrirMenu();
    }
  });


  /* ---- La rueda del menú ----------------------------------------
     El CSS ya deja las tres opciones encogidas y en gris, y la que
     lleve la clase "centro" a tamaño completo y a color. Lo que falta
     es decidir CUÁL está en el centro, y eso cambia al deslizar, así
     que no lo puede saber una hoja de estilos.

     Tres cosas hace este bloque:
       1. Calcular el hueco de arriba y abajo de la rueda.
       2. Marcar la opción centrada mientras se desliza.
       3. Al tocar una opción lateral, traerla al centro en vez de
          entrar en ella.
     ---------------------------------------------------------------- */
  const rueda = document.querySelector('.nav-links');
  const opciones = rueda ? [...rueda.querySelectorAll('li')] : [];

  if (rueda && opciones.length) {

    /* 1. El hueco. Para que la PRIMERA opción pueda llegar al centro
          de la pantalla hace falta vacío por encima de ella, y lo
          mismo por debajo de la última. Ese vacío mide media rueda
          menos medio botón.
          Se calcula aquí y no en el CSS porque depende del alto de las
          imágenes, que cambia si se rehacen. Al medirlo en caliente,
          funciona con el tamaño que tengan. */
    const colocarHuecos = () => {
      const hueco = Math.max(0, (rueda.clientHeight - opciones[0].offsetHeight) / 2);
      rueda.style.paddingTop = hueco + 'px';
      rueda.style.paddingBottom = hueco + 'px';
    };

    /* 2. Quién está en el centro. Se compara el centro de cada opción
          con el centro de la rueda y gana la más cercana. Con tres
          elementos esto es instantáneo.

          requestAnimationFrame evita hacer la cuenta en cada uno de
          los cientos de avisos que dispara un dedo deslizando: se
          hace una vez por fotograma, que es lo que el ojo puede ver. */
    let pendiente = false;
    const marcarCentro = () => {
      const medio = rueda.getBoundingClientRect().top + rueda.clientHeight / 2;
      let elegida = null;
      let menorDistancia = Infinity;
      opciones.forEach(op => {
        const caja = op.getBoundingClientRect();
        const distancia = Math.abs(caja.top + caja.height / 2 - medio);
        if (distancia < menorDistancia) {
          menorDistancia = distancia;
          elegida = op;
        }
      });
      opciones.forEach(op => op.classList.toggle('centro', op === elegida));
      pendiente = false;
    };

    rueda.addEventListener('scroll', () => {
      if (!pendiente) {
        pendiente = true;
        requestAnimationFrame(marcarCentro);
      }
    });

    /* 3. Tocar una opción lateral la trae al centro; no entra en ella.
          Es lo que hace la rueda de la hora del teléfono: primero
          eliges, luego confirmas.

          El "true" del final es lo importante: pone este manejador en
          fase de CAPTURA, o sea, el primero de todos.
          Hace falta porque al principio del archivo hay un manejador
          general para TODOS los enlaces que empiezan por "#": corta el
          salto del navegador y hace el desplazamiento suave él mismo.
          Está registrado antes que este, así que en fase normal se
          adelantaría, y rompía las dos cosas a la vez:
            - al tocar una opción lateral, movía la página del fondo;
            - al tocar la centrada, se desplazaba con el <body> todavía
              congelado, así que el movimiento se perdía y la página se
              quedaba donde estaba.
          En captura mandamos nosotros primero y queda resuelto. */
    opciones.forEach(op => {
      op.addEventListener('click', ev => {
        if (!op.classList.contains('centro')) {
          /* Opción lateral: el toque solo sirve para traerla al
             centro. stopPropagation evita que el manejador general la
             confunda con una navegación de verdad. */
          ev.preventDefault();
          ev.stopPropagation();
          op.scrollIntoView({ block: 'center', behavior: 'smooth' });
          return;
        }
        /* Opción elegida: se descongela el fondo AHORA, antes de que
           el manejador general haga su desplazamiento. Después ya se
           le deja seguir su curso. */
        cerrarMenu();
      }, true);
    });

    /* Al abrir el menú hay que recolocar: mientras estaba cerrado el
       panel medía 0 de alto y los huecos habrían salido a cero. */
    const prepararRueda = () => {
      colocarHuecos();
      marcarCentro();
    };
    toggleBtn.addEventListener('click', () => {
      if (navLinks.classList.contains('nav-open')) prepararRueda();
    });
    window.addEventListener('resize', prepararRueda);
    prepararRueda();
  }
}



/* ============================================================
   FLECHAS DEL CARRUSEL DE PROYECTOS

   Las tres búsquedas van FUERA del if a propósito: la condición las
   tiene que leer, y una const no se puede usar antes de declararla.

   El if es la guarda, igual que el resto del archivo: if (videoHero),
   if (toggleBtn && navLinks), if (seccionHire && hayRaton),
   if (terminosWiki.length).

   Para qué sirve: si algún día se quitan las flechas del HTML,
   querySelector devuelve null, la condición falla y el bloque entero se
   salta en silencio. Sin la guarda, leftArrow.addEventListener lanzaría
   "Cannot read properties of null", y un error ahí DETIENE todo el
   JavaScript que viene después: el cursor animado de "hire me" y las
   tarjetas wiki de "About me" dejarían de funcionar, sin que nada en la
   página indique el motivo.

   Se comprueban los tres y no solo las flechas porque scrollBy se llama
   sobre carousel: sin él, el clic fallaría igual.

   No comprueba nada más: que las flechas estén ocultas en móvil
   (display: none) no las borra del HTML, así que querySelector las sigue
   encontrando y la guarda no estorba ahí.
   ============================================================ */
const carousel = document.querySelector('.carousel');
const leftArrow = document.querySelector('.arrow.left');
const rightArrow = document.querySelector('.arrow.right');

if (carousel && leftArrow && rightArrow) {

  // Distancia real entre el borde de una tarjeta y el de la siguiente.
  // Se mide en vivo en vez de calcularla como offsetWidth/3 porque las
  // tarjetas van escaladas: a 1440px de ventana el paso real es 428px y el
  // calculado 402px, o sea 27px de desfase en CADA clic. Antes no se
  // notaba porque el scroll-snap lo recolocaba; ahora el snap está
  // desactivado en escritorio y el paso tiene que ser exacto.
  function getScrollAmount() {
    const tarjetas = carousel.querySelectorAll('.proyecto-card');
    if (tarjetas.length < 2) return carousel.clientWidth;
    return tarjetas[1].getBoundingClientRect().left
         - tarjetas[0].getBoundingClientRect().left;
  }

  leftArrow.addEventListener('click', () => {
    carousel.scrollBy({
      left: -getScrollAmount(),
      behavior: 'smooth'
    });
  });

  rightArrow.addEventListener('click', () => {
    carousel.scrollBy({
      left: getScrollAmount(),
      behavior: 'smooth'
    });
  });
}

/* ============================================================
   CURSOR ANIMADO DE LA SECCIÓN "HIRE ME"

   El cursor de CSS (cursor: url(...)) solo admite una imagen fija: ni
   siquiera un GIF se anima, el navegador se queda con el primer fotograma.
   Para que el dedo se mueva hay que ocultar el cursor real y dibujar uno
   falso, que al ser un elemento normal del DOM sí se puede animar.

   Se construye desde JavaScript a propósito: si el JS no carga, el CSS
   deja el cursor estático de siempre y no se queda nadie sin puntero.
   ============================================================ */
const seccionHire = document.querySelector('.contenedor-hire');
// (pointer: fine) = hay ratón de verdad. En pantallas táctiles no hay
// cursor que sustituir, así que ahí no se monta nada.
const hayRaton = window.matchMedia('(pointer: fine)').matches;

if (seccionHire && hayRaton) {
  const cursorFalso = document.createElement('div');
  cursorFalso.className = 'cursor-mano';
  // aria-hidden: es pura decoración, un lector de pantalla no debe leerlo
  cursorFalso.setAttribute('aria-hidden', 'true');

  const manoImg = document.createElement('img');
  manoImg.src = './assets/pointer.webp';
  manoImg.alt = '';
  cursorFalso.appendChild(manoImg);
  document.body.appendChild(cursorFalso);

  // Avisa al CSS de que ya puede ocultar el cursor real: hasta este punto
  // seguía estando el de respaldo.
  seccionHire.classList.add('con-cursor-propio');

  // Punto caliente: el píxel de la imagen que hace de "punta". Son los
  // mismos 21 y 6 que usaba el cursor de CSS, convertidos a proporción
  // para que sigan cuadrando si se cambia el tamaño en el CSS.
  const PUNTA_X = 21 / 128;
  const PUNTA_Y = 6 / 128;

  let pendiente = null;

  /* Se llama colocarCursor, y no "colocar" a secas, porque tiene una
     hermana en el bloque de las tarjetas wiki, más abajo: colocarTarjeta.

     Las dos se llamaron "colocar" durante un tiempo y no chocaban solo
     porque cada una vive dentro de su propio bloque { } y los listeners
     de cada bloque usaban la suya. Era frágil: bastaba con sacar
     cualquiera de las dos al nivel principal del archivo para que una
     sustituyera a la otra, y la perdida dejaría de ejecutarse SIN ningún
     error en consola (solo algo que no se mueve, imposible de encontrar
     a ojo). Con nombres distintos ya da igual dónde acabe cada una. */
  function colocarCursor(e) {
    // requestAnimationFrame: agrupa los movimientos y los pinta una vez
    // por fotograma, en lugar de recalcular en cada evento del ratón.
    if (pendiente) cancelAnimationFrame(pendiente);
    pendiente = requestAnimationFrame(() => {
      const lado = cursorFalso.offsetWidth;
      const x = e.clientX - lado * PUNTA_X;
      const y = e.clientY - lado * PUNTA_Y;
      // translate3d en vez de left/top: el navegador lo resuelve en la
      // tarjeta gráfica y el movimiento va mucho más suave.
      cursorFalso.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  }

  seccionHire.addEventListener('mouseenter', () => {
    cursorFalso.classList.add('visible');
  });

  seccionHire.addEventListener('mousemove', colocarCursor);

  seccionHire.addEventListener('mouseleave', () => {
    cursorFalso.classList.remove('visible');
  });
}


/* ============================================================
   VISTAS PREVIAS DE LOS TÉRMINOS, AL ESTILO DE WIKIPEDIA

   Se crea UNA sola tarjeta y se reutiliza para todos los términos: el
   texto se saca del atributo data-info del término que se esté señalando.
   Crear una tarjeta por término llenaría el DOM de elementos ocultos.
   ============================================================ */
const terminosWiki = document.querySelectorAll('.termino-wiki');

if (terminosWiki.length) {
  const tarjeta = document.createElement('div');
  tarjeta.className = 'tarjeta-wiki';
  tarjeta.setAttribute('role', 'tooltip');
  tarjeta.id = 'tarjeta-wiki';
  const parrafo = document.createElement('p');
  tarjeta.appendChild(parrafo);

  /* Botón de cerrar, el mismo cerrar.webp del menú hamburguesa.
     Solo se ve en móvil: el CSS lo tiene en display:none y únicamente
     lo enciende dentro de la media query. En escritorio no hace falta,
     porque allí la tarjeta se cierra sola al apartar el ratón; en una
     pantalla táctil no existe "apartar el ratón" y sin una X visible
     no se sabe cómo cerrarla.

     Se crea una sola vez, como la tarjeta. */
  const botonCerrar = document.createElement('button');
  botonCerrar.type = 'button';
  botonCerrar.className = 'cerrar-wiki';
  botonCerrar.setAttribute('aria-label', 'Close');
  const iconoCerrarWiki = document.createElement('img');
  iconoCerrarWiki.src = './assets/cerrar.webp';
  iconoCerrarWiki.alt = '';
  botonCerrar.appendChild(iconoCerrarWiki);
  tarjeta.appendChild(botonCerrar);

  document.body.appendChild(tarjeta);

  /* La imagen de referencia, también una sola, con el src cambiante. No
     entra en el DOM todavía: solo la reciben las tarjetas cuyo término
     trae data-imagen. Varios no lo llevan a propósito y salen sin imagen.

     alt vacío a propósito: la imagen ilustra lo que el texto de al lado ya
     cuenta. Un alt que repitiera el concepto haría que un lector de
     pantalla dijera lo mismo dos veces. */
  const imagen = document.createElement('img');
  imagen.className = 'tarjeta-wiki-img';
  imagen.alt = '';
  /* Aquí NO se le ponen los atributos width y height.
     Los tenía, pero con el alto libre estorban: el navegador deduce la
     proporción de esos dos números y reservaría un cuadrado hasta que el
     archivo cargara, que es justo lo que ya no queremos. El ancho lo pone
     el CSS y el alto lo decide la propia imagen. */
  /* Si el archivo no existe o no carga, la imagen se quita y la tarjeta se
     queda como estaba antes, solo con texto. Sin esto saldría el icono de
     imagen rota. */
  imagen.addEventListener('error', () => imagen.remove());

  const RETARDO = 300;   // ms antes de aparecer, para no saltar al pasar de largo
  const SEPARACION = 10; // hueco entre la palabra y la tarjeta
  // Margen para llevar el ratón desde la palabra hasta la tarjeta sin que se
  // cierre por el camino. Solo hace falta en las tarjetas que llevan enlace.
  const GRACIA = 250;
  let temporizador = null;
  let temporizadorCierre = null;
  let terminoActivo = null;
  let enlaceTarjeta = null;

  /* Hermana de colocarCursor, en el bloque del cursor de "hire me".
     Allí está explicado por qué las dos llevan nombre propio. */
  function colocarTarjeta(termino) {
    const r = termino.getBoundingClientRect();
    // scrollX/scrollY convierten coordenadas de ventana a coordenadas de
    // página, que es lo que necesita un elemento 'absolute' colgado de body.
    const anchoTarjeta = tarjeta.offsetWidth;
    const altoTarjeta = tarjeta.offsetHeight;

    // Horizontal: alineada al inicio de la palabra, pero sin salirse por
    // la derecha ni por la izquierda de la ventana.
    let x = r.left + window.scrollX;
    const limiteDerecho = window.scrollX + document.documentElement.clientWidth - anchoTarjeta - 16;
    if (x > limiteDerecho) x = limiteDerecho;
    if (x < window.scrollX + 16) x = window.scrollX + 16;

    // Vertical: debajo de la palabra; si no cabe, encima.
    let y = r.bottom + window.scrollY + SEPARACION;
    const espacioDebajo = window.innerHeight - r.bottom;
    if (espacioDebajo < altoTarjeta + SEPARACION) {
      y = r.top + window.scrollY - altoTarjeta - SEPARACION;
    }

    tarjeta.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  /* Vacía la tarjeta y la vuelve a rellenar con el texto del término.

     Si el término trae data-enlace, el trozo de texto que indique
     data-enlace-texto deja de ser texto plano y se convierte en un enlace
     de verdad. Se busca el trozo dentro de data-info en lugar de partir el
     texto en dos atributos: así el texto se lee entero y seguido en el HTML
     y la puntuación de alrededor no se pierde. */
  function rellenar(termino) {
    const texto = termino.dataset.info || '';
    const destino = termino.dataset.enlace;
    const textoEnlace = termino.dataset.enlaceTexto;

    parrafo.textContent = '';
    enlaceTarjeta = null;

    // La imagen: entra si el término trae data-imagen, y se va si no.
    // append y no prepend para que quede DESPUÉS del párrafo, es decir, a
    // la derecha, que es el orden en el que la coloca el flex de la tarjeta.
    const rutaImagen = termino.dataset.imagen;
    if (rutaImagen) {
      imagen.src = rutaImagen;
      if (!imagen.isConnected) tarjeta.append(imagen);
    } else {
      imagen.remove();
    }

    const corte = destino && textoEnlace ? texto.indexOf(textoEnlace) : -1;

    if (corte === -1) {
      parrafo.textContent = texto;
      // Sin enlace, la tarjeta vuelve a ser "intangible" al ratón.
      tarjeta.classList.remove('interactiva');
      return;
    }

    parrafo.append(texto.slice(0, corte));
    const enlace = document.createElement('a');
    enlace.href = destino;
    enlace.textContent = textoEnlace;
    // Si el ratón sale del enlace hacia fuera, la tarjeta se cierra como
    // cualquier otra; el margen de gracia evita que se cierre de golpe.
    enlace.addEventListener('blur', ocultarConGracia);
    parrafo.append(enlace, texto.slice(corte + textoEnlace.length));

    enlaceTarjeta = enlace;
    // Con enlace dentro, la tarjeta TIENE que recibir clics.
    tarjeta.classList.add('interactiva');
  }

  function mostrar(termino) {
    clearTimeout(temporizadorCierre);
    terminoActivo = termino;
    rellenar(termino);
    termino.setAttribute('aria-describedby', 'tarjeta-wiki');
    // Se coloca con la tarjeta ya medible (visibility oculta aún no da
    // medidas fiables), por eso primero se hace visible y luego se sitúa.
    tarjeta.classList.add('visible');
    colocarTarjeta(termino);
  }

  /* Cancela una tarjeta que está programada para abrirse pero todavía no
     se ha abierto.

     Está separada de ocultar() A PROPÓSITO, y aquí estaba el fallo: antes
     ocultar() cancelaba la apertura pendiente siempre. Pero ocultar()
     también se ejecuta con retraso, 250ms después de salir de una tarjeta
     con enlace, y para entonces el ratón puede estar ya sobre OTRA
     palabra. Esa nueva apertura no es asunto de ese cierre: cancelarla
     dejaba la pantalla sin ninguna tarjeta.
     Se reproducía pasando de "dark mode only" a cualquier otra palabra. */
  function cancelarApertura() {
    clearTimeout(temporizador);
  }

  function ocultar() {
    clearTimeout(temporizadorCierre);
    tarjeta.classList.remove('visible');
    if (terminoActivo) {
      terminoActivo.removeAttribute('aria-describedby');
      terminoActivo = null;
    }
  }

  /* Cierre con margen. En una tarjeta normal no hay nada que alcanzar, así
     que se cierra al instante. En una con enlace hay que dar tiempo a cruzar
     el hueco de 10px que la separa de la palabra: si el ratón llega a la
     tarjeta, su mouseenter cancela este cierre. */
  function ocultarConGracia() {
    // Salir de la palabra sí anula su propia apertura pendiente: si has
    // pasado por encima de refilón, la tarjeta no debe llegar a abrirse.
    // Esto es inmediato, así que aquí no hay ambigüedad posible.
    cancelarApertura();

    if (!tarjeta.classList.contains('interactiva')) {
      ocultar();
      return;
    }
    clearTimeout(temporizadorCierre);
    temporizadorCierre = setTimeout(ocultar, GRACIA);
  }

  tarjeta.addEventListener('mouseenter', () => clearTimeout(temporizadorCierre));
  tarjeta.addEventListener('mouseleave', ocultar);

  /* La X cierra la tarjeta. stopPropagation evita que el toque siga
     subiendo hasta el documento y lo interprete otro manejador. */
  botonCerrar.addEventListener('click', e => {
    e.stopPropagation();
    cancelarApertura();
    ocultar();
  });

  terminosWiki.forEach(termino => {
    termino.addEventListener('mouseenter', () => {
      cancelarApertura();
      temporizador = setTimeout(() => mostrar(termino), RETARDO);
    });

    termino.addEventListener('mouseleave', ocultarConGracia);

    // El teclado no espera: al tabular hasta el término se ve al momento.
    termino.addEventListener('focus', () => mostrar(termino));
    termino.addEventListener('blur', ocultarConGracia);

    // La tarjeta vive al final del <body>, así que el tabulador NO entra en
    // ella de forma natural: saltaría al siguiente término y el enlace
    // quedaría fuera del alcance de quien no usa ratón. Aquí se desvía el
    // Tab a mano cuando la tarjeta abierta tiene enlace.
    termino.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || e.shiftKey) return;
      if (terminoActivo !== termino || !enlaceTarjeta) return;
      e.preventDefault();
      clearTimeout(temporizadorCierre);
      enlaceTarjeta.focus();
    });

    // En pantallas táctiles no existe el "pasar el cursor", así que el
    // toque abre y cierra la tarjeta.
    termino.addEventListener('click', e => {
      e.preventDefault();
      if (terminoActivo === termino) ocultar();
      else { cancelarApertura(); mostrar(termino); }
    });
  });

  // Escape cierra la tarjeta abierta Y anula la que estuviera a punto de
  // abrirse: si no, volvería a aparecer sola 300ms después.
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { cancelarApertura(); ocultar(); }
  });

  // Al hacer scroll o cambiar el tamaño, la palabra se mueve: o se
  // recoloca la tarjeta o se cierra. Cerrar es menos mareante.
  window.addEventListener('scroll', () => { cancelarApertura(); if (terminoActivo) ocultar(); }, { passive: true });
  window.addEventListener('resize', () => { cancelarApertura(); if (terminoActivo) ocultar(); });
}


/* ============================================================
   ENFOQUE POR SECCIONES AL HACER SCROLL

   Cada sección de contenido está nítida mientras es la que se está
   leyendo, y se desenfoca ENTERA cuando el scroll se va de ella. El
   vídeo de cabecera y el pie de página no entran en el juego: no llevan
   la clase .enfocable y se ven siempre nítidos.

   Por qué esto SÍ es JavaScript, al revés que la cinta de logos:
   el CSS sabe dónde está un elemento en la pantalla, pero no sabe
   responder a "¿esta sección sigue siendo la que toca leer?". Eso es una
   relación entre la sección y la ventana que cambia con el scroll, y en
   CSS no hay forma de preguntarlo. (La primera versión lo intentó con un
   cristal fijo y el problema fue justo ese: desenfocaba por altura de
   pantalla, así que partía las secciones por la mitad.)

   Y no se escucha el evento scroll a propósito. Un listener de scroll se
   dispara decenas de veces por segundo y hay que medir a mano en cada
   una. IntersectionObserver se lo encarga al navegador, que ya sabe dónde
   está todo, y solo avisa en el momento exacto en que una sección entra o
   sale de la franja. Para una web entera son cuatro avisos por recorrido.
   ============================================================ */
{
  const secciones = document.querySelectorAll('.enfocable');

  // 'IntersectionObserver' in window: los navegadores que no lo tengan se
  // quedan sin efecto y con la web entera nítida, que es el fallo bueno.
  if (secciones.length && 'IntersectionObserver' in window) {

    // Esta clase es la que enciende el desenfoque desde el CSS. Va aquí y
    // no escrita en el HTML a propósito: si este archivo se rompiera en
    // una línea anterior, la clase no llega y la web se queda legible.
    document.body.classList.add('hay-enfoque');

    let primerAviso = true;

    const observador = new IntersectionObserver(entradas => {
      entradas.forEach(entrada => {
        entrada.target.classList.toggle('en-foco', entrada.isIntersecting);
      });

      // La transición se enciende DESPUÉS del primer reparto de nítidos y
      // borrosos. Si estuviera desde el principio, al cargar la página se
      // vería una ola de desenfoque barriendo las secciones de arriba
      // abajo. requestAnimationFrame espera al siguiente repintado, que es
      // lo mínimo para que el primer estado ya esté dibujado.
      if (primerAviso) {
        primerAviso = false;
        requestAnimationFrame(() => {
          document.body.classList.add('enfoque-suave');
        });
      }
    }, {
      /* rootMargin recorta la zona que se vigila. En negativo la encoge:
         -30% por arriba y -30% por abajo dejan una franja de lectura del
         40% central de la ventana.

         La clave está en que basta con TOCAR esa franja, aunque sea por un
         píxel, para estar en foco. Por eso una sección más alta que la
         pantalla (About me) se ve nítida entera durante todo su recorrido,
         y la caja de My Projects no se desenfoca a medio leer: mientras
         asome por la franja, está nítida del todo.

         threshold 0 = avísame en cuanto se toquen, sin pedir un mínimo de
         superficie compartida. */
      rootMargin: '-30% 0px -30% 0px',
      threshold: 0
    });

    secciones.forEach(seccion => observador.observe(seccion));
  }
}
