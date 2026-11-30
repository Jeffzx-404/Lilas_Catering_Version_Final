/* ============================================
   LILAS Catering y Eventos — Trujillo
   DOM, validaciones, filtro de lenguaje y localStorage.
   ============================================ */

const menuButton = document.querySelector('#menuToggle');
const mobileMenu = document.querySelector('#mobileMenu');

function closeMenu() {
  if (!menuButton || !mobileMenu) return;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Abrir menú');
  mobileMenu.hidden = true;
  document.body.classList.remove('menu-open');
}

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Abrir menú' : 'Cerrar menú');
  mobileMenu.hidden = isOpen;
  document.body.classList.toggle('menu-open', !isOpen);
});

mobileMenu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
window.addEventListener('resize', () => { if (window.innerWidth > 1160) closeMenu(); });
window.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });

// Al cotizar desde una tarjeta, selecciona automáticamente el tipo de evento
const eventSelect = document.querySelector('#type');
document.querySelectorAll('[data-event]').forEach((link) => {
  link.addEventListener('click', () => {
    const choice = [...eventSelect.options].find((option) => option.value === link.dataset.event);
    if (choice) eventSelect.value = choice.value;
  });
});

// Evita seleccionar fechas pasadas
const dateInput = document.querySelector('#date');
if (dateInput) {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  dateInput.min = localDate;
}

/* --------------------------------------------
   1. Filtro de palabras incorrectas / soeces
   -------------------------------------------- */
const palabrasProhibidas = [
  'mierda', 'carajo', 'puta', 'puto', 'conchatumadre', 'ctm', 'huevon',
  'webon', 'imbecil', 'idiota', 'estupido', 'maldito', 'perra', 'cabron',
  'pendejo', 'cojudo', 'chucha', 'verga', 'mrd', 'ptm', 'basura', 'porqueria'
];

function contienePalabrasSoeces(texto) {
  if (!texto) return false;
  const normalizado = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return palabrasProhibidas.some((palabra) => {
    const regex = new RegExp(`\\b${palabra}\\b`, 'i');
    return regex.test(normalizado);
  });
}

function mostrarAlerta(elementoAlerta, mensaje, inputs = []) {
  inputs.forEach((input) => input?.classList.remove('input-error'));
  if (!mensaje) {
    elementoAlerta.hidden = true;
    elementoAlerta.textContent = '';
    return;
  }
  elementoAlerta.textContent = mensaje;
  elementoAlerta.hidden = false;
  inputs.forEach((input) => input?.classList.add('input-error'));
}

/* --------------------------------------------
   2. Formulario de Cotización + localStorage + WhatsApp
   -------------------------------------------- */
const whatsappNumber = '51971621383';
const quoteForm = document.querySelector('#quoteForm');
const quoteAlert = document.querySelector('#quoteAlert');
const STORAGE_USER_KEY = 'lilas_trujillo_cliente';

function cargarDatosCliente() {
  try {
    const guardado = JSON.parse(localStorage.getItem(STORAGE_USER_KEY));
    if (!guardado) return;
    if (guardado.nombre) document.querySelector('#name').value = guardado.nombre;
    if (guardado.telefono) document.querySelector('#phone').value = guardado.telefono;
    if (guardado.email) document.querySelector('#email').value = guardado.email;
  } catch { /* Ignora si el almacenamiento está restringido */ }
}
cargarDatosCliente();

quoteForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const nameInput = document.querySelector('#name');
  const messageInput = document.querySelector('#message');
  mostrarAlerta(quoteAlert, '', [nameInput, messageInput]);

  if (!quoteForm.reportValidity()) return;

  if (contienePalabrasSoeces(nameInput.value) || contienePalabrasSoeces(messageInput.value)) {
    mostrarAlerta(
      quoteAlert,
      'Por favor, utiliza un lenguaje respetuoso. Se detectaron palabras no permitidas en tu mensaje.',
      [contienePalabrasSoeces(nameInput.value) ? nameInput : null, contienePalabrasSoeces(messageInput.value) ? messageInput : null]
    );
    return;
  }

  const form = new FormData(quoteForm);
  const datosCliente = {
    nombre: form.get('nombre') || '',
    email: form.get('email') || '',
    telefono: form.get('telefono') || ''
  };
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(datosCliente));

  const lines = [
    'Hola LILAS Trujillo, quisiera solicitar una cotización para mi evento:',
    '',
    'Nombre: ' + datosCliente.nombre,
    'Correo: ' + datosCliente.email,
    'Teléfono: ' + datosCliente.telefono,
    'Fecha: ' + (form.get('fecha') || ''),
    'Tipo: ' + (form.get('tipo') || ''),
    'Invitados: ' + (form.get('invitados') || 'Sin especificar'),
    'Detalles: ' + (form.get('detalles') || 'Sin especificar'),
  ];
  const body = encodeURIComponent(lines.join('\n'));
  document.querySelector('#formMessage').textContent = 'Se preparó tu solicitud. Abriendo WhatsApp en una nueva pestaña...';
  window.open('https://wa.me/' + whatsappNumber + '?text=' + body, '_blank', 'noopener,noreferrer');
});

