// Estúdio: luminária, contorno azul, luz dos olhos, chão, facho, poeira e o brilho final.

window.CogniLight = (() => {
  const T = THREE;
  const LAMP = [-4.5, 11, 8];

  // Facho de luz: um cone transparente que some nas bordas e perto do chão
  function createBeam() {
    const height = 17;
    const geometry = new T.ConeGeometry(5.6, height, 48, 1, true);
    geometry.translate(0, -height / 2, 0);
    geometry.rotateX(-Math.PI / 2);
    const material = new T.ShaderMaterial({
      uniforms: { strength: { value: 0 }, color: { value: new T.Color() } },
      vertexShader: `
        varying vec3 vNormalView; varying vec3 vToEye; varying float vAlong;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vToEye = normalize(-eye.xyz);
          vAlong = position.z / ${height.toFixed(1)};
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        uniform float strength; uniform vec3 color;
        varying vec3 vNormalView; varying vec3 vToEye; varying float vAlong;
        void main() {
          float edge = pow(abs(dot(normalize(vNormalView), normalize(vToEye))), 2.4);
          float fade = pow(1.0 - clamp(vAlong, 0.0, 1.0), 1.6);
          gl_FragColor = vec4(color * strength * edge * fade, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    });
    const beam = new T.Mesh(geometry, material);
    beam.position.set(...LAMP);
    beam.lookAt(0, 0, 0);
    return beam;
  }

  function createDust(count) {
    const spots = new Float32Array(count * 3);
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++) {
      spots[i * 3] = (random() - 0.5) * 17;
      spots[i * 3 + 1] = random() * 12 - 4;
      spots[i * 3 + 2] = (random() - 0.4) * 13;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
    const material = new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, strength: { value: 0 }, color: { value: new T.Color() }, scale: { value: 1 }, inBeam: { value: 0 }, lamp: { value: new T.Vector3(...LAMP) } },
      vertexShader: `
        uniform float time; uniform float scale; uniform float inBeam; uniform vec3 lamp;
        varying float vLight;
        void main() {
          vec3 p = position;
          p.x += sin(time * 0.13 + position.y * 2.0) * 0.5;
          p.y += sin(time * 0.1 + position.x * 3.0) * 0.4;
          vLight = 0.35 + 0.65 * sin(time * 0.6 + position.z * 9.0) * sin(position.x * 5.0);
          // Com a luminária acesa, a poeira só aparece dentro do facho
          float along = dot(p - lamp, normalize(-lamp));
          float away = length(p - lamp - normalize(-lamp) * along);
          vLight *= mix(1.0, 1.0 - smoothstep(along * 0.16, along * 0.32, away), inBeam);
          vec4 eye = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = scale * (0.03 + 0.03 * fract(position.x * 7.0)) / -eye.z;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        uniform float strength; uniform vec3 color;
        varying float vLight;
        void main() {
          float round = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(color * strength * max(vLight, 0.0) * round, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const dust = new T.Points(geometry, material);
    dust.frustumCulled = false;
    return dust;
  }

  // Estúdio de fotografia que só aparece nos reflexos: painéis de luz em volta do robô
  function createStudio() {
    const room = new T.Scene();
    const panel = (width, height, power, x, y, z, tint = [1, 1, 1]) => {
      const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
      material.color.setRGB(...tint).multiplyScalar(power);
      const mesh = new T.Mesh(new T.PlaneGeometry(width, height), material);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    const walls = new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ side: T.BackSide }));
    walls.material.color.setRGB(0.34, 0.36, 0.4);
    room.add(walls);
    panel(14, 9, 7, -3, 14, 5);
    panel(3, 16, 9, -14, 3, 7, [0.92, 0.97, 1]);
    panel(2.2, 16, 7, 14, 2, 3, [1, 0.96, 0.9]);
    panel(13, 6, 1.6, 4, 8, 15);
    // Faixas altas na frente, uma para a abertura e outra para o final: são elas que riscam o brilho na tinta preta
    panel(1.1, 9, 6, -11.8, 3, 10.6);
    panel(1.1, 9, 6, 10.5, 3, 12);
    panel(18, 3, 3, 0, 9, -14, [0.85, 0.93, 1]);
    return room;
  }

  // rich: liga a sombra de contato e bordas mais lisas (computador)
  function create({ renderer, scene, camera, screen, glass, rich }) {
    const pmrem = new T.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(createStudio(), 0.015).texture;
    pmrem.dispose();
    // Vidro e chão refletem menos que o resto. Só funciona dando o envMap direto para o material
    glass.material.envMap = scene.environment;
    scene.background = new T.Color(0, 0, 0);
    scene.fog = new T.Fog(0x000000, 10, 40);

    const lamp = new T.SpotLight(0xffffff, 0, 0, 0.4, 0.85, 2);
    lamp.position.set(...LAMP);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.radius = 5;
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 0.03;
    lamp.shadow.camera.near = 4;
    lamp.shadow.camera.far = 40;

    const rimRight = new T.DirectionalLight(0x9fd2ff, 0);
    rimRight.position.set(7, 5, -6);
    const rimLeft = new T.DirectionalLight(0x5fa8ff, 0);
    rimLeft.position.set(-8, 3, -5);

    // A luz que a própria tela joga no robô
    const eyeLight = new T.PointLight(0xa9d8ff, 0, 9, 2);
    // Abaixo do vidro, para o reflexo dela não virar uma bola branca na tela
    eyeLight.position.set(0, -0.95, 2.6);
    screen.add(eyeLight);

    const floor = new T.Mesh(
      new T.PlaneGeometry(160, 160),
      new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0, envMap: scene.environment }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.815;
    floor.receiveShadow = true;

    const beam = createBeam();
    const dust = createDust(240);
    scene.add(lamp, lamp.target, rimRight, rimLeft, floor, beam, dust);

    const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType, samples: rich ? 4 : 2, depthTexture: rich ? new T.DepthTexture(1, 1) : null,
    }));
    const contact = rich ? CogniContact.create(camera) : null;
    const bloom = new T.UnrealBloomPass(new T.Vector2(1, 1), 0.5, 0.65, 1.15);
    composer.addPass(new T.RenderPass(scene, camera));
    if (contact) composer.addPass(contact);
    composer.addPass(bloom);
    composer.addPass(new T.OutputPass());
    let canBloom = true;

    return {
      resize(width, height, pixelRatio) {
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height);
        composer.setPixelRatio(pixelRatio);
        composer.setSize(width, height);
        // O brilho é borrado mesmo, então metade da resolução dá na mesma e pesa bem menos
        bloom.setSize((width * pixelRatio) / 2, (height * pixelRatio) / 2);
        dust.material.uniforms.scale.value = (height * pixelRatio) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
      },

      // Aparelho fraco: desliga um efeito por vez. Devolve false quando não sobrou nenhum
      simplify() {
        if (contact?.enabled) contact.enabled = false;
        else if (canBloom) canBloom = false;
        else return false;
        return true;
      },

      // dark: 1 na sala escura, 0 com tudo aceso
      apply(pose, eyes, time, distance, dark) {
        lamp.color.setRGB(...pose.lampColor);
        lamp.intensity = pose.lamp;
        lamp.angle = pose.lampAngle;
        rimRight.intensity = pose.rim;
        rimLeft.intensity = pose.rim * 0.7;
        scene.environmentIntensity = pose.fill;
        glass.material.envMapIntensity = pose.fill * 0.25;
        floor.material.envMapIntensity = pose.fill * 0.3;
        eyeLight.intensity = eyes * 4 * dark;

        scene.background.setRGB(...pose.back);
        scene.fog.color.setRGB(...pose.back);
        scene.fog.near = distance + 1 + dark * 2;
        scene.fog.far = distance + 15 + dark * 11;
        floor.material.color.setRGB(...pose.floor);

        beam.visible = pose.beam > 0.002;
        beam.material.uniforms.strength.value = pose.beam;
        beam.material.uniforms.color.value.copy(lamp.color);
        dust.visible = pose.dust > 0.01;
        dust.material.uniforms.strength.value = pose.dust;
        dust.material.uniforms.time.value = time;
        dust.material.uniforms.inBeam.value = Math.min(1, pose.beam / 0.1);
        dust.material.uniforms.color.value.copy(lamp.color);

        bloom.strength = pose.bloom * dark * dark;
        bloom.enabled = canBloom && bloom.strength > 0.01;
      },

      render() { composer.render(); },
    };
  }

  return { create };
})();
