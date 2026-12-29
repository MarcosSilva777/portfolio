// Superfícies da Cogni, desenhadas por código: tinta com marca de pincel, MDF, placa e metal.
// Nada aqui é foto. Cada função devolve texturas prontas para os materiais do cogni-model.js.

window.CogniTextures = (() => {
  const T = THREE;

  // Ruído suave que se repete sem emenda. Sempre igual, para o robô não mudar a cada visita
  function noise(u, v, cellsU, cellsV, seed) {
    const at = (x, y) => {
      const n = Math.sin((x % cellsU) * 127.1 + (y % cellsV) * 311.7 + seed * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const x = u * cellsU;
    const y = v * cellsV;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const sx = (x - x0) ** 2 * (3 - 2 * (x - x0));
    const sy = (y - y0) ** 2 * (3 - 2 * (y - y0));
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  }

  function toTexture(canvas, { isColor = false, repeat = 1 } = {}) {
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
    texture.anisotropy = 8;
    if (isColor) texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }

  function newCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // height(u, v) vira relevo (normal) e shine(u, v, altura) vira brilho (roughness)
  function surface(size, repeat, strength, height, shine) {
    // Textura menor tem pixels maiores: compensa, para o relevo ser igual no celular
    const slope = strength * (size / 512);
    const heights = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) heights[y * size + x] = height(x / size, y / size);
    }
    const normalCanvas = newCanvas(size, size);
    const roughCanvas = newCanvas(size, size);
    const normalCtx = normalCanvas.getContext("2d");
    const roughCtx = roughCanvas.getContext("2d");
    const normals = normalCtx.createImageData(size, size);
    const rough = roughCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const dx = (heights[y * size + ((x + 1) % size)] - heights[y * size + ((x + size - 1) % size)]) * slope;
        const dy = (heights[((y + 1) % size) * size + x] - heights[((y + size - 1) % size) * size + x]) * slope;
        const length = Math.hypot(dx, dy, 1);
        normals.data[i * 4] = (-dx / length * 0.5 + 0.5) * 255;
        normals.data[i * 4 + 1] = (dy / length * 0.5 + 0.5) * 255;
        normals.data[i * 4 + 2] = (1 / length * 0.5 + 0.5) * 255;
        normals.data[i * 4 + 3] = 255;
        rough.data[i * 4] = rough.data[i * 4 + 1] = rough.data[i * 4 + 2] = shine(x / size, y / size, heights[i]) * 255;
        rough.data[i * 4 + 3] = 255;
      }
    }
    normalCtx.putImageData(normals, 0, 0);
    roughCtx.putImageData(rough, 0, 0);
    return { normalMap: toTexture(normalCanvas, { repeat }), roughnessMap: toTexture(roughCanvas, { repeat }) };
  }

  // Tinta brilhante passada com pincel: riscos longos e a casquinha da tinta por cima
  function paint(size) {
    return surface(size, 0.34, 5,
      (u, v) => 0.3 * noise(u, v, 4, 110, 1) + 0.16 * noise(u, v, 9, 210, 2) + 0.42 * noise(u, v, 46, 46, 3) + 0.2 * noise(u, v, 100, 100, 4),
      (u, v, h) => 0.62 + 0.26 * noise(u, v, 5, 7, 5) + 0.2 * h);
  }

  // Madeira pintada dos braços: os veios aparecem por baixo da tinta
  function grain(size) {
    return surface(size, 0.42, 9,
      (u, v) => {
        const wave = v + 0.012 * noise(u, v, 3, 6, 6);
        return 0.5 * noise(u, wave % 1, 5, 70, 7) ** 2 + 0.3 * noise(u, wave % 1, 11, 170, 8) + 0.14 * noise(u, v, 90, 90, 9);
      },
      (u, v, h) => 0.66 + 0.2 * noise(u, v, 6, 9, 10) + 0.18 * h);
  }

  // MDF sem pintura: cor de papelão, com fibras bem finas
  function mdf(size) {
    const canvas = newCanvas(size, size);
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const tone = 0.8 + 0.16 * noise(u, v, 4, 4, 11) + 0.12 * noise(u, v, 60, 140, 12) + 0.12 * noise(u, v, 190, 190, 13);
        const i = (y * size + x) * 4;
        image.data[i] = 196 * tone;
        image.data[i + 1] = 148 * tone;
        image.data[i + 2] = 96 * tone;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return toTexture(canvas, { isColor: true, repeat: 0.4 });
  }

  // Placa ESP32: trilhas, furos dourados e as letrinhas brancas
  function board() {
    const canvas = newCanvas(1000, 420);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#11161b";
    ctx.fillRect(0, 0, 1000, 420);
    ctx.strokeStyle = "#1d2a30";
    ctx.lineWidth = 4;
    for (let i = 0; i < 30; i++) {
      const x = 80 + (i % 15) * 60;
      const isTop = i < 15;
      const bend = 70 + ((i * 37) % 80);
      ctx.beginPath();
      ctx.moveTo(x, isTop ? 34 : 386);
      ctx.lineTo(x, isTop ? bend : 420 - bend);
      ctx.lineTo(x + (i % 2 ? 34 : -34), isTop ? bend + 34 : 386 - bend);
      ctx.lineTo(x + (i % 2 ? 120 : -120), isTop ? bend + 34 : 386 - bend);
      ctx.stroke();
    }
    const labels = ["3V3", "EN", "VP", "VN", "34", "35", "32", "33", "25", "26", "27", "14", "12", "13", "GND"];
    ctx.font = "700 17px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 15; i++) {
      const x = 80 + i * 60;
      for (const y of [34, 386]) {
        ctx.fillStyle = "#d3a548";
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#cfd6da";
      ctx.fillText(labels[i], x, 70);
      ctx.fillText(labels[14 - i], x, 362);
    }
    return toTexture(canvas, { isColor: true });
  }

  // Tampinha de metal do chip, com o nome gravado
  function shield() {
    const canvas = newCanvas(312, 264);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#c4c9cd";
    ctx.fillRect(0, 0, 312, 264);
    ctx.fillStyle = "#6c747b";
    ctx.font = "700 50px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ESP32", 156, 110);
    for (const [y, width] of [[142, 170], [166, 130], [190, 150]]) ctx.fillRect(156 - width / 2, y, width, 7);
    ctx.strokeStyle = "#a4abb1";
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, 288, 240);
    return toTexture(canvas, { isColor: true });
  }

  return { paint, grain, mdf, board, shield };
})();