/* --------------------------------------------
   3. Caja de Comentarios y Sugerencias (DOM + localStorage)
   -------------------------------------------- */
const commentForm = document.querySelector('#commentForm');
const commentsFeed = document.querySelector('#commentsFeed');
const commentAlert = document.querySelector('#commentAlert');
const STORAGE_COMMENTS_KEY = 'lilas_trujillo_comentarios';

const comentariosIniciales = [
  {
    autor: 'Valeria Paredes · Víctor Larco',
    tipo: 'Experiencia / Reseña',
    texto: 'Contratamos el servicio para un almuerzo familiar con cabrito norteño y causa. Todo llegó puntual y el mozo fue muy atento.',
    fecha: 'Noviembre 2026'
  },
  {
    autor: 'Carlos Mendoza · El Golf, Trujillo',
    tipo: 'Experiencia / Reseña',
    texto: 'Excelente presentación de la vajilla y muy buena sazón en el asado de ternera para nuestro evento corporativo.',
    fecha: 'Octubre 2026'
  }
];

function obtenerComentarios() {
  try {
    const guardados = JSON.parse(localStorage.getItem(STORAGE_COMMENTS_KEY));
    return Array.isArray(guardados) && guardados.length > 0 ? guardados : comentariosIniciales;
  } catch {
    return comentariosIniciales;
  }
}

function renderizarComentarios() {
  if (!commentsFeed) return;
  const lista = obtenerComentarios();
  commentsFeed.innerHTML = '';

  lista.forEach((item) => {
    const article = document.createElement('article');
    article.className = 'comment-card';

    const header = document.createElement('div');
    header.className = 'comment-card-header';

    const strong = document.createElement('strong');
    strong.textContent = item.autor;

    const badge = document.createElement('span');
    badge.className = 'comment-badge';
    badge.textContent = item.tipo;

    const p = document.createElement('p');
    p.textContent = item.texto;

    const time = document.createElement('time');
    time.textContent = item.fecha;

    header.append(strong, badge);
    article.append(header, p, time);
    commentsFeed.appendChild(article);
  });
}

commentForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const authorInput = document.querySelector('#commentAuthor');
  const typeSelect = document.querySelector('#commentType');
  const textInput = document.querySelector('#commentText');
  mostrarAlerta(commentAlert, '', [authorInput, textInput]);

  const autor = authorInput.value.trim();
  const texto = textInput.value.trim();

  if (!autor || !texto) {
    mostrarAlerta(commentAlert, 'Por favor, completa tu nombre y tu comentario antes de publicar.', [authorInput, textInput]);
    return;
  }

  if (contienePalabrasSoeces(autor) || contienePalabrasSoeces(texto)) {
    mostrarAlerta(
      commentAlert,
      'Tu comentario contiene palabras no permitidas. Por favor, redáctalo de manera respetuosa.',
      [contienePalabrasSoeces(autor) ? authorInput : null, contienePalabrasSoeces(texto) ? textInput : null]
    );
    return;
  }

  const actuales = obtenerComentarios();
  const nuevoComentario = {
    autor,
    tipo: typeSelect.value,
    texto,
    fecha: new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })
  };

  actuales.unshift(nuevoComentario);
  localStorage.setItem(STORAGE_COMMENTS_KEY, JSON.stringify(actuales));
  renderizarComentarios();
  commentForm.reset();
});

renderizarComentarios();
document.querySelector('#year').textContent = new Date().getFullYear();

/* --------------------------------------------
   4. Botón flotante inteligente (todos los dispositivos)
   -------------------------------------------- */
const floatingBtn = document.querySelector('.contact-float');
const quoteSection = document.querySelector('#cotizador');
const formHelpText = document.querySelector('#formMessage');

