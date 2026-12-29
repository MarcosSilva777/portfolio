// O roteiro do filme. Cada .step do HTML tem uma cena aqui, na mesma ordem.
// Quer mudar a luz ou a câmera de uma cena? Muda só os números deste arquivo.
//
// open: 0 montada, 1 desmontada | yaw e pitch: giro e altura da câmera
// target: ponto para onde a câmera olha | size: largura e altura que precisam caber
// area: pedaço da tela que a Cogni pode usar | shift: empurra para o lado e para cima
// eyes: olhos ligados | glow: botões acesos | bloom: brilho em volta das luzes
// lamp: força da luminária | lampColor: cor dela | lampAngle: abertura do facho
// beam: facho de luz visível | rim: contorno azul | fill: luz geral | dust: poeira no ar
// back e floor: cor do fundo e do chão
// scrim: no celular, o quanto escurece ou clareia atrás do texto
// text: no celular, 0 quando o texto é grande (abertura) e 1 quando sobra mais espaço para o robô
// panel, speaker, buttons, board: quanto cada peça se afasta para não cobrir a outra

window.CogniScenes = (() => {
  const STILL = { text: 1, panel: [0, 0, 0], speaker: [0, 0, 0], buttons: [0, 0, 0], board: [0, 0, 0] };
  const SIDE = { area: [0.52, 0.86], shift: [-0.21, -0.02] };
  const BENCH = {
    scrim: 1, eyes: 0, glow: 0, bloom: 0.35,
    lamp: 430, lampColor: [1, 0.8, 0.58], lampAngle: 0.42, beam: 0.16,
    rim: 1.8, fill: 0.3, dust: 0.55,
    back: [0.0035, 0.004, 0.0055], floor: [0.05, 0.05, 0.055],
  };

  const DARK = [
    // Abertura: tudo apagado, só os olhos e os botões
    {
      ...STILL, scrim: 1, text: 0, open: 0, yaw: -0.36, pitch: -0.03, target: [0, 0.48, 0], size: [6.4, 8.2],
      area: [0.9, 0.96], shift: [0, 0],
      eyes: 1, glow: 0.35, bloom: 0.6,
      lamp: 26, lampColor: [0.75, 0.88, 1], lampAngle: 0.5, beam: 0.03,
      rim: 5.5, fill: 0.16, dust: 0.1,
      back: [0.0012, 0.0024, 0.005], floor: [0.03, 0.045, 0.07],
    },
    // Desmontada na bancada, com a luminária acesa
    { ...STILL, ...BENCH, ...SIDE, open: 1, yaw: -0.88, pitch: 0.2, target: [0, 0.3, 1.2], size: [9, 10.4] },
    // Botões e placa
    {
      ...BENCH, ...SIDE, text: 1, open: 1, yaw: 0.24, pitch: 0.16, target: [-0.1, -0.35, 1.9], size: [5.6, 4.7], glow: 0.55,
      panel: [0, -7, 0], speaker: [-0.35, 1.25, -1.1], buttons: [0.1, 0.35, 0], board: [0, -0.75, 1.2],
    },
    // Alto-falante
    { ...STILL, ...BENCH, ...SIDE, open: 1, yaw: -0.34, pitch: 0.08, target: [-0.25, 0.15, 2.2], size: [5.2, 4.3], panel: [0, -7, 0], glow: 0.3 },
    // A tela liga e a luz da bancada baixa
    {
      ...STILL, ...BENCH, ...SIDE, open: 1, yaw: 0.42, pitch: 0.04, target: [0, 3.95, 1.1], size: [3.9, 3.1], panel: [0, -2.2, 0],
      eyes: 1, bloom: 0.55, lamp: 90, rim: 2.6, fill: 0.07, beam: 0.05, back: [0.0015, 0.0045, 0.01],
    },
    // A câmera se afasta para mostrar a montagem inteira. Esta cena não tem texto
    {
      ...STILL, ...BENCH, open: 1, yaw: -0.72, pitch: 0.14, target: [0, 0.3, 1.2], size: [9.4, 10], area: [0.8, 0.9], shift: [0, 0],
      eyes: 1, glow: 0.35, bloom: 0.45, lamp: 260, rim: 2.4, fill: 0.2,
    },
    // Montada, com tudo aceso
    {
      ...STILL, ...SIDE, scrim: 0, open: 0, yaw: 0.36, pitch: 0.06, target: [0, -0.02, 0], size: [6.6, 8.7],
      eyes: 1, glow: 0.05, bloom: 0,
      lamp: 1500, lampColor: [1, 0.98, 0.95], lampAngle: 1, beam: 0,
      rim: 2.4, fill: 0.85, dust: 0,
      back: [0.397, 0.687, 1], floor: [0.33, 0.6, 0.95],
    },
  ];

  // Tema claro: mesma câmera, mas num estúdio branco. A última cena é igual nos dois
  const DAYLIGHT = {
    bloom: 0, glow: 0.05, beam: 0, dust: 0,
    lamp: 1250, lampColor: [1, 0.98, 0.95], lampAngle: 1,
    rim: 1.6, fill: 0.7,
    back: [0.88, 0.935, 0.975], floor: [0.74, 0.81, 0.88],
  };
  const LIGHT = DARK.map((scene, i) => (i === DARK.length - 1 ? scene : { ...scene, ...DAYLIGHT }));
  // Na abertura a câmera chega mais perto. O corpo inteiro só aparece no final
  Object.assign(LIGHT[0], { area: [0.58, 1.1], shift: [-0.21, -0.1], yaw: -0.42, pitch: 0.03, target: [0, -0.02, 0], size: [6.4, 8.6] });

  return { dark: DARK, light: LIGHT };
})();
