// Comportamentos simples da página: tema, vídeo, copiar e-mail, menu e olhos do rodapé.

(() => {
  const root = document.documentElement;
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const themeToggle = document.querySelector(".theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let lastTransition = null;

  function setTheme(theme) {
    root.dataset.theme = theme;
    themeColor.content = theme === "dark" ? "#010205" : "#eaf2f9";
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Mudar para o tema claro" : "Mudar para o tema escuro");
    // O palco 3D escuta este aviso para trocar a luz
    window.dispatchEvent(new Event("themechange"));
  }

  // O tema novo abre em círculo a partir do botão, como uma luz acendendo
  function changeTheme(theme) {
    if (!document.startViewTransition || calm.matches) {
      setTheme(theme);
      return;
    }
    const button = themeToggle.getBoundingClientRect();
    const x = button.left + button.width / 2;
    const y = button.top + button.height / 2;
    root.style.setProperty("--light-x", `${x}px`);
    root.style.setProperty("--light-y", `${y}px`);
    root.style.setProperty("--light-size", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.classList.add("is-changing-theme");
    const transition = document.startViewTransition(() => setTheme(theme));
    lastTransition = transition;
    transition.ready.catch(() => {}); // a troca seguinte pode cancelar esta, e tudo bem
    // Clicou duas vezes rápido: só a última troca limpa a classe
    transition.finished.finally(() => {
      if (lastTransition === transition) root.classList.remove("is-changing-theme");
    });
  }

  function savedTheme() {
    try { return localStorage.getItem("theme"); } catch { return null; }
  }

  themeToggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    const isSystem = theme === (systemDark.matches ? "dark" : "light");
    // Só guarda quando é diferente do aparelho. Igual, volta a seguir o aparelho
    try {
      if (isSystem) localStorage.removeItem("theme");
      else localStorage.setItem("theme", theme);
    } catch {
      // Navegação privada pode bloquear: a troca vale só nesta visita
    }
    changeTheme(theme);
  });
  systemDark.addEventListener("change", () => {
    if (!savedTheme()) setTheme(systemDark.matches ? "dark" : "light");
  });
  setTheme(root.dataset.theme);

  const video = document.querySelector(".cogni-video video");
  const toggle = document.querySelector(".video-toggle");
  const toggleText = toggle.querySelector("span");

  toggle.addEventListener("click", () => (video.paused ? video.play() : video.pause()));
  video.addEventListener("play", () => {
    toggle.classList.add("is-playing");
    toggleText.textContent = "Pausar o vídeo";
  });
  video.addEventListener("pause", () => {
    toggle.classList.remove("is-playing");
    toggleText.textContent = "Ver a Cogni funcionando";
  });

  // Fotos: o clique abre a foto grande, e as setas passam para a próxima
  const viewer = document.querySelector(".viewer");
  const photos = [...document.querySelectorAll(".photo")];
  let shownPhoto = 0;

  function showPhoto(index) {
    shownPhoto = (index + photos.length) % photos.length;
    const image = photos[shownPhoto].querySelector("img");
    const large = viewer.querySelector("img");
    large.src = image.src;
    large.alt = image.alt;
    viewer.querySelector("figcaption").textContent = photos[shownPhoto].nextElementSibling.textContent;
  }

  photos.forEach((photo, index) => photo.addEventListener("click", () => {
    showPhoto(index);
    viewer.showModal();
  }));
  viewer.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button?.dataset.step) showPhoto(shownPhoto + Number(button.dataset.step));
    // Clicar no fundo escuro também fecha
    else if (button || event.target === viewer) viewer.close();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showPhoto(shownPhoto - 1);
    if (event.key === "ArrowRight") showPhoto(shownPhoto + 1);
  });

  const copy = document.querySelector(".copy-email");
  const copyText = copy.querySelector("span");
  const copyStatus = document.querySelector(".copy-status");
  let copyTimer = 0;

  function showCopied(short, full) {
    copyText.textContent = short;
    copyStatus.textContent = full;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyText.textContent = "Copiar";
      copyStatus.textContent = "";
    }, 2500);
  }

  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.email);
      showCopied("Copiado", "E-mail copiado");
    } catch {
      // Navegador bloqueou a cópia: seleciona o texto para a pessoa copiar na mão
      getSelection().selectAllChildren(document.querySelector(".email"));
      showCopied("Selecionado", "E-mail selecionado, é só copiar");
    }
  });

  // Com o teclado, os cartazes param de ficar um em cima do outro (css/sections.css)
  const sites = document.querySelector(".sites");
  sites.addEventListener("focusin", (event) => {
    if (sites.classList.contains("is-keyboard") || !event.target.matches(":focus-visible")) return;
    sites.classList.add("is-keyboard");
    event.target.scrollIntoView({ block: "center" });
  });
  sites.addEventListener("focusout", (event) => {
    if (!sites.contains(event.relatedTarget)) sites.classList.remove("is-keyboard");
  });

  // Marca no menu a seção que está na tela
  const links = new Map([...document.querySelectorAll(".topbar nav a")].map((link) => [link.hash.slice(1), link]));
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const link = links.get(entry.target.id);
      if (entry.isIntersecting) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => watcher.observe(document.getElementById(id)));

  // Esconde o nome do topo enquanto a abertura está na tela
  new IntersectionObserver((entries) => {
    root.classList.toggle("at-top", entries.at(-1).isIntersecting);
  }, { threshold: 0.4 }).observe(document.querySelector(".hero"));

  const eyes = document.querySelector(".contact-eyes g");
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches) return;
    const x = (event.clientX / innerWidth - 0.5) * 14;
    const y = (event.clientY / innerHeight - 0.5) * 8;
    eyes.style.transform = `translate(${x}px, ${y}px)`;
  }, { passive: true });
})();
