// Palco da Cogni: junta o roteiro (cogni-scenes.js), a luz (cogni-light.js) e o robô (cogni-model.js)
// com a rolagem da página, o mouse e o toque.

(() => {
  const stage = document.querySelector(".stage");
  const holder = document.querySelector(".stage-canvas");
  const steps = [...document.querySelectorAll(".step")];
  if (!stage || !holder || !window.THREE) return;

  const T = THREE;
  const themeScenes = () => CogniScenes[document.documentElement.dataset.theme] ?? CogniScenes.light;
  let current = null;
  let scenes = themeScenes();
  window.addEventListener("themechange", () => {
    scenes = themeScenes();
    // Troca a luz de uma vez: quem faz a passagem é o círculo que abre na página (css/base.css)
    current = null;
  });
  const isWide = window.matchMedia("(min-width: 56.25rem), (max-height: 30rem)");
  const isShort = window.matchMedia("(max-height: 30rem)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SHIFTED_PARTS = ["panel", "speaker", "buttons", "board"];

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  } catch {
    // Sem 3D no navegador: fica a imagem da Cogni que já está no HTML
    return;
  }

  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute("aria-label", "Cogni em 3D. Ao rolar a página, o robô aparece desmontado, mostra a placa, os botões, o alto-falante e a tela, e é montado até ligar.");

  const camera = new T.PerspectiveCamera(26, 1, 0.5, 120);

  function build() {
    const scene = new T.Scene();
    const face = CogniFace.create();
    const cogni = CogniModel.create(face.texture, isWide.matches ? 512 : 256);
    scene.add(cogni.root);
    const studio = CogniLight.create({ renderer, scene, camera, screen: cogni.parts.screen, glass: cogni.glass, rich: isWide.matches && !isShort.matches });
    const medals = CogniMedals.create();
    cogni.root.add(medals.root);
    const labels = CogniLabels.create({ holder, camera, parts: cogni.parts });
    return { face, cogni, studio, medals, labels };
  }

  let built;
  try {
    built = build();
  } catch (error) {
    // Deu erro montando o robô: solta a placa de vídeo e fica a imagem do HTML
    console.error(error);
    renderer.dispose();
    return;
  }
  const { face, cogni, studio, medals, labels } = built;
  holder.prepend(renderer.domElement);
  document.documentElement.classList.add("has-3d");

  const speed = { quality: 1, frames: 0, time: 0 };
  const view = { width: 1, height: 1 };
  const pointer = { x: 0, y: 0, lookX: 0, lookY: 0 };
  const drag = { active: false, moved: 0, startX: 0, startYaw: 0, yaw: 0, releasedAt: 0 };
  let hovered = null;

  // O que o jogo (cogni-game.js) pode mandar o robô fazer
  const lit = { name: null, until: 0 };
  const expression = { mood: "", text: "" };
  const api = {
    onPress: null, // com uma função aqui, os botões do robô param de levar para as seções
    press(name, ms) { Object.assign(lit, { name, until: performance.now() + ms }); },
    face(next) { Object.assign(expression, next); },
  };
  window.CogniStage = api;

  let blinkAt = 2.5;
  let stepTops = [];
  let running = false;
  let lastTime = 0;
  let wokeAt = 0;
  let isLost = false;
  let needsResize = false;
  let lastPicture = "";
  let pictureSize = 0; // muda quando o tamanho muda, para desenhar de novo
  // Relógio das peças flutuando e da poeira. Para sozinho depois de 5 s sem ninguém mexer
  const drift = { time: 0, speed: 1, movedAt: performance.now() };
  const textStart = { hero: 0.5, step: 0.5 };

  const lerp = T.MathUtils.lerp;
  const clamp = T.MathUtils.clamp;

  // Mistura duas cenas: t = 0 é a primeira, t = 1 é a segunda
  function blend(a, b, t) {
    const result = {};
    for (const name of Object.keys(b)) {
      result[name] = Array.isArray(b[name])
        ? b[name].map((value, i) => lerp(a[name][i], value, t))
        : lerp(a[name], b[name], t);
    }
    return result;
  }

  function resize() {
    view.width = holder.clientWidth;
    view.height = holder.clientHeight;
    studio.resize(view.width, view.height, Math.min(window.devicePixelRatio, 1.75) * speed.quality);
    camera.aspect = view.width / view.height;
    measureSteps();
    pictureSize++;
  }

  // Onde cada texto começa. No celular isso também diz até onde o robô pode ir
  function measureSteps() {
    stepTops = steps.map((step) => step.offsetTop);
    const start = (step) => (parseFloat(getComputedStyle(step).paddingTop) - 8) / holder.clientHeight;
    textStart.hero = start(steps[0]);
    textStart.step = start(steps[1]);
  }

  // Transforma a rolagem em um número: 0 = primeira cena, 1.5 = entre a segunda e a terceira
  function scrollPosition() {
    const scrolled = -stage.getBoundingClientRect().top;
    let i = 0;
    while (i < stepTops.length - 2 && scrolled >= stepTops[i + 1]) i++;
    const size = stepTops[i + 1] - stepTops[i];
    return clamp(i + (scrolled - stepTops[i]) / size, 0, scenes.length - 1);
  }

  function sceneAt(position) {
    const i = Math.min(Math.floor(position), scenes.length - 2);
    // Cada cena entra, fica parada para dar tempo de ler e só então começa a próxima
    const raw = clamp((position - i - 0.2) / 0.62, 0, 1);
    const t = calm.matches ? Math.round(raw) : raw * raw * (3 - 2 * raw);
    const a = scenes[i];
    const b = scenes[i + 1];
    return blend(a, b, t);
  }

  const target = new T.Vector3();
  const upAxis = new T.Vector3(0, 1, 0);

  // Pedaço da tela para a Cogni, sem ficar atrás do menu nem do texto
  function frameFor(pose) {
    // Celular deitado: sempre do lado direito
    if (isShort.matches) return { area: [0.46, 0.76], shift: [-0.24, -0.07] };
    if (isWide.matches) return pose;
    // Celular em pé: do fim do menu até onde o texto começa (padding-top do .step)
    const top = 62 / view.height;
    const bottom = lerp(textStart.hero, textStart.step, clamp(pose.text, 0, 1));
    return { area: [0.96, bottom - top], shift: [0, 0.5 - (top + bottom) / 2] };
  }

  function placeCamera(pose) {
    const { area: [areaX, areaY], shift: [shiftX, shiftY] } = frameFor(pose);
    const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(
      pose.size[1] / (2 * half * areaY),
      pose.size[0] / (2 * half * camera.aspect * areaX),
    );
    target.set(...pose.target).applyAxisAngle(upAxis, cogni.root.rotation.y);
    camera.position.set(
      target.x,
      target.y + Math.sin(pose.pitch) * distance,
      target.z + Math.cos(pose.pitch) * distance,
    );
    camera.lookAt(target);
    camera.setViewOffset(view.width, view.height, shiftX * view.width, shiftY * view.height, view.width, view.height);
    return distance;
  }

  // Os olhos piscam algumas vezes antes de ficar acesos, como uma tela ligando
  function flicker(power, time) {
    if (calm.matches || power > 0.9) return power;
    return power * (Math.sin(time * 47) + Math.sin(time * 31) > -0.4 ? 1 : 0.15);
  }

  function fadeCaptions(position) {
    steps.forEach((step, i) => {
      // No celular o texto que sai passa por cima do robô, então ele some mais rápido
      const isLeaving = position > i && !isWide.matches;
      const hold = isLeaving ? 0.03 : 0.12;
      const fade = isLeaving ? 7 : 2.4;
      const visible = clamp(1 - Math.max(0, Math.abs(position - i) - hold) * fade, 0, 1);
      step.style.setProperty("--shown", visible.toFixed(3));
      step.classList.toggle("is-away", visible < 0.05);
      step.classList.toggle("is-on", visible > 0.6);
    });
  }

  // Em computador mais fraco, baixa a resolução do 3D para o movimento não travar
  function watchSpeed(delta) {
    speed.frames++;
    speed.time += delta;
    if (speed.frames < 45) return;
    const isSlow = speed.time / speed.frames > 1 / 27;
    speed.frames = 0;
    speed.time = 0;
    if (isSlow && !studio.simplify() && speed.quality > 0.6) {
      speed.quality *= 0.8;
      resize();
    }
  }

  function animate(now) {
    if (!running) return;
    requestAnimationFrame(animate);
    const time = now / 1000;
    // Tempo desde o último quadro, para a velocidade ser igual em qualquer tela
    const delta = Math.min(time - lastTime, 0.1);
    lastTime = time;
    if (needsResize) {
      needsResize = false;
      resize();
    }
    watchSpeed(delta);
    drift.speed = lerp(drift.speed, now - drift.movedAt < 5000 ? 1 : 0, 1 - Math.exp(-1.5 * delta));
    if (!calm.matches && drift.speed > 0.02) drift.time += delta * drift.speed;
    const ease = (speed) => 1 - Math.exp(-speed * delta);
    const position = scrollPosition();
    const goal = sceneAt(position);
    fadeCaptions(position);

    // A cena persegue a rolagem com uma pequena folga, para o movimento ficar macio
    current = current ? blend(current, goal, calm.matches ? 1 : ease(8)) : goal;

    if (!drag.active && now - drag.releasedAt > 1200) drag.yaw = lerp(drag.yaw, 0, ease(3));
    pointer.lookX = calm.matches ? 0 : lerp(pointer.lookX, pointer.x, ease(6));
    pointer.lookY = calm.matches ? 0 : lerp(pointer.lookY, pointer.y, ease(6));

    cogni.root.rotation.y = current.yaw + drag.yaw;
    cogni.pose(current.open, Object.fromEntries(SHIFTED_PARTS.map((name) => [name, current[name]])), drift.time);
    const headTurn = calm.matches ? 0 : pointer.lookX * 0.16 * (1 - current.open);
    cogni.parts.head.rotation.y = headTurn;
    cogni.parts.screen.rotation.y = headTurn;
    // Tela e cabeça giram juntas em volta do pescoço
    cogni.parts.screen.position.x = Math.sin(headTurn) * cogni.parts.screen.position.z * (1 - current.open);

    for (const button of cogni.buttons) {
      const isLit = lit.name === button.name && now < lit.until;
      const isHovered = hovered === button.name && !api.onPress;
      button.press = lerp(button.press, isLit || isHovered ? 1 : 0, ease(18));
      button.cap.position.z = 0.14 - button.press * 0.07;
      button.material.emissive.set(button.color).multiplyScalar(current.glow + button.press * (isLit ? 1.5 : 0.6));
    }

    let open = 1;
    if (!calm.matches && time > blinkAt) {
      const phase = (time - blinkAt) / 0.22;
      open = phase < 1 ? Math.abs(phase * 2 - 1) : 1;
      if (phase >= 1) blinkAt = time + 2 + Math.random() * 4;
    }
    const label = api.onPress ? expression.text : cogni.buttons.find((button) => button.name === hovered)?.label ?? "";
    const { mood } = expression;
    face.draw({ lookX: pointer.lookX, lookY: pointer.lookY, open, label, mood });
    medals.update(position > steps.length - 1.25, delta, calm.matches);

    // Na primeira vez, a luz sobe aos poucos
    if (!wokeAt) wokeAt = time;
    const wake = calm.matches ? 1 : clamp((time - wokeAt - 0.25) / 1.1, 0, 1);
    const eyes = flicker(current.eyes * wake, time);
    const dark = clamp(1 - current.back[0] / 0.2, 0, 1);
    // Acima de 1 a cor estoura de propósito: é isso que o brilho pega
    cogni.glass.material.emissive.setRGB(lerp(1, 0.7, dark), 1, lerp(1, 1.45, dark)).multiplyScalar(0.05 + eyes * (1.05 + 0.65 * dark));
    holder.style.setProperty("--scrim", current.scrim.toFixed(2));
    studio.apply({ ...current, rim: current.rim * wake, glow: current.glow * wake }, eyes, drift.time, placeCamera(current), dark);

    // Só desenha quando algo mudou. Com tudo parado, a placa de vídeo descansa
    const picture = [
      pictureSize, drift.time, medals.clock(), wake, eyes, open, label, mood, cogni.root.rotation.y, pointer.lookX, pointer.lookY,
      ...cogni.buttons.map((button) => button.press), ...Object.values(current).flat(),
    ].map((value) => (typeof value === "number" ? value.toFixed(3) : value)).join("|");
    if (picture === lastPicture) return;
    lastPicture = picture;
    studio.render();
    // Só na segunda cena, e só com espaço em volta do robô
    const nearLoose = clamp(1 - (Math.abs(position - 1) - 0.12) * 5, 0, 1);
    labels.update(isWide.matches && !isShort.matches ? nearLoose * clamp(current.open * 2 - 1, 0, 1) : 0, view);
  }

  // Ao rolar, o robô sai de baixo do mouse: a tela volta a mostrar os olhos
  window.addEventListener("scroll", () => {
    hovered = null;
    drift.movedAt = performance.now();
  }, { passive: true });

  const raycaster = new T.Raycaster();
  const mouse = new T.Vector2();

  function buttonAt(event) {
    const rect = holder.getBoundingClientRect();
    mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(cogni.buttons.map((button) => button.hit))[0];
    return hit ? hit.object.userData.button : null;
  }

  window.addEventListener("pointermove", (event) => {
    drift.movedAt = performance.now();
    if (event.pointerType === "mouse") {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    }
    if (drag.active) {
      const distance = event.clientX - drag.startX;
      drag.moved = Math.max(drag.moved, Math.abs(distance));
      drag.yaw = drag.startYaw + distance * 0.008;
    }
  }, { passive: true });

  stage.addEventListener("pointermove", (event) => {
    if (isLost || drag.active || event.pointerType !== "mouse") return;
    hovered = event.target.closest("a, button") ? null : buttonAt(event);
    stage.style.cursor = hovered ? "pointer" : "";
  });

  stage.addEventListener("pointerdown", (event) => {
    if (isLost || event.button !== 0 || event.target.closest("a, button, .caption")) return;
    Object.assign(drag, { active: true, moved: 0, startX: event.clientX, startYaw: drag.yaw });
    hovered = buttonAt(event);
  });

  function release(event) {
    if (!drag.active) return;
    drag.active = false;
    drag.releasedAt = performance.now();
    const pressed = drag.moved < 8 && event.type === "pointerup" ? buttonAt(event) : null;
    if (event.pointerType !== "mouse") setTimeout(() => { hovered = null; }, 500);
    if (!pressed) return;
    if (api.onPress) {
      api.onPress(pressed);
      return;
    }
    // Um instante para dar tempo de ver o botão descer
    setTimeout(() => document.querySelector(`[data-button="${pressed}"]`).click(), 180);
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  // Passar pelo menu também aperta o botão da Cogni, inclusive pelo teclado
  document.querySelectorAll("[data-button]").forEach((link) => {
    const show = () => { hovered = link.dataset.button; };
    const hide = () => { hovered = null; };
    link.addEventListener("pointerenter", show);
    link.addEventListener("pointerleave", hide);
    link.addEventListener("focus", show);
    link.addEventListener("blur", hide);
  });

  // Só gasta placa de vídeo quando a Cogni está na tela
  new IntersectionObserver((entries) => {
    if (isLost) return;
    const shouldRun = entries.at(-1).isIntersecting;
    if (shouldRun && !running) {
      running = true;
      lastTime = performance.now() / 1000;
      requestAnimationFrame(animate);
    } else if (!shouldRun) {
      running = false;
    }
  }).observe(stage);

  resize();
  new ResizeObserver(() => { needsResize = true; }).observe(holder);
  // Se um texto mudar de tamanho (fonte que chegou depois, jogo aberto), as cenas acompanham
  new ResizeObserver(measureSteps).observe(stage);

  // Se a placa de vídeo cair, volta para a imagem parada
  renderer.domElement.addEventListener("webglcontextlost", () => {
    running = false;
    isLost = true;
    renderer.domElement.remove();
    labels.remove();
    stage.style.cursor = "";
    document.documentElement.classList.remove("has-3d");
    window.dispatchEvent(new Event("stagelost"));
  });
})();
