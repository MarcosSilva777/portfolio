// A tela da Cogni: um desenho de 128x64 pixels, o mesmo tamanho de uma telinha OLED comum.
// Mostra os olhos ou, quando alguém passa por um botão, o nome da seção.

window.CogniFace = (() => {
  const WIDTH = 128;
  const HEIGHT = 64;
  const LIGHT = "#a9d8ff";
  const ZOOM = 6; // cada pixel da telinha vira um quadradinho de 6x6, com um vão escuro em volta

  function create() {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");

    const panel = document.createElement("canvas");
    panel.width = WIDTH * ZOOM;
    panel.height = HEIGHT * ZOOM;
    const panelCtx = panel.getContext("2d");
    panelCtx.imageSmoothingEnabled = false;
    const texture = new THREE.CanvasTexture(panel);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    // Aumenta o desenho e risca os vãos entre os pixels, como numa OLED vista de perto
    function drawPanel() {
      panelCtx.drawImage(canvas, 0, 0, panel.width, panel.height);
      panelCtx.fillStyle = "rgba(0, 0, 0, 0.55)";
      for (let x = 0; x < WIDTH; x++) panelCtx.fillRect(x * ZOOM, 0, 1, panel.height);
      for (let y = 0; y < HEIGHT; y++) panelCtx.fillRect(0, y * ZOOM, panel.width, 1);
    }

    let lastDrawn = "";

    // Olho em arco, com a parte de baixo curvada, igual ao do robô
    function drawEye(x, y, open) {
      const w = 30;
      const h = Math.max(3, 36 * open);
      const top = y - h / 2;
      const radius = Math.min(w / 2, h);
      ctx.beginPath();
      ctx.moveTo(x - w / 2, top + h);
      ctx.lineTo(x - w / 2, top + radius);
      ctx.quadraticCurveTo(x - w / 2, top, x, top);
      ctx.quadraticCurveTo(x + w / 2, top, x + w / 2, top + radius);
      ctx.lineTo(x + w / 2, top + h);
      ctx.quadraticCurveTo(x, top + h - 9 * open, x - w / 2, top + h);
      ctx.fill();
    }

    // Olho feliz é um arco para cima. Triste é o olho caído, com a pálpebra inclinada
    function drawMood(x, y, mood, side) {
      if (mood === "happy") {
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.strokeStyle = LIGHT;
        ctx.beginPath();
        ctx.arc(x, y + 8, 13, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        return;
      }
      drawEye(x, y + 5, 0.75);
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 20);
      ctx.lineTo(x + 18, y - 20);
      ctx.lineTo(x + 18, y + (side > 0 ? 6 : -10));
      ctx.lineTo(x - 18, y + (side > 0 ? -10 : 6));
      ctx.fill();
      ctx.fillStyle = LIGHT;
    }

    function draw({ lookX = 0, lookY = 0, open = 1, label = "", mood = "" }) {
      const x = Math.round(lookX * 12);
      const y = Math.round(lookY * 7);
      const eyelid = Math.round(open * 10) / 10;

      // Só redesenha (e reenvia para a placa de vídeo) quando algo mudou
      const key = `${x}|${y}|${eyelid}|${label}|${mood}`;
      if (key === lastDrawn) return;
      lastDrawn = key;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = LIGHT;

      if (label) {
        ctx.font = '700 25px "Anybody", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, WIDTH / 2, HEIGHT / 2 + 1, WIDTH - 8);
      } else if (mood) {
        drawMood(43 + x, 32 + y, mood, -1);
        drawMood(85 + x, 32 + y, mood, 1);
      } else {
        drawEye(43 + x, 32 + y, eyelid);
        drawEye(85 + x, 32 + y, eyelid);
      }
      drawPanel();
      texture.needsUpdate = true;
    }

    draw({});
    return { texture, draw };
  }

  return { create };
})();
