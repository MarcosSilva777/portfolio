// As duas medalhas de verdade (Tech Week e III SIPIC). Caem no pescoço da Cogni na cena final.

window.CogniMedals = (() => {
  const T = THREE;
  const DROP = 7;        // altura de onde elas caem
  const DURATION = 1.1;  // segundos

  function draw(width, height, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext("2d"));
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  function write(ctx, text, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.font = `800 ${size}px "Atkinson Hyperlegible Next", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  const goldFace = () => draw(512, 548, (ctx) => {
    ctx.fillStyle = "#e3b341";
    ctx.fillRect(0, 0, 512, 548);
    // Raios que saem do centro, como no relevo da medalha
    for (let i = 0; i < 120; i++) {
      const angle = (i / 120) * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? "#c08a1e" : "#f6d678";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(256, 290);
      ctx.lineTo(256 + Math.cos(angle) * 420, 290 + Math.sin(angle) * 420);
      ctx.stroke();
    }
    ctx.fillStyle = "#1c1a18";
    ctx.beginPath();
    ctx.arc(256, 290, 206, 0, Math.PI * 2);
    ctx.fill();
    // Louros em volta
    ctx.fillStyle = "#c99a3c";
    for (let i = 0; i < 38; i++) {
      const angle = -Math.PI / 2 + 0.35 + (i / 37) * (Math.PI * 2 - 0.7);
      ctx.save();
      ctx.translate(256 + Math.cos(angle) * 180, 290 + Math.sin(angle) * 180);
      ctx.rotate(angle + (i % 2 ? 0.7 : -0.7));
      ctx.fillRect(-13, -4, 26, 8);
      ctx.restore();
    }
    write(ctx, "1º LUGAR", 256, 205, 54, "#f4f1ea");
    write(ctx, "TECH WEEK", 256, 268, 54, "#f4f1ea");
    write(ctx, "UNASP", 256, 334, 72, "#ffffff");
    write(ctx, "2026", 256, 398, 46, "#e3b341");
  });

  const redFace = () => draw(512, 512, (ctx) => {
    const glow = ctx.createRadialGradient(230, 210, 20, 256, 256, 260);
    glow.addColorStop(0, "#b3222b");
    glow.addColorStop(1, "#5c0d14");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#e9b25c";
    ctx.lineWidth = 7;
    for (const turn of [0.5, -0.5]) {
      ctx.beginPath();
      ctx.ellipse(256, 236, 104, 40, turn, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#e9b25c";
    ctx.beginPath();
    ctx.arc(256, 236, 20, 0, Math.PI * 2);
    ctx.fill();
    write(ctx, "III SIPIC 2026", 256, 116, 54, "#f0c47a");
    write(ctx, "UNASP", 256, 392, 78, "#f0c47a");
  });

  const ribbonFace = (color, text, accent) => draw(128, 512, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(10, 470, 60, -1.2, 1);
    ctx.stroke();
    ctx.translate(64, 220);
    ctx.rotate(-Math.PI / 2);
    write(ctx, text, 0, 4, 64, "#ffffff");
  });

  // Tira de fita entre dois pontos, com a estampa repetida no comprimento
  function strip(from, to, width) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const half = width / 2;
    const geometry = new T.PlaneGeometry(1, 1);
    const position = geometry.attributes.position;
    [[from, -half], [from, half], [to, -half], [to, half]].forEach(([point, x], i) => position.setXYZ(i, point[0] + x, point[1], point[2]));
    const uv = geometry.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setY(i, i < 2 ? length / (width * 4) : 0);
    geometry.computeVertexNormals();
    return geometry;
  }

  function add(group, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function createRibbon(group, texture, spread, end, z) {
    texture.wrapT = T.RepeatWrapping;
    const cloth = new T.MeshStandardMaterial({ map: texture, roughness: 0.62, side: T.DoubleSide });
    for (const side of [-1, 1]) {
      const top = [side * spread, 2.205, z];
      add(group, strip(top, [end[0] + side * 0.07, end[1], z + 0.02 + side * 0.006], 0.25), cloth);
      add(group, strip([side * spread, 2.21, 0.62], top, 0.25), cloth);
    }
  }

  // Penduradas abaixo dos botões, para eles continuarem clicáveis
  function hang(group, x, y, z) {
    const medal = new T.Group();
    medal.position.set(x, y, z);
    medal.scale.set(1.28, 1.28, 1);
    group.add(medal);
    return medal;
  }

  function createGold() {
    const group = new T.Group();
    createRibbon(group, ribbonFace("#1f3fae", "TECH WEEK", "#f2b632"), 0.78, [-0.86, -0.66], 0.875);
    const gold = new T.MeshStandardMaterial({ color: 0xd9a531, roughness: 0.28, metalness: 1 });
    const medal = hang(group, -0.86, -1.32, 0.93);
    add(medal, new T.RoundedBoxGeometry(0.9, 0.97, 0.07, 3, 0.03), gold);
    add(medal, new T.RoundedBoxGeometry(0.42, 0.1, 0.06, 3, 0.03), gold, 0, 0.5, 0);
    add(medal, new T.PlaneGeometry(0.84, 0.9), new T.MeshStandardMaterial({ map: goldFace(), roughness: 0.32, metalness: 0.45 }), 0, 0, 0.0365);
    return group;
  }

  function createBronze() {
    const group = new T.Group();
    createRibbon(group, ribbonFace("#a3141f", "UNASP", "#e07a2c"), 0.42, [0.34, -0.72], 0.9);
    const bronze = new T.MeshStandardMaterial({ color: 0x8a5f3e, roughness: 0.32, metalness: 1 });
    const medal = hang(group, 0.38, -1.36, 0.96);
    const disc = new T.CylinderGeometry(0.4, 0.4, 0.07, 48);
    disc.rotateX(Math.PI / 2);
    add(medal, disc, bronze);
    // Moldura trançada: argolas inclinadas em volta
    const knot = new T.TorusGeometry(0.095, 0.024, 8, 20);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const mesh = add(medal, knot, bronze, Math.cos(angle) * 0.43, Math.sin(angle) * 0.43);
      mesh.rotation.z = angle + 0.7;
      mesh.scale.set(0.62, 1.25, 1);
    }
    add(medal, new T.CircleGeometry(0.37, 48), new T.MeshStandardMaterial({ map: redFace(), roughness: 0.22, metalness: 0.1 }), 0, 0, 0.037);
    return group;
  }

  function bounce(t) {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t - 1.5 / 2.75) ** 2 + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t - 2.25 / 2.75) ** 2 + 0.9375;
    return 7.5625 * (t - 2.625 / 2.75) ** 2 + 0.984375;
  }

  function create() {
    const root = new T.Group();
    // As demoras combinam com a ordem em que os prêmios aparecem no texto (css/stage.css)
    const medals = [{ group: createGold(), delay: 0.45 }, { group: createBronze(), delay: 0.95 }];
    medals.forEach((medal) => {
      medal.clock = 0;
      medal.group.visible = false;
      root.add(medal.group);
    });

    function update(isOn, delta, isCalm) {
      for (const medal of medals) {
        const { group, delay } = medal;
        const end = delay + DURATION;
        medal.clock = isCalm ? (isOn ? end : 0) : Math.min(end, Math.max(0, medal.clock + (isOn ? delta : -delta * 4)));
        const progress = Math.max(0, medal.clock - delay) / DURATION;
        group.visible = progress > 0;
        if (!group.visible) continue;
        group.position.y = (1 - bounce(progress)) * DROP;
        // Gira em volta do pescoço e vai parando
        group.rotation.z = Math.sin(progress * 13) * (1 - progress) * 0.05;
      }
    }

    return { root, update, clock: () => medals.reduce((sum, medal) => sum + medal.clock, 0) };
  }

  return { create };
})();
