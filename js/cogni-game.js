// Jogo da memória: a Cogni pisca os botões numa ordem e a pessoa repete.
// Dá para jogar clicando no robô, nos botões da tela ou com as teclas 1 a 4.

(() => {
  const stage = window.CogniStage;
  const step = document.querySelector(".step-bright");
  const play = document.querySelector(".game-play");
  const game = document.querySelector(".game");
  if (!stage || !game) return;

  const status = game.querySelector(".game-status");
  const best = game.querySelector(".game-best");
  const sound = game.querySelector(".game-sound");
  const again = game.querySelector(".game-again");
  const pads = [...game.querySelectorAll("[data-pad]")];
  const NAMES = pads.map((pad) => pad.dataset.pad);
  const TONES = { green: 392, yellow: 494, blue: 587, red: 330 };

  let sequence = [];
  let expected = 0;
  let isListening = false;
  let round = 0; // muda quando o jogo recomeça ou fecha, para cancelar o que ainda estava na fila
  let audio = null;
  let record = 0;
  try { record = Number(localStorage.getItem("cogni-recorde")) || 0; } catch {}

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function beep(frequency, duration = 0.28) {
    if (!audio || sound.getAttribute("aria-pressed") !== "true") return;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.16, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  }

  function light(name, ms) {
    stage.press(name, ms);
    beep(TONES[name]);
    const pad = pads[NAMES.indexOf(name)];
    pad.classList.add("is-lit");
    setTimeout(() => pad.classList.remove("is-lit"), ms);
  }

  function showRecord() {
    best.textContent = record ? `Seu recorde: ${record}` : "";
  }

  async function nextTurn(id) {
    isListening = false;
    sequence.push(NAMES[Math.floor(Math.random() * NAMES.length)]);
    status.textContent = `Rodada ${sequence.length}. Olha a ordem.`;
    stage.face({ mood: "", text: String(sequence.length) });
    await wait(900);
    // Fica um pouco mais rápido a cada rodada
    const pace = Math.max(260, 520 - sequence.length * 22);
    for (const name of sequence) {
      if (id !== round) return;
      light(name, pace);
      await wait(pace + 180);
    }
    if (id !== round) return;
    expected = 0;
    isListening = true;
    status.textContent = "Sua vez.";
    stage.face({ mood: "", text: "" });
  }

  async function press(name) {
    if (!isListening) return;
    const id = round;
    light(name, 220);
    if (name !== sequence[expected]) {
      isListening = false;
      const score = sequence.length - 1;
      beep(150, 0.6);
      stage.face({ mood: "sad", text: "" });
      const isRecord = score > record;
      if (isRecord) {
        record = score;
        try { localStorage.setItem("cogni-recorde", String(record)); } catch {}
      }
      status.textContent = `Errou. Você acertou ${score} ${score === 1 ? "rodada" : "rodadas"}${isRecord ? ", seu novo recorde" : ""}.`;
      showRecord();
      again.hidden = false;
      return;
    }
    expected++;
    if (expected < sequence.length) return;
    isListening = false;
    status.textContent = "Acertou!";
    stage.face({ mood: "happy", text: "" });
    await wait(1000);
    if (id === round) nextTurn(id);
  }

  function start() {
    round++;
    sequence = [];
    again.hidden = true;
    showRecord();
    nextTurn(round);
  }

  function open() {
    step.classList.add("is-playing-game");
    game.hidden = false;
    stage.onPress = press;
    status.focus({ preventScroll: true });
    start();
  }

  function close(shouldFocus = true) {
    if (game.hidden) return;
    round++;
    isListening = false;
    step.classList.remove("is-playing-game");
    game.hidden = true;
    stage.onPress = null;
    stage.face({ mood: "", text: "" });
    if (shouldFocus) play.focus({ preventScroll: true });
  }

  play.addEventListener("click", open);
  again.addEventListener("click", () => {
    status.focus({ preventScroll: true });
    start();
  });
  game.querySelector(".game-close").addEventListener("click", () => close());
  pads.forEach((pad) => pad.addEventListener("click", () => press(pad.dataset.pad)));
  sound.addEventListener("click", () => {
    const isOn = sound.getAttribute("aria-pressed") !== "true";
    audio ??= new AudioContext();
    sound.setAttribute("aria-pressed", String(isOn));
    beep(494);
  });
  window.addEventListener("keydown", (event) => {
    if (game.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape") close();
    const index = Number(event.key) - 1;
    if (NAMES[index] && !event.repeat) press(NAMES[index]);
  });
  // Rolou para outra parte da página: o jogo fecha sozinho
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) close(false);
  }, { threshold: 0.35 }).observe(step);
  // Sem placa de vídeo no meio do caminho, o jogo também sai
  window.addEventListener("stagelost", () => close(false));
})();