floatingBtn?.addEventListener('click', (event) => {
  const yaGuiado = sessionStorage.getItem('lilas_cotizador_guiado') === 'true';

  if (!yaGuiado && quoteSection) {
    event.preventDefault();
    sessionStorage.setItem('lilas_cotizador_guiado', 'true');

    quoteSection.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => document.querySelector('#name')?.focus(), 600);

    if (formHelpText) {
      formHelpText.textContent = 'Completa aquí el lugar, platos e invitados de tu evento para enviarlo todo listo a nuestro WhatsApp (o vuelve a pulsar el botón verde para ir directo).';
      formHelpText.style.color = '#493448';
      formHelpText.style.fontWeight = '600';
    }
  }
});

/* --------------------------------------------
   5. Portada de video, encabezado y apariciones
   -------------------------------------------- */
(() => {
  const hero = document.querySelector('.cinematic-hero');
  const header = document.querySelector('.site-header');
  const media = document.querySelector('.hero-media');
  const video = document.querySelector('#heroVideo');
  const toggle = document.querySelector('#videoToggle');
  if (!hero || !header || !video || !toggle) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = window.matchMedia('(max-width: 700px)');
  const saveData = navigator.connection?.saveData === true;
  let wantsPlayback = !reducedMotion.matches && !saveData;
  let inView = true;
  let animationFrame = 0;
  let heroHeight = hero.offsetHeight;

  const updateVideoControl = () => {
    const playing = !video.paused && !video.ended;
    toggle.dataset.playing = String(playing);
    toggle.setAttribute('aria-label', playing ? 'Pausar video de fondo' : 'Reproducir video de fondo');
    toggle.querySelector('.video-toggle-label').textContent = playing ? 'Pausar' : 'Reproducir';
  };

  const startVideo = async () => {
    if (!wantsPlayback || !inView || document.hidden || video.error) return;
    if (!video.getAttribute('src')) {
      video.src = smallScreen.matches ? video.dataset.mobileSrc : video.dataset.desktopSrc;
      video.muted = true;
      video.load();
    }
    try { await video.play(); } catch { /* El botón permite iniciar manualmente */ }
    updateVideoControl();
  };

  video.addEventListener('playing', () => {
    hero.classList.add('has-video');
    updateVideoControl();
  });
  video.addEventListener('pause', updateVideoControl);
  video.addEventListener('error', () => {
    hero.classList.remove('has-video');
    toggle.hidden = true;
    document.querySelector('#videoStatus').textContent = 'Se muestra la fotografía de portada.';
  });
  toggle.addEventListener('click', () => {
    wantsPlayback = video.paused;
    if (wantsPlayback) startVideo();
    else video.pause();
  });

  const renderScroll = () => {
    animationFrame = 0;
    const scrollY = Math.max(0, window.scrollY);
    header.classList.toggle('is-scrolled', scrollY > 48);
    document.body.classList.toggle('at-hero', scrollY < heroHeight * .65);
    if (media && !reducedMotion.matches && scrollY < heroHeight) {
      media.style.setProperty('--hero-shift', Math.min(54, scrollY * .1) + 'px');
    }
  };
  const scheduleScroll = () => { if (!animationFrame) animationFrame = requestAnimationFrame(renderScroll); };
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', () => { heroHeight = hero.offsetHeight; scheduleScroll(); }, { passive: true });
  renderScroll();

  if ('IntersectionObserver' in window) {
    const playbackObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) startVideo();
      else video.pause();
    }, { threshold: 0 });
    playbackObserver.observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else startVideo();
  });

  const revealElements = [...document.querySelectorAll('.section-heading, .essence-copy, .offering-row > div, .dish-card, .occasion-card, .details-visual, .details-copy, .process-grid li, .questions-grid > div, .contact-copy, .quote-panel, .comment-panel')];
  let revealObserver;
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0, rootMargin: '0px 0px -35px 0px' });
    revealElements.forEach(element => {
      if (element.closest('.extended-menu')) return;
      const grid = element.parentElement;
      if (grid.matches('.dish-grid, .occasion-grid, .process-grid, .offering-row')) {
        const index = [...grid.children].indexOf(element);
        element.style.setProperty('--reveal-delay', Math.min(index * 90, 180) + 'ms');
      }
      element.classList.add('reveal-pending');
      revealObserver.observe(element);
    });
  }

  startVideo();
})();
