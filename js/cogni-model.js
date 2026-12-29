// Constrói a Cogni em 3D. As medidas saíram da foto do robô de verdade:
// 100 pixels da foto = 1 unidade aqui. O chão fica em y = -3.81.

window.CogniModel = (() => {
  const T = THREE;

  // Posição de cada peça com o robô fechado (home) e aberto (open)
  const LAYOUT = {
    shell: { home: [0, 0, 0], open: [0, 0, -1.7] },
    panel: { home: [0, 0.03, 0.75], open: [0, 0.03, 4.6] },
    speaker: { home: [-1.02, 0.2, 0.55], open: [-1.02, 0.2, 2.35] },
    mic: { home: [0, -1.5, 0.62], open: [0, -1.5, 2.35] },
    camera: { home: [1.6, 1.71, 0.62], open: [1.6, 1.71, 2.35] },
    buttons: { home: [1.15, 0.21, 0.72], open: [1.15, 0.21, 2.35] },
    board: { home: [0.1, -0.75, -0.3], open: [0.1, -0.75, 0.55] },
    amp: { home: [-1.3, -1.35, -0.4], open: [-1.75, -1.5, 0.5] },
    head: { home: [0, 2.98, 0], open: [0, 3.95, -1.7] },
    screen: { home: [0, 2.98, 0.45], open: [0, 3.95, 1.5] },
  };

  // Ordem de encaixe na montagem: quem tem o número maior entra primeiro, a tampa entra por último
  const FIT_ORDER = { board: 0.6, amp: 0.6, shell: 0.52, speaker: 0.44, camera: 0.36, mic: 0.32, buttons: 0.24, head: 0.18, screen: 0.1, panel: 0 };
  const FIT_SPAN = Math.max(...Object.values(FIT_ORDER));

  const BUTTONS = [
    { name: "green", color: 0x12a150, x: -0.39, y: 0.39, label: "Cogni" },
    { name: "yellow", color: 0xe6a400, x: 0.39, y: 0.39, label: "Sobre" },
    { name: "blue", color: 0x1466e0, x: -0.39, y: -0.39, label: "Sites" },
    { name: "red", color: 0xe0282e, x: 0.39, y: -0.39, label: "Contato" },
  ];

  // De onde cada fio sai, em que pino da placa chega e o quanto ele abre para os lados
  const WIRES = [
    { from: "screen", at: [-0.3, -0.35, -0.12], pin: 0, color: 0xd92b2b, bow: -1.5 },
    { from: "screen", at: [-0.1, -0.35, -0.12], pin: 1, color: 0x17191c, bow: -1.1 },
    { from: "screen", at: [0.1, -0.35, -0.12], pin: 2, color: 0xf2b800, bow: -0.7 },
    { from: "screen", at: [0.3, -0.35, -0.12], pin: 3, color: 0x1e62d0, bow: -0.3 },
    { from: "speaker", at: [-0.25, -0.55, -0.3], to: "amp", end: [-0.2, 0.08, 0.2], color: 0xb3262b, bow: -0.3, thick: true },
    { from: "speaker", at: [-0.1, -0.6, -0.3], to: "amp", end: [-0.06, 0.08, 0.2], color: 0x17191c, bow: 0.1, thick: true },
    { from: "amp", at: [0.27, 0.12, 0.08], pin: 4, color: 0x7a5238, bow: 0.5 },
    { from: "amp", at: [0.27, 0, 0.08], pin: 5, color: 0x969ca2, bow: 0.3 },
    { from: "amp", at: [0.27, -0.12, 0.08], pin: 12, color: 0xf07a26, bow: 0.2 },
    { from: "buttons", at: [-0.39, 0.39, -0.42], pin: 6, color: 0x149a50, bow: 0.3 },
    { from: "buttons", at: [0.39, 0.39, -0.42], pin: 7, color: 0xf2b800, bow: 0.9 },
    { from: "buttons", at: [-0.39, -0.39, -0.42], pin: 8, color: 0x1e62d0, bow: 0.2 },
    { from: "buttons", at: [0.39, -0.39, -0.42], pin: 9, color: 0xd92b2b, bow: 0.8 },
    { from: "mic", at: [0, 0, -0.2], pin: 10, color: 0xf07a26, bow: 0.2 },
    { from: "camera", at: [0, 0, -0.2], pin: 11, color: 0x7d4bb3, bow: 1.4 },
  ];

  // Pino da placa de cada fio: [fileira, posição]. 1 é a fileira de cima e -1 a de baixo
  const PIN_SLOTS = [[1, 1], [1, 3], [1, 5], [1, 7], [1, 9], [1, 11], [-1, 3], [-1, 5], [-1, 7], [-1, 9], [-1, 11], [1, 13], [-1, 1]];

  function createMaterials(textureSize) {
    const paint = CogniTextures.paint(textureSize);
    const grain = CogniTextures.grain(textureSize);
    const relief = (amount) => new T.Vector2(amount, amount);
    return {
      // Preto brilhante passado com pincel: o corpo é liso, os braços mostram os veios
      black: new T.MeshPhysicalMaterial({
        color: 0x0e1012, roughness: 0.5, ...paint, normalScale: relief(0.07),
        clearcoat: 0.45, clearcoatRoughness: 0.2, clearcoatNormalMap: paint.normalMap, clearcoatNormalScale: relief(0.045),
      }),
      blackGrain: new T.MeshPhysicalMaterial({
        color: 0x101214, roughness: 0.55, ...grain, normalScale: relief(0.13),
        clearcoat: 0.3, clearcoatRoughness: 0.3, clearcoatNormalMap: grain.normalMap, clearcoatNormalScale: relief(0.08),
      }),
      white: new T.MeshStandardMaterial({ color: 0xeceae5, roughness: 0.72, ...grain, normalScale: relief(0.09) }),
      inside: new T.MeshStandardMaterial({ map: CogniTextures.mdf(textureSize), roughness: 0.9 }),
      plastic: new T.MeshStandardMaterial({ color: 0x101214, roughness: 0.4 }),
      rubber: new T.MeshStandardMaterial({ color: 0x131416, roughness: 0.62 }),
      earWhite: new T.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.42 }),
      paper: new T.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.92, ...paint, normalScale: relief(0.2), side: T.DoubleSide }),
      foam: new T.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.75 }),
      metal: new T.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 1 }),
      steel: new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 1 }),
      gold: new T.MeshStandardMaterial({ color: 0xe0b04c, roughness: 0.28, metalness: 1 }),
      pcb: new T.MeshStandardMaterial({ color: 0x0f1317, roughness: 0.42 }),
      board: new T.MeshStandardMaterial({ map: CogniTextures.board(), roughness: 0.42 }),
      terminal: new T.MeshStandardMaterial({ color: 0x2f8a55, roughness: 0.45 }),
      yellow: new T.MeshStandardMaterial({ color: 0xe3b21c, roughness: 0.45 }),
      shield: new T.MeshStandardMaterial({ map: CogniTextures.shield(), roughness: 0.34, metalness: 0.85 }),
      lens: new T.MeshPhysicalMaterial({ color: 0x05070b, roughness: 0.04, clearcoat: 1 }),
      glass: new T.MeshStandardMaterial({ color: 0x030405, roughness: 0.1 }),
    };
  }

  // Encaixa a textura pelo tamanho real da peça. Sem isso, ela estica nas peças compridas
  function fitTexture(geometry) {
    const { position, normal, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      if (nz >= nx && nz >= ny) uv.setXY(i, x, y);
      else if (nx >= ny) uv.setXY(i, z, y);
      else uv.setXY(i, x, z);
    }
    return geometry;
  }

  // Retângulo com os cantos cortados, a forma que se repete no robô inteiro
  function chamferedRect(width, height, cut, PathType = T.Shape) {
    const x = width / 2;
    const y = height / 2;
    const path = new PathType();
    path.moveTo(-x + cut, -y);
    path.lineTo(x - cut, -y);
    path.lineTo(x, -y + cut);
    path.lineTo(x, y - cut);
    path.lineTo(x - cut, y);
    path.lineTo(-x + cut, y);
    path.lineTo(-x, y - cut);
    path.lineTo(-x, -y + cut);
    path.closePath();
    return path;
  }

  function circleHole(x, y, radius) {
    const hole = new T.Path();
    hole.absarc(x, y, radius, 0, Math.PI * 2, true);
    return hole;
  }

  function extrude(shape, depth, bevel = 0.03) {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 14,
    });
    geometry.translate(0, 0, -depth / 2 + bevel);
    return fitTexture(geometry);
  }

  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const box = (w, h, d, r = 0.045) => fitTexture(new T.RoundedBoxGeometry(w, h, d, 3, r));

  // Peça torneada, virada para quem olha. Cada ponto é [raio, profundidade], do centro para fora
  function turned(points, segments = 56) {
    const geometry = new T.LatheGeometry(points.map(([radius, depth]) => new T.Vector2(radius, depth)).reverse(), segments);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  }

  // Cilindro deitado, com a frente virada para quem olha
  function disc(radiusFront, radiusBack, depth, segments = 40) {
    const geometry = new T.CylinderGeometry(radiusFront, radiusBack, depth, segments);
    geometry.rotateX(Math.PI / 2);
    return geometry;
  }

  function buildShell(m) {
    const group = new T.Group();

    const frame = chamferedRect(4.32, 4.32, 0.16);
    frame.holes.push(chamferedRect(3.98, 3.98, 0.1, T.Path));
    add(group, extrude(frame, 1.5), m.black, 0, 0.03, -0.08);
    add(group, extrude(chamferedRect(4.3, 4.3, 0.16), 0.14), m.black, 0, 0.03, -0.86);
    // Madeira sem pintura no fundo da caixa, como na foto da carcaça
    add(group, box(3.96, 3.96, 0.03, 0.01), m.inside, 0, 0.03, -0.77);

    const claw = new T.Shape();
    claw.moveTo(-0.29, 0.34);
    claw.lineTo(0.29, 0.34);
    claw.lineTo(0.29, -0.3);
    claw.lineTo(0.04, -0.3);
    claw.lineTo(0.04, -0.15);
    claw.lineTo(0.12, -0.15);
    claw.lineTo(0.12, 0.04);
    claw.lineTo(-0.1, 0.04);
    claw.lineTo(-0.1, -0.3);
    claw.lineTo(-0.29, -0.3);
    claw.closePath();
    const clawGeometry = extrude(claw, 0.62, 0.02);

    for (const side of [-1, 1]) {
      const x = side * 2.53;
      // Os blocos foram colados à mão: ficam um tiquinho tortos, como no robô de verdade
      add(group, box(0.7, 1.36, 1.0, 0.035), m.blackGrain, x, 0.93, -0.05).rotation.z = side * 0.008;
      add(group, box(0.6, 0.8, 0.86, 0.03), m.white, x, 0, -0.05);
      add(group, box(0.7, 1.46, 1.0, 0.035), m.blackGrain, x + side * 0.02, -0.99, -0.05).rotation.z = side * -0.012;
      const hand = add(group, clawGeometry, m.white, x, -1.93, -0.05);
      hand.rotation.y = side > 0 ? 0 : Math.PI;

      add(group, box(0.94, 1.36, 0.9, 0.03), m.white, side * 1.15, -2.79, -0.05);
      // Sapatinha de borracha, com a borda por fora da perna
      add(group, box(1.12, 0.62, 1.12, 0.1), m.rubber, side * 1.15, -3.5, -0.03);
      add(group, box(1.16, 0.07, 1.16, 0.03), m.rubber, side * 1.15, -3.2, -0.03);
    }
    return group;
  }

  // Tampa da frente, com os furinhos do som, dos botões, da câmera e do microfone
  function buildPanel(m) {
    const shape = chamferedRect(4.32, 4.32, 0.16);
    const rings = [[0, 1], [0.17, 6], [0.34, 12], [0.52, 18], [0.7, 23]];
    // Furos feitos com furadeira na mão: cada um sai um pouco do lugar
    const wobble = (n) => Math.sin(n * 12.9898) * 0.016;
    rings.forEach(([radius, count], ring) => {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + ring * 0.4;
        const n = ring * 31 + i;
        shape.holes.push(circleHole(-1.02 + Math.cos(angle) * radius + wobble(n), 0.17 + Math.sin(angle) * radius + wobble(n + 7), 0.05));
      }
    });
    BUTTONS.forEach((b) => {
      const hole = chamferedRect(0.39, 0.39, 0.01, T.Path);
      shape.holes.push(new T.Path(hole.getPoints().map((point) => point.add(new T.Vector2(1.15 + b.x, 0.18 + b.y)))));
    });
    shape.holes.push(circleHole(1.6, 1.68, 0.17));
    shape.holes.push(circleHole(0, -1.53, 0.1));

    const group = new T.Group();
    add(group, extrude(shape, 0.18, 0.025), m.black);
    return group;
  }

  function buildSpeaker(m) {
    const group = new T.Group();
    // Aro de metal, espuma da borda, cone de papel e a tampinha do meio
    add(group, turned([[0.76, 0.02], [0.88, 0.02], [0.9, 0], [0.9, -0.05], [0.84, -0.07], [0.5, -0.3], [0.44, -0.34]]), m.steel);
    add(group, turned([[0.74, 0.02], [0.76, 0.05], [0.86, 0.05], [0.87, 0.02]]), m.foam);
    add(group, turned([[0.62, 0], [0.64, 0.035], [0.68, 0.055], [0.72, 0.035], [0.75, 0.01]]), m.foam);
    add(group, turned([[0.2, -0.17], [0.3, -0.14], [0.42, -0.09], [0.54, -0.035], [0.63, 0.002]]), m.paper);
    add(group, turned([[0.001, -0.05], [0.09, -0.06], [0.17, -0.1], [0.23, -0.165]]), m.paper);
    add(group, disc(0.46, 0.46, 0.2, 56), m.plastic, 0, 0, -0.43);
    add(group, disc(0.36, 0.4, 0.05, 56), m.metal, 0, 0, -0.55);
    return group;
  }

  function buildButtons(m) {
    const group = new T.Group();
    const caps = BUTTONS.map((info) => {
      const button = new T.Group();
      button.position.set(info.x, info.y, 0);
      // Chave quadrada, com a chapinha de metal e os quatro rebites
      add(button, box(0.38, 0.38, 0.2, 0.02), m.plastic, 0, 0, -0.16);
      add(button, box(0.36, 0.36, 0.02, 0.008), m.metal, 0, 0, -0.055);
      for (const x of [-0.13, 0.13]) {
        for (const y of [-0.13, 0.13]) add(button, disc(0.028, 0.028, 0.03, 14), m.plastic, x, y, -0.04);
        add(button, box(0.04, 0.07, 0.2, 0.01), m.metal, x, 0.1, -0.34);
        add(button, box(0.04, 0.07, 0.2, 0.01), m.metal, x, -0.1, -0.34);
      }

      const material = new T.MeshPhysicalMaterial({ color: info.color, roughness: 0.36, clearcoat: 0.3, clearcoatRoughness: 0.22 });
      // Capinha com aba embaixo e o topo um pouco afundado
      const cap = add(button, turned([
        [0.001, 0.098], [0.1, 0.1], [0.125, 0.112], [0.142, 0.12], [0.155, 0.114], [0.162, 0.1],
        [0.166, -0.05], [0.17, -0.06], [0.186, -0.064], [0.19, -0.072], [0.19, -0.115], [0.185, -0.12],
      ], 44), material, 0, 0, 0.14);
      // Área de clique maior que o botão, para facilitar no celular
      const hit = new T.Mesh(disc(0.36, 0.36, 0.3, 16), new T.MeshBasicMaterial({ visible: false }));
      hit.position.z = 0.18;
      hit.userData.button = info.name;
      button.add(hit);
      group.add(button);
      return { ...info, cap, hit, material, press: 0 };
    });
    return { group, caps };
  }

  function buildBoard(m) {
    const group = new T.Group();
    add(group, box(2.5, 1.05, 0.07, 0.02), m.pcb);
    add(group, new T.PlaneGeometry(2.49, 1.04), m.board, 0, 0, 0.0365);
    // Módulo do ESP32: base preta, tampa de metal e a antena em zigue-zague
    add(group, box(1.08, 0.7, 0.04, 0.01), m.pcb, 0.7, 0, 0.055);
    add(group, box(0.76, 0.62, 0.09, 0.02), m.metal, 0.56, 0, 0.1);
    add(group, new T.PlaneGeometry(0.72, 0.58), m.shield, 0.56, 0, 0.1465);
    for (let i = 0; i < 5; i++) {
      add(group, box(0.02, 0.5, 0.008, 0.003), m.gold, 1.0 + i * 0.05, 0, 0.078);
      if (i < 4) add(group, box(0.07, 0.02, 0.008, 0.003), m.gold, 1.025 + i * 0.05, i % 2 ? -0.24 : 0.24, 0.078);
    }
    // Entrada USB, com a boca escura
    add(group, box(0.26, 0.34, 0.13, 0.03), m.metal, -1.18, 0, 0.1);
    add(group, box(0.02, 0.26, 0.07, 0.008), m.foam, -1.306, 0, 0.1);
    // Chips, capacitores e os dois botõezinhos
    add(group, box(0.26, 0.26, 0.05, 0.01), m.plastic, -0.42, 0.04, 0.06);
    add(group, box(0.18, 0.3, 0.06, 0.01), m.plastic, -0.76, 0, 0.065);
    for (let i = 0; i < 6; i++) {
      add(group, box(0.022, 0.05, 0.02, 0.004), m.metal, -0.52 + i * 0.04, 0.19, 0.045);
      add(group, box(0.022, 0.05, 0.02, 0.004), m.metal, -0.52 + i * 0.04, -0.11, 0.045);
    }
    for (const [x, y] of [[-0.18, 0.2], [-0.18, 0.1], [-0.18, 0], [-0.6, -0.22], [-0.48, -0.22], [-0.3, -0.24]]) {
      add(group, box(0.05, 0.035, 0.03, 0.006), m.inside, x, y, 0.05);
    }
    for (const y of [-0.27, 0.27]) {
      add(group, box(0.17, 0.13, 0.05, 0.01), m.metal, -0.95, y, 0.06);
      add(group, disc(0.035, 0.035, 0.03, 16), m.plastic, -0.95, y, 0.095);
    }

    const pinGeometry = box(0.045, 0.045, 0.26, 0.008);
    const pins = [];
    for (const y of [-0.44, 0.44]) add(group, box(2.28, 0.13, 0.09, 0.012), m.plastic, 0, y, 0.08);
    for (let i = 0; i < 15; i++) {
      const x = -1.05 + i * 0.15;
      add(group, pinGeometry, m.gold, x, 0.44, 0.17);
      add(group, pinGeometry, m.gold, x, -0.44, 0.17);
    }
    for (const [row, slot] of PIN_SLOTS) pins.push(new T.Vector3(-1.05 + slot * 0.15, row * 0.44, 0.2));
    return { group, pins };
  }

  // Plaquinha do som, com o borne verde onde os fios grossos do alto-falante são parafusados
  function buildAmp(m) {
    const group = new T.Group();
    add(group, box(0.62, 0.52, 0.05, 0.015), m.pcb);
    add(group, box(0.32, 0.2, 0.2, 0.015), m.terminal, -0.13, 0.1, 0.12);
    for (const x of [-0.2, -0.06]) add(group, disc(0.045, 0.045, 0.02, 18), m.metal, x, 0.1, 0.225);
    add(group, box(0.14, 0.14, 0.05, 0.01), m.plastic, -0.05, -0.13, 0.05);
    add(group, box(0.07, 0.46, 0.08, 0.01), m.yellow, 0.26, 0, 0.05);
    return group;
  }

  // Mancha escura embaixo de cada pé: é o que faz o robô parecer apoiado no chão
  function buildFootShadows() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const fade = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
    fade.addColorStop(0, "rgba(0, 0, 0, 1)");
    fade.addColorStop(0.55, "rgba(0, 0, 0, 0.42)");
    fade.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 128);
    const material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, opacity: 0.55, depthWrite: false });
    const geometry = new T.PlaneGeometry(2.1, 2.1);
    geometry.rotateX(-Math.PI / 2);
    const group = new T.Group();
    for (const x of [-1.15, 1.15]) {
      const shadow = new T.Mesh(geometry, material);
      shadow.position.set(x, -3.8, -0.03);
      group.add(shadow);
    }
    return group;
  }

  function buildHead(m) {
    const group = new T.Group();
    const frame = chamferedRect(2.74, 1.64, 0.13);
    frame.holes.push(chamferedRect(2.36, 1.32, 0.05, T.Path));
    add(group, extrude(frame, 1.2), m.black, 0, 0, 0);
    add(group, extrude(chamferedRect(2.72, 1.62, 0.13), 0.12), m.black, 0, 0, -0.62);
    add(group, box(2.36, 1.32, 0.03, 0.01), m.inside, 0, 0, -0.54);

    // Orelhas com ranhuras, como as tampinhas brancas da foto
    const ear = new T.CylinderGeometry(0.4, 0.4, 0.2, 48);
    ear.rotateZ(Math.PI / 2);
    const rib = new T.BoxGeometry(0.19, 0.035, 0.04);
    for (const side of [-1, 1]) {
      add(group, ear, m.earWhite, side * 1.46, -0.02, 0);
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2;
        const mesh = add(group, rib, m.earWhite, side * 1.46, -0.02 + Math.sin(angle) * 0.4, Math.cos(angle) * 0.4);
        mesh.rotation.x = -angle;
      }
    }
    return group;
  }

  function buildScreen(m, faceTexture) {
    const group = new T.Group();
    const plate = chamferedRect(2.34, 1.3, 0.05);
    plate.holes.push(chamferedRect(1.5, 0.92, 0.01, T.Path));
    add(group, extrude(plate, 0.12, 0.02), m.white, 0, 0, 0);

    // A telinha OLED fica por cima da madeira, com a placa e os quatro furos aparecendo
    add(group, box(1.64, 1.1, 0.05, 0.02), m.pcb, 0, 0, 0.08);
    const ring = turned([[0.03, 0.012], [0.055, 0.012], [0.06, 0]], 24);
    for (const x of [-0.755, 0.755]) {
      for (const y of [-0.485, 0.485]) {
        add(group, ring, m.metal, x, y, 0.106);
        add(group, disc(0.032, 0.032, 0.01, 18), m.foam, x, y, 0.106);
      }
    }
    for (let i = 0; i < 4; i++) {
      add(group, disc(0.02, 0.026, 0.02, 12), m.metal, -0.12 + i * 0.08, 0.5, 0.11);
      add(group, box(0.02, 0.02, 0.006, 0.002), m.earWhite, -0.775, 0.1 - i * 0.07, 0.106);
    }
    for (const x of [-0.42, 0.42]) add(group, box(0.34, 0.05, 0.03, 0.008), m.plastic, x, -0.5, 0.115);
    add(group, box(1.46, 0.86, 0.045, 0.012), m.glass, 0, 0, 0.122);

    // Vidro que acende: reflete a luz do estúdio e brilha onde a textura tem desenho
    const glass = new T.Mesh(
      new T.PlaneGeometry(1.36, 0.68),
      new T.MeshStandardMaterial({ color: 0x020304, roughness: 0.1, emissive: 0xffffff, emissiveMap: faceTexture }),
    );
    glass.position.z = 0.1455;
    group.add(glass);
    return { group, glass };
  }

  function buildSmallPart(m, radius) {
    const group = new T.Group();
    add(group, turned([[radius * 0.7, 0.13], [radius * 0.78, 0.155], [radius * 0.94, 0.155], [radius, 0.14], [radius, -0.05]], 36), m.plastic);
    add(group, turned([[0.001, 0.14], [radius * 0.4, 0.133], [radius * 0.72, 0.115]], 36), m.lens);
    add(group, turned([[radius * 0.68, 0.128], [radius * 0.74, 0.14], [radius * 0.79, 0.15]], 36), m.metal);
    add(group, box(radius * 3, radius * 3, 0.06, 0.02), m.pcb, 0, 0, -0.08);
    return group;
  }

  // textureSize: 512 no computador e 256 no celular, para abrir rápido
  function create(faceTexture, textureSize = 512) {
    const materials = createMaterials(textureSize);
    const root = new T.Group();
    const board = buildBoard(materials);
    const buttons = buildButtons(materials);
    const screen = buildScreen(materials, faceTexture);

    const parts = {
      shell: buildShell(materials),
      panel: buildPanel(materials),
      speaker: buildSpeaker(materials),
      mic: buildSmallPart(materials, 0.085),
      camera: buildSmallPart(materials, 0.155),
      buttons: buttons.group,
      board: board.group,
      amp: buildAmp(materials),
      head: buildHead(materials),
      screen: screen.group,
    };
    Object.values(parts).forEach((part) => root.add(part));
    parts.shell.add(buildFootShadows());

    // Pontinha preta que encaixa no pino, uma em cada lado do fio
    const plugGeometry = box(0.1, 0.36, 0.1, 0.012);
    const wires = WIRES.map((wire) => {
      const material = new T.MeshStandardMaterial({ color: wire.color, roughness: 0.38 });
      const plugs = [add(root, plugGeometry, materials.plastic), add(root, plugGeometry, materials.plastic)];
      const mesh = new T.Mesh(new T.BoxGeometry(0.01, 0.01, 0.01), material);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      root.add(mesh);
      return { ...wire, mesh, plugs, start: new T.Vector3(...wire.at), end: wire.to ? new T.Vector3(...wire.end) : board.pins[wire.pin] };
    });

    const a = new T.Vector3();
    const b = new T.Vector3();
    const up = new T.Vector3(0, 1, 0);

    function placePlug(plug, tip, towards) {
      const direction = towards.clone().sub(tip).normalize();
      plug.quaternion.setFromUnitVectors(up, direction);
      plug.position.copy(tip).addScaledVector(direction, 0.15);
    }

    function updateWires() {
      for (const wire of wires) {
        a.copy(wire.start).add(parts[wire.from].position);
        b.copy(wire.end).add(parts[wire.to ?? "board"].position);
        const reach = Math.max(0.35, a.distanceTo(b) * 0.38);
        const downward = wire.end.y > 0 ? 1 : -1;
        // Os fios da tela e dos botões passam pela frente, para não atravessar o alto-falante nem a placa
        const isInFront = wire.from === "screen" || wire.from === "buttons";
        const curve = new T.CubicBezierCurve3(
          a.clone(),
          new T.Vector3(a.x + wire.bow * 0.5, a.y - (isInFront ? reach * 0.7 : 0.25), isInFront ? a.z + 0.15 : a.z - reach),
          new T.Vector3(b.x + wire.bow * 0.6, b.y + downward * reach * 0.7, b.z + reach * 0.55),
          b.clone(),
        );
        // Copia os pontos para a geometria que já existe, sem criar memória nova na placa de vídeo
        const tube = new T.TubeGeometry(curve, 40, wire.thick ? 0.044 : 0.03, 8, false);
        const { geometry } = wire.mesh;
        if (geometry.attributes.position?.count === tube.attributes.position.count) {
          for (const name of ["position", "normal"]) {
            geometry.attributes[name].copy(tube.attributes[name]);
            geometry.attributes[name].needsUpdate = true;
          }
          geometry.computeBoundingSphere();
        } else {
          geometry.dispose();
          wire.mesh.geometry = tube;
        }
        placePlug(wire.plugs[0], a, curve.v1);
        placePlug(wire.plugs[1], b, curve.v2);
      }
    }

    let lastPose = "";

    // amount: 0 = robô fechado, 1 = robô aberto.
    // shifts afasta algumas peças, para uma não cobrir a outra: { panel: [x, y, z], ... }
    // float é o tempo em segundos: com ele, as peças soltas flutuam de leve
    function pose(amount, shifts, float = 0) {
      const floating = amount > 0.02 ? float.toFixed(2) : "";
      const key = `${amount.toFixed(3)}|${floating}|${Object.values(shifts).flat().map((n) => n.toFixed(2))}`;
      if (key === lastPose) return;
      lastPose = key;

      Object.entries(LAYOUT).forEach(([name, { home, open }], i) => {
        const fit = T.MathUtils.clamp(amount * (1 + FIT_SPAN) - FIT_ORDER[name], 0, 1);
        const away = fit * fit * (3 - 2 * fit);
        const wave = name === "shell" ? 0 : Math.sin(float * 0.8 + i * 1.7) * 0.06 * away;
        parts[name].position.set(
          T.MathUtils.lerp(home[0], open[0], away),
          T.MathUtils.lerp(home[1], open[1], away) + wave,
          T.MathUtils.lerp(home[2], open[2], away),
        );
      });
      for (const [name, [x, y, z]] of Object.entries(shifts)) {
        parts[name].position.x += x;
        parts[name].position.y += y;
        parts[name].position.z += z;
      }

      // Com o robô fechado, o que está lá dentro não aparece: não precisa desenhar
      const isOpen = amount > 0.02;
      parts.board.visible = isOpen;
      parts.amp.visible = isOpen;
      wires.forEach((wire) => { for (const mesh of [wire.mesh, ...wire.plugs]) mesh.visible = isOpen; });
      if (isOpen) updateWires();
    }

    pose(0, {});
    return { root, parts, glass: screen.glass, buttons: buttons.caps, pose };
  }

  return { create };
})();
