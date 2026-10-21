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

  // Si el video móvil todavía no existe, usamos el horizontal completo
  // (sin recortar) en lugar de dejar el hero en negro.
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

    const navLinks = document.querySelector('.nav-links');
    if (navLinks) {
      navLinks.classList.remove('nav-open');
    }
  });
});


const toggleBtn = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.cabecera-menu');
const closeBtn = document.querySelector('.close-menu');
if (toggleBtn && navLinks && closeBtn) {
  toggleBtn.addEventListener('click', () => {
    navLinks.classList.toggle('nav-open');
  });
  closeBtn.addEventListener('click', () => {
    navLinks.classList.remove('nav-open');
  });
  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('nav-open');
    });
  });
}



  const carousel = document.querySelector('.carousel');
  const leftArrow = document.querySelector('.arrow.left');
  const rightArrow = document.querySelector('.arrow.right');

  // Distancia real entre el borde de una tarjeta y el de la siguiente.
  // Se mide en vivo en vez de calcularla como offsetWidth/3 porque las
  // tarjetas van escaladas: el paso real es de 427px y el calculado era de
  // 402px, así que el carrusel se descuadraba 25px en cada clic. Antes no
  // se notaba porque el scroll-snap lo recolocaba; ahora el snap está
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

    const botonesAsunto = document.querySelectorAll('.btn-asunto');
  const inputAsunto = document.getElementById('asunto-input');

  botonesAsunto.forEach(boton => {
    boton.addEventListener('click', () => {
      inputAsunto.value = boton.getAttribute('data-asunto');

      // Marcar visualmente el botón seleccionado
      botonesAsunto.forEach(b => b.classList.remove('activo'));
      boton.classList.add('activo');
    });
  });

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
  manoImg.src = './assets/cursor.png';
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

  function colocar(e) {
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

  seccionHire.addEventListener('mousemove', colocar);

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
  document.body.appendChild(tarjeta);

  /* La imagen de referencia. Se crea UNA sola, igual que la tarjeta, y se
     le va cambiando el src. No se mete en el DOM todavía: solo entra en
     las tarjetas que traen data-imagen ("dark mode only" no la lleva).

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

  function colocar(termino) {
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
    colocar(termino);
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
