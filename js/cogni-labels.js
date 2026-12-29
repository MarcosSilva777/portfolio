// Etiquetas da cena desmontada: cada uma fica presa a uma peça e acompanha o robô quando ele gira.

window.CogniLabels = (() => {
  // at: ponto da peça onde a linha encosta | side: para que lado a etiqueta sai | length: tamanho da linha
  const LABELS = [
    { part: "screen", text: "Tela OLED", at: [-1.17, 0.2, 0.06], side: "left", length: 44 },
    { part: "speaker", text: "Alto-falante", at: [0.1, 0.88, 0], side: "up", length: 76 },
    { part: "board", text: "Placa ESP32", at: [-1.05, -0.5, 0.05], side: "down", length: 112 },
    { part: "panel", text: "Tampa da frente", at: [-0.6, -2.12, 0.09], side: "down", length: 40 },
    { part: "shell", text: "Carcaça de madeira", at: [2.5, -2.2, 0.45], side: "down", length: 96 },
  ];

  function create({ holder, camera, parts }) {
    const box = document.createElement("div");
    box.className = "labels";
    // O texto da seção já fala das peças. Para leitor de tela, as etiquetas seriam só repetição
    box.setAttribute("aria-hidden", "true");
    const labels = LABELS.map((label) => {
      const element = document.createElement("span");
      element.className = `label label-${label.side}`;
      element.style.setProperty("--length", `${label.length}px`);
      element.innerHTML = "<i></i><b></b>";
      element.lastChild.textContent = label.text;
      box.append(element);
      return { ...label, element, point: new THREE.Vector3() };
    });
    holder.append(box);
    let wasVisible = true;

    // amount: 0 escondidas, 1 visíveis
    function update(amount, view) {
      const isVisible = amount > 0.01;
      if (!isVisible && !wasVisible) return;
      wasVisible = isVisible;
      box.style.opacity = amount.toFixed(3);
      if (!isVisible) return;
      for (const label of labels) {
        label.point.set(...label.at);
        parts[label.part].localToWorld(label.point).project(camera);
        const x = (label.point.x * 0.5 + 0.5) * view.width;
        const y = (0.5 - label.point.y * 0.5) * view.height;
        label.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        label.element.style.setProperty("--grow", amount.toFixed(3));
      }
    }

    return { update, remove: () => box.remove() };
  }

  return { create };
})();
