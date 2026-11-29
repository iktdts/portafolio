// La tabla de Armando: el gritón canta cartas al azar y tú marcas con frijolito.
(() => {
  const cartas = [...document.querySelectorAll("#tabla button.carta")];
  const cantada = document.getElementById("cantada");
  const btnCantar = document.getElementById("cantar");
  const btnBarajar = document.getElementById("barajar");
  const marcadasEl = document.getElementById("marcadas");
  const barra = document.getElementById("barra");
  const dialogo = document.getElementById("loteria");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mazo = [];

  const barajar = () => {
    mazo = cartas.slice();
    for (let i = mazo.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mazo[i], mazo[j]] = [mazo[j], mazo[i]];
    }
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  const pintarCantada = (b) => {
    const d = b.dataset;
    const carta = el("div", ("carta " + [...b.classList].filter((c) => c.startsWith("acc-")).join(" ")).trim());
    carta.setAttribute("aria-hidden", "true");
    const num = el("p", "carta-num");
    num.append(el("span", "", d.num));
    const art = el("div", "carta-art");
    // misma URL (con su ?v=) que usan las cartas de la tabla
    const sprite = b.querySelector("use").getAttribute("href").split("#")[0];
    art.innerHTML = `<svg><use href="${sprite}#${d.icon}"/></svg>`;
    carta.append(num, art, el("p", "carta-name", d.name));
    if (!reduce) carta.classList.add("carta-cantada-anim");

    const texto = el("div", "griton-texto");
    texto.append(el("p", "eyebrow", `Carta ${d.num} · ${d.tech}`), el("p", "display-sm", d.name), el("p", "verso", d.verso));
    texto.lastChild.style.setProperty("--accent", getComputedStyle(b).getPropertyValue("--accent"));
    cantada.replaceChildren(carta, texto);
  };

  const contar = () => {
    const n = cartas.filter((b) => b.getAttribute("aria-pressed") === "true").length;
    marcadasEl.textContent = n;
    barra.style.width = `${(n / cartas.length) * 100}%`;
    return n;
  };

  const lluvia = () => {
    if (reduce) return;
    const capa = el("div", "lluvia");
    capa.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 60; i++) {
      const f = el("i");
      f.style.left = `${Math.random() * 100}%`;
      f.style.animationDuration = `${1.6 + Math.random() * 1.8}s`;
      f.style.animationDelay = `${Math.random() * 0.8}s`;
      f.style.scale = `${0.7 + Math.random() * 0.8}`;
      capa.append(f);
    }
    document.body.append(capa);
    setTimeout(() => capa.remove(), 4000);
  };

  const reiniciar = () => {
    cartas.forEach((b) => { b.setAttribute("aria-pressed", "false"); delete b.dataset.cantada; });
    barajar();
    contar();
    btnCantar.disabled = false;
    btnCantar.textContent = "Cantar carta";
    cantada.innerHTML = '<div class="griton-vacio" aria-hidden="true">?</div><div class="griton-texto"><p class="display-sm">Corre y se va…</p><p class="mute">Pícale a Cantar carta para empezar.</p></div>';
  };

  btnCantar.addEventListener("click", () => {
    const b = mazo.shift();
    if (!b) return;
    b.dataset.cantada = "";
    pintarCantada(b);
    if (!mazo.length) { btnCantar.disabled = true; btnCantar.textContent = "Ya no hay cartas"; }
  });

  btnBarajar.addEventListener("click", reiniciar);

  cartas.forEach((b) => b.addEventListener("click", () => {
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
    if (contar() === cartas.length) {
      lluvia();
      setTimeout(() => dialogo.showModal(), reduce ? 0 : 500);
    }
  }));

  dialogo.addEventListener("close", () => { if (dialogo.returnValue === "otra") reiniciar(); });

  barajar();
  console.log("%c¡Lotería!%c Si estás leyendo esto, ya eres de la familia. Escríbele a Armando: armando@example.com",
    "font:24px Inter,sans-serif;color:#ff7a17", "font:13px monospace;color:#dadbdf");
})();
