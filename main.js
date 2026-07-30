/* =============================================================
   DA MIMÌ — main.js
   Animaciones con Anime.js v3 (lib/anime.min.js, script clásico).
   Patrón IIFE, sin módulos ES. El contenido vive en el HTML;
   este archivo solo lo enriquece.
   ============================================================= */
(function () {
  "use strict";

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ----------------------------------------------------------
     Split de palabras (preserva <br> y elementos inline)
     ---------------------------------------------------------- */
  function escHTML(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function splitWords(el) {
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    var wrap = function (text) {
      return text.split(/(\s+)/).map(function (w) {
        return /^\s+$/.test(w) ? w : '<span class="split-word" aria-hidden="true">' + escHTML(w) + "</span>";
      }).join("");
    };
    var html = Array.prototype.map.call(el.childNodes, function (node) {
      if (node.nodeType === 3) return wrap(node.textContent);
      if (node.nodeName === "BR") return "<br>";
      if (node.nodeType === 1) {
        var tag = node.tagName.toLowerCase();
        return "<" + tag + ">" + wrap(node.textContent) + "</" + tag + ">";
      }
      return "";
    }).join("");
    el.innerHTML = html;
    return $$(".split-word", el);
  }

  /* ----------------------------------------------------------
     Título del hero: entrada palabra a palabra
     ---------------------------------------------------------- */
  function initHeroTitle() {
    var titles = $$(".hero-title[data-split]");
    if (!titles.length || !window.anime) {
      if (titles) titles.forEach(function(t) { t.classList.add("is-split-done"); });
      return;
    }
    
    var allWords = [];
    titles.forEach(function(title) {
      // Remove classes if they exist so it can be re-run safely when translating
      title.classList.remove("is-split-done");
      title.classList.remove("reveal");
      var words = splitWords(title);
      if (words && words.length) allWords = allWords.concat(words);
    });
    
    if (allWords.length > 0) {
      anime({
        targets: allWords,
        translateY: ["0.6em", 0],
        opacity: [0, 1],
        easing: "easeOutExpo",
        duration: 1100,
        delay: anime.stagger(55, { start: 150 }),
        complete: function () { titles.forEach(function(t) { t.classList.add("is-split-done"); }); }
      });
      // Red de seguridad: pase lo que pase, el título termina visible
      setTimeout(function () { titles.forEach(function(t) { t.classList.add("is-split-done"); }); }, 3000);
    }
  }

  /* ----------------------------------------------------------
     Títulos de sección con data-split (revelado al hacer scroll)
     ---------------------------------------------------------- */
  function initSectionTitles() {
    var titles = $$(".section-title[data-split]");
    if (!titles.length) return;
    if (!window.anime || !("IntersectionObserver" in window)) {
      titles.forEach(function (t) { t.classList.add("is-split-done"); });
      return;
    }
    titles.forEach(function (t) {
      if (t.classList.contains("reveal")) t.classList.remove("reveal");
      var words = splitWords(t);
      var done = false;
      var play = function () {
        if (done) return;
        done = true;
        anime({
          targets: words,
          translateY: ["0.6em", 0],
          opacity: [0, 1],
          easing: "easeOutExpo",
          duration: 900,
          delay: anime.stagger(40),
          complete: function () { t.classList.add("is-split-done"); }
        });
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { play(); io.unobserve(t); }
        });
      }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
      io.observe(t);
    });
    // Seguridad global a los 6 s
    setTimeout(function () {
      titles.forEach(function (t) { t.classList.add("is-split-done"); });
    }, 6000);
  }

  /* ----------------------------------------------------------
     Reveals genéricos al hacer scroll
     ---------------------------------------------------------- */
  function initReveals() {
    var items = $$(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var show = function (el) {
      if (el.classList.contains("is-visible")) return;
      el.classList.add("is-visible");
      if (window.anime && !reduced) {
        anime({
          targets: el,
          translateY: [26, 0],
          opacity: [0, 1],
          easing: "easeOutExpo",
          duration: 950
        });
      }
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });
    items.forEach(function (el) { io.observe(el); });

    // Red de seguridad obligatoria: a los 6 s se muestra lo que esté en
    // viewport y siga oculto; el resto conserva su animación de scroll.
    setTimeout(function () {
      $$(".reveal:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ----------------------------------------------------------
     Contadores animados (48 h, 450 °C, 100 %, 4,6 ★)
     ---------------------------------------------------------- */
  function initCounters() {
    var nums = $$("[data-count-to]");
    if (!nums.length) return;
    var finish = function (el) {
      var target = parseFloat(el.getAttribute("data-count-to"));
      var dec = parseInt(el.getAttribute("data-count-decimals") || "0", 10);
      el.textContent = target.toFixed(dec).replace(".", ",");
    };
    if (!window.anime || !("IntersectionObserver" in window)) {
      nums.forEach(finish);
      return;
    }
    var run = function (el) {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      var target = parseFloat(el.getAttribute("data-count-to"));
      var dec = parseInt(el.getAttribute("data-count-decimals") || "0", 10);
      var state = { v: 0 };
      anime({
        targets: state,
        v: target,
        round: dec ? Math.pow(10, dec) : 1,
        easing: "easeOutExpo",
        duration: 1600,
        update: function () {
          el.textContent = (dec ? (Math.round(state.v * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec) : Math.round(state.v)).toString().replace(".", ",");
        },
        complete: function () { finish(el); }
      });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.01 });
    nums.forEach(function (el) { io.observe(el); });
    setTimeout(function () { nums.forEach(finish); }, 6000);
  }

  /* ----------------------------------------------------------
     Tríptico del hero: entrada escalonada + parallax suave
     ---------------------------------------------------------- */
  function initTriptych() {
    var wrap = $("[data-triptych]");
    if (!wrap) return;
    var cards = $$(".tript-card", wrap);
    var entranceDone = !(window.anime && !reduced);

    if (window.anime && !reduced) {
      anime({
        targets: cards,
        translateY: [60, 0],
        opacity: [0, 1],
        scale: [0.96, 1],
        easing: "easeOutExpo",
        duration: 1300,
        delay: anime.stagger(140, { start: 350 }),
        complete: function () { entranceDone = true; }
      });
      // Por si la animación se interrumpe
      setTimeout(function () { entranceDone = true; }, 2600);
    }

    // Parallax sutil (≤ 30 px): intrusividad baja, se desactiva con reduced motion.
    // Espera a que termine la entrada para no pisar sus transforms.
    if (reduced) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      if (!entranceDone) return;
      var rect = wrap.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      if (rect.bottom < 0 || rect.top > vh) return;
      var progress = (vh - rect.top) / (vh + rect.height); // 0 → 1
      cards.forEach(function (card) {
        var depth = parseFloat(card.getAttribute("data-depth") || "0.3");
        var shift = (progress - 0.5) * -60 * depth; // máx ±30px aprox
        card.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0)";
      });
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ----------------------------------------------------------
     Nav: sombra al hacer scroll + menú móvil
     ---------------------------------------------------------- */
  function initNav() {
    var nav = $("[data-nav]");
    if (nav) {
      var onScroll = function () {
        nav.classList.toggle("is-solid", window.scrollY > 8);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    var burger = $("[data-burger]");
    var menu = $("[data-mobile-menu]");
    if (!burger || !menu) return;

    var setOpen = function (open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      if (open) {
        menu.hidden = false;
        if (window.anime && !reduced) {
          anime({
            targets: $$("a", menu),
            translateY: [-12, 0],
            opacity: [0, 1],
            easing: "easeOutExpo",
            duration: 500,
            delay: anime.stagger(45)
          });
        }
      } else {
        menu.hidden = true;
      }
    };

    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });
    // Cerrar al pulsar un enlace
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* ----------------------------------------------------------
     Anclas con desplazamiento compensado (nav fija)
     ---------------------------------------------------------- */
  function initSmoothAnchors() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var offset = 64 + (id === "#carta" || /^#(clasicas|gourmet|calzones|sin-gluten|postres|bebidas|extras)$/.test(id) ? 60 : 16);
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - offset,
        behavior: reduced ? "auto" : "smooth"
      });
    });
  }

  /* ----------------------------------------------------------
     Scrollspy de la carta (píldoras activas)
     ---------------------------------------------------------- */
  function initMenuSpy() {
    var nav = $("[data-menu-nav]");
    if (!nav || !("IntersectionObserver" in window)) return;
    var navTrack = $(".menu-nav-track", nav);
    if (!navTrack) navTrack = nav;
    var links = $$("a[href^='#']:not([data-filter])", navTrack);
    var map = {};
    links.forEach(function (a) { 
      var href = a.getAttribute("href");
      if (href && href.length > 1) {
        map[href.slice(1)] = a; 
      }
    });

    var setActive = function (id) {
      links.forEach(function (a) { a.classList.remove("is-active"); });
      var link = map[id];
      if (link) {
        link.classList.add("is-active");
        // Scroll horizontal suave sin afectar al scroll vertical del documento
        if (navTrack.scrollTo) {
          var offset = link.offsetLeft - navTrack.offsetWidth / 2 + link.offsetWidth / 2;
          navTrack.scrollTo({ left: offset, behavior: reduced ? "auto" : "smooth" });
        }
      }
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setActive(e.target.id);
      });
    }, { rootMargin: "-30% 0px -60% 0px", threshold: 0.01 });

    $$(".menu-cat").forEach(function (cat) { io.observe(cat); });
  }

  /* ----------------------------------------------------------
     Ticker: duplicar contenido para bucle continuo
     ---------------------------------------------------------- */
  function initTicker() {
    var track = $("[data-ticker]");
    if (!track || track.dataset.duplicated) return;
    track.dataset.duplicated = "1";
    track.innerHTML += track.innerHTML;
  }

  /* ----------------------------------------------------------
     Microinteracción: lift magnético muy sutil en botones primarios
     ---------------------------------------------------------- */
  function initButtonPop() {
    if (!fineHover || !window.anime) return;
    $$(".btn-primary").forEach(function (btn) {
      if (btn.dataset.popBound) return;
      btn.dataset.popBound = "1";
      btn.addEventListener("mouseover", function (e) {
        if (btn.contains(e.relatedTarget)) return;
        anime.remove(btn);
        anime({ targets: btn, scale: [1, 1.04], duration: 400, easing: "easeOutExpo" });
      });
      btn.addEventListener("mouseout", function (e) {
        if (btn.contains(e.relatedTarget)) return;
        anime.remove(btn);
        anime({ targets: btn, scale: 1, duration: 450, easing: "easeOutExpo" });
      });
    });
  }

  /* ----------------------------------------------------------
     Multi-idioma (ES/EN)
     ---------------------------------------------------------- */
  function initI18n() {
    var langToggle = $("#langToggle");
    if (!langToggle) return;

    // Mapa ES→EN de todo el texto traducible (los nombres italianos de las
    // pizzas se dejan igual). El traductor recorre los nodos de texto de la
    // página y sustituye los que coincidan, guardando el original para volver.
    var MAP = {
      // Navegación / acciones
      "Nosotros": "About us", "La carta": "Menu", "Visítanos": "Visit us",
      "Reservar": "Book", "Llamar · 951 70 55 35": "Call · 951 70 55 35",
      // Hero
      "Pizzeria napoletana · Teatinos, Málaga": "Neapolitan pizzeria · Teatinos, Málaga",
      "Masa de 48 horas de fermentación, ingredientes italianos y pasta fresca hecha en casa. Así de simple. Así de serio.": "48-hour fermented dough, Italian ingredients and homemade fresh pasta. That simple. That serious.",
      "Ver la carta": "View the menu", "Reservar mesa": "Book a table",
      "en Google · más de 1.300 reseñas": "on Google · over 1,300 reviews",
      // Nosotros
      "Nuestra esencia": "Our essence",
      "En Da Mimì hacemos las cosas como se hacen en Nápoles: sin prisa y sin atajos. Cada masa reposa 48 horas antes de tocar el horno, cada ingrediente viene de donde tiene que venir, y cada plato de pasta sale de nuestra propia cocina. Lo demás — el ambiente, la terraza, la familia — llega solo.": "At Da Mimì we do things the way they're done in Naples: no rush, no shortcuts. Every dough rests 48 hours before it touches the oven, every ingredient comes from where it should, and every pasta dish comes out of our own kitchen. The rest — the atmosphere, the terrace, the family — takes care of itself.",
      "de fermentación de la masa": "of dough fermentation",
      "de horno napolitano": "of Neapolitan oven",
      "ingredientes italianos": "Italian ingredients",
      "en Google, +1.300 reseñas": "on Google, +1,300 reviews",
      "La masa": "The dough",
      "Cuarenta y ocho horas de fermentación lenta. Es lo que separa una pizza cualquiera de un borde ligero, alveolado y fácil de digerir. No es magia: es tiempo, harina y paciencia napolitana.": "Forty-eight hours of slow fermentation. That's what sets an ordinary pizza apart from a light, airy, easy-to-digest crust. It's not magic: it's time, flour and Neapolitan patience.",
      "El fuego y la familia": "Fire and family",
      "Detrás de cada pizza hay una persona que vive la cocina italiana. Somos una familia — de Nápoles a Teatinos — y eso se nota en la sala, en la barra y en cada plato que sale por la puerta de la cocina.": "Behind every pizza there's someone who lives Italian cooking. We're a family — from Naples to Teatinos — and you can feel it in the dining room, at the bar and in every dish that leaves the kitchen.",
      "No solo pizza": "Not just pizza",
      "Pasta fresca hecha en casa, gnocchi de patata, dolci sicilianos… La carta va mucho más allá del horno. Si vienes por la pizza, te quedarás por todo lo demás.": "Homemade fresh pasta, potato gnocchi, Sicilian dolci… The menu goes far beyond the oven. If you come for the pizza, you'll stay for everything else.",
      "La terraza de Teatinos": "The Teatinos terrace",
      "En pleno Bulevar Louis Pasteur, con sol de Málaga y ambiente de barrio universitario. Dentro o fuera, la mesa te espera a mediodía y por la noche.": "Right on Bulevar Louis Pasteur, with Málaga sun and a lively university-district vibe. Inside or out, your table is waiting at lunch and dinner.",
      // Carta
      "Pizza napoletana": "Neapolitan pizza",
      "Todo sale de nuestro horno y de nuestra cocina. También para llevar:": "Everything comes from our oven and our kitchen. Takeout too:",
      "Clásicas": "Classic", "Gourmet": "Gourmet", "Calzones": "Calzones",
      "Sin gluten": "Gluten-free", "Postres": "Desserts", "Bebidas": "Drinks", "Extras": "Extras",
      "Pizzas clásicas": "Classic pizzas", "Pizzas gourmet": "Gourmet pizzas",
      "Pizza sin gluten": "Gluten-free pizza", "Apta para celíacos": "Coeliac-friendly",
      "Ingredientes extra para tu pizza": "Extra toppings for your pizza",
      // Descripciones de pizzas clásicas
      "Salsa de pomodoro italiano, ajo y orégano.": "Italian tomato sauce, garlic and oregano.",
      "Salsa de pomodoro italiano y mozzarella.": "Italian tomato sauce and mozzarella.",
      "Salsa de pomodoro italiano y mozzarella di bufala DOP.": "Italian tomato sauce and DOP buffalo mozzarella.",
      "Salsa de pomodoro italiano, mozzarella y prosciutto cotto italiano.": "Italian tomato sauce, mozzarella and Italian cooked ham.",
      "Salsa de pomodoro italiano, mozzarella, champiñones portobello y prosciutto cotto.": "Italian tomato sauce, mozzarella, portobello mushrooms and cooked ham.",
      "Salsa de pomodoro italiano, mozzarella, anchoas y alcaparras.": "Italian tomato sauce, mozzarella, anchovies and capers.",
      "Salsa de pomodoro italiano, champiñones, prosciutto cotto, aceitunas y alcachofas.": "Italian tomato sauce, mushrooms, cooked ham, olives and artichokes.",
      "Salsa de pomodoro italiano, mozzarella, berenjenas fritas, calabacín y tomate cherry.": "Italian tomato sauce, mozzarella, fried aubergine, courgette and cherry tomatoes.",
      "Salsa de pomodoro italiano, mozzarella, salami picante y aceitunas de Gaeta.": "Italian tomato sauce, mozzarella, spicy salami and Gaeta olives.",
      "Salsa de pomodoro italiano, mozzarella, gorgonzola y salame picante.": "Italian tomato sauce, mozzarella, gorgonzola and spicy salami.",
      "Salsa de pomodoro italiano, mozzarella, atún y cebolla fresca.": "Italian tomato sauce, mozzarella, tuna and fresh onion.",
      "Mozzarella, gorgonzola, emmental, parmesano y crema de pecorino.": "Mozzarella, gorgonzola, emmental, parmesan and pecorino cream.",
      // Gourmet
      "Pizza rellena con prosciutto crudo, rúcula y provolone.": "Folded pizza filled with cured ham, rocket and provolone.",
      "Pizza rellena con salmón ahumado, ricotta, tomate en cubitos condimentado, cebolla y aroma de naranja.": "Folded pizza filled with smoked salmon, ricotta, seasoned diced tomato, onion and orange zest.",
      "Salsa de pomodoro cocinada (ragú napolitano), mozzarella ahumada, salami Napoli, albóndigas y copetes de ricotta.": "Slow-cooked tomato sauce (Neapolitan ragù), smoked mozzarella, Napoli salami, meatballs and ricotta dollops.",
      "Base de mozzarella ahumada, gorgonzola, prosciutto crudo, rúcula, crema de pecorino y nueces.": "Smoked mozzarella base, gorgonzola, cured ham, rocket, pecorino cream and walnuts.",
      "Base de mozzarella, queso de cabra, guanciale crocante y cebolla caramelizada.": "Mozzarella base, goat cheese, crispy guanciale and caramelised onion.",
      "Base de mozzarella ahumada, crema de trufa, boletus y salchicha desmenuzada.": "Smoked mozzarella base, truffle cream, porcini and crumbled sausage.",
      "Base de mozzarella ahumada, mortadela, crema de pistacho, copetes de ricotta y granella de pistacho.": "Smoked mozzarella base, mortadella, pistachio cream, ricotta dollops and crushed pistachio.",
      "Base de mozzarella ahumada, yema de huevo, guanciale crocante y crema de pecorino.": "Smoked mozzarella base, egg yolk, crispy guanciale and pecorino cream.",
      "Base de mozzarella, burrata, prosciutto crudo, tomate cherry, rúcula y parmesano en láminas.": "Mozzarella base, burrata, cured ham, cherry tomatoes, rocket and shaved parmesan.",
      "Salsa de pomodoro italiano con el borde relleno de ricotta y prosciutto cotto, mozzarella, albóndigas y crema de quesos.": "Italian tomato sauce with a crust filled with ricotta and cooked ham, mozzarella, meatballs and cheese cream.",
      "Base de mozzarella ahumada, pancetta arrotolata y mermelada de tomate.": "Smoked mozzarella base, pancetta arrotolata and tomato jam.",
      "Base de mozzarella con bordes rellenos de mozzarella, tomates cherry semi-secos amarillos y rojos, y albahaca.": "Mozzarella base with crust filled with mozzarella, yellow and red semi-dried cherry tomatoes, and basil.",
      "La de la casa": "House special",
      // Calzones
      "Salsa de pomodoro italiano, mozzarella, salame Napoli y ricotta.": "Italian tomato sauce, mozzarella, Napoli salami and ricotta.",
      "Relleno de mozzarella, salsa cuatro quesos, prosciutto cotto y champiñones.": "Filled with mozzarella, four-cheese sauce, cooked ham and mushrooms.",
      // Sin gluten
      "Salsa de pomodoro italiano y mozzarella, con base sin gluten.": "Italian tomato sauce and mozzarella, on a gluten-free base.",
      "Pomodoro, mozzarella, champiñones y prosciutto cotto, con base sin gluten.": "Tomato, mozzarella, mushrooms and cooked ham, on a gluten-free base.",
      "Cuatro quesos italianos sobre base sin gluten.": "Four Italian cheeses on a gluten-free base.",
      // Bordes / dips
      "No dejes los bordes:": "Don't leave the crusts:", "dipéalos": "dip them",
      "Sumerge tus bordes de pizza en la salsa que prefieras.": "Dip your pizza crusts in the sauce of your choice.",
      "Cuatro quesos": "Four cheeses", "Ragú de pomodoro": "Tomato ragù", "Pistacho": "Pistachio",
      // Postres
      "Strudel de manzana con helado": "Apple strudel with ice cream",
      "Con topping de caramelo salado, maracuyá o mango.": "With salted caramel, passion fruit or mango topping.",
      "Chocolat Paradise con helado": "Chocolat Paradise with ice cream",
      // Bebidas
      "Cervezas": "Beers", "Agua": "Water", "Agua con gas": "Sparkling water", "Zumo": "Juice",
      "Refresco": "Soft drink", "Tónica": "Tonic", "Café con leche": "Latte",
      "Caña": "Small draught", "Pinta": "Pint", "Tercio": "Bottle (33cl)", "Italiana": "Italian",
      "Tostada 0,0": "Toasted 0.0", "Sin alcohol": "Alcohol-free", "Con limón": "Shandy",
      // Extras
      "Atún · Jamón cocido · Aceitunas negras de Gaeta · Champiñones · Tomate cherry · Ricotta · Rúcula · Gorgonzola": "Tuna · Cooked ham · Gaeta black olives · Mushrooms · Cherry tomatoes · Ricotta · Rocket · Gorgonzola",
      "Jamón de Parma · Salami · Salami picante · Salchicha desmenuzada": "Parma ham · Salami · Spicy salami · Crumbled sausage",
      "Mozzarella di bufala campana DOP · Albóndigas · Burrata": "DOP Campania buffalo mozzarella · Meatballs · Burrata",
      // CTA carta
      "¿Se te ha antojado?": "Craving it now?",
      "Reservar o pedir · 951 70 55 35": "Book or order · 951 70 55 35",
      "Cómo llegar": "Get directions",
      // Instagram
      "Del horno a tu feed": "From the oven to your feed",
      "Ver más en Instagram →": "See more on Instagram →",
      // Visítanos
      "Dirección": "Address", "Horario": "Hours", "Reservas y pedidos": "Bookings & orders",
      "Lunes a jueves y domingo": "Monday to Thursday & Sunday",
      "Viernes y sábado": "Friday & Saturday",
      "También hacemos delivery y para llevar.": "We also do delivery and takeout.",
      "Llamar": "Call",
      // Footer / barra móvil
      "Pizza napolitana y pasta fresca casera en Málaga.": "Neapolitan pizza and homemade fresh pasta in Málaga.",
      "Carta": "Menu"
    };

    // Títulos con data-split (se cambian por HTML completo)
    var TITLE_EN = {
      "La verdadera pizza napolitana, a dos pasos de la uni.": '<span>True Neapolitan pizza,</span><br /><em>steps from campus.</em>',
      "Una gran pizza empieza mucho antes de entrar en el horno.": 'A great pizza starts <em>long before</em> it hits the oven.',
      "La carta": "The Menu",
      "Síguenos en @damimipizzeria": 'Follow us on <em>@damimipizzeria</em>',
      "Te esperamos en Teatinos.": "We're waiting for you in <em>Teatinos</em>."
    };
    var norm = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };
    var titles = $$("[data-split]").map(function (el) {
      var key = norm(el.textContent);
      return { el: el, es: el.innerHTML, en: TITLE_EN[key] || el.innerHTML };
    });

    function apply(lang) {
      document.documentElement.setAttribute("lang", lang);
      titles.forEach(function (t) { t.el.innerHTML = (lang === "en") ? t.en : t.es; });

      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var p = n.parentNode;
          if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE") return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest("[data-split], #langToggle")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) {
        if (node.__en === undefined) {
          var raw = node.nodeValue, en = MAP[norm(raw)];
          if (en) {
            node.__es = raw;
            node.__en = raw.match(/^\s*/)[0] + en + raw.match(/\s*$/)[0];
          } else { node.__en = null; }
        }
        if (node.__en) node.nodeValue = (lang === "en") ? node.__en : node.__es;
      });
    }

    var lang = "es";
    langToggle.addEventListener("click", function () {
      lang = lang === "es" ? "en" : "es";
      langToggle.textContent = lang === "es" ? "EN" : "ES";
      safe(function () { apply(lang); }, "i18n-apply");
    });
  }

  /* ----------------------------------------------------------
     Modo oscuro (Theme Toggle)
     ---------------------------------------------------------- */
  function initThemeToggle() {
    var themeToggle = $("#themeToggle");
    if (!themeToggle) return;
    
    var root = document.documentElement;
    var savedTheme = localStorage.getItem("damimi-theme");
    
    if (savedTheme === "dark") {
      root.classList.add("dark-mode");
      themeToggle.textContent = "☀️";
    }
    
    themeToggle.addEventListener("click", function () {
      var isDark = root.classList.toggle("dark-mode");
      themeToggle.textContent = isDark ? "☀️" : "🌙";
      localStorage.setItem("damimi-theme", isDark ? "dark" : "light");
    });
  }

  /* ----------------------------------------------------------
     Filtros Dietéticos
     ---------------------------------------------------------- */
  function initFilters() {
    var filterLinks = $$("[data-filter]");
    if (!filterLinks.length) return;
    
    var dishes = $$(".dish");
    
    filterLinks.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        
        // Update active state
        filterLinks.forEach(function(l) { l.classList.remove("is-active"); l.style.background = "transparent"; l.style.color = "var(--ink-soft)"; });
        btn.classList.add("is-active");
        btn.style.background = "var(--ink)";
        btn.style.color = "#fff";
        
        var filter = btn.getAttribute("data-filter");
        
        dishes.forEach(function (dish) {
          if (filter === "all" || dish.classList.contains(filter)) {
            dish.classList.remove("is-hidden");
            // Optional: fade in
            if (window.anime && !reduced) {
              anime({ targets: dish, opacity: [0, 1], scale: [0.95, 1], duration: 400, easing: "easeOutCubic" });
            }
          } else {
            dish.classList.add("is-hidden");
          }
        });
      });
    });
  }

  /* ----------------------------------------------------------
     Vídeo de fondo del hero (bucle). El HTML ya lleva autoplay/loop/
     muted; aquí solo reforzamos el play y respetamos "reduced motion".
     ---------------------------------------------------------- */
  function initHeroVideo() {
    var v = $("#hero-video");
    if (!v) return;
    if (reduced) {
      v.removeAttribute("autoplay");
      try { v.pause(); } catch (e) {}
      return;
    }
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (v.readyState >= 2) play(); else v.addEventListener("canplay", play, { once: true });
  }

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */
  function boot() {
    safe(initI18n, "initI18n");
    safe(initThemeToggle, "initThemeToggle");
    safe(initTicker, "initTicker");
    safe(initNav, "initNav");
    safe(initSmoothAnchors, "initSmoothAnchors");
    safe(initHeroTitle, "initHeroTitle");
    safe(initSectionTitles, "initSectionTitles");
    safe(initReveals, "initReveals");
    safe(initCounters, "initCounters");
    safe(initTriptych, "initTriptych");
    safe(initMenuSpy, "initMenuSpy");
    safe(initButtonPop, "initButtonPop");
    safe(initFilters, "initFilters");
    safe(initHeroVideo, "initHeroVideo");
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
