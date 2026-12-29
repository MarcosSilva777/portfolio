// Sombra de contato: escurece os cantos onde duas peças se encostam (um SSAO pequeno).
// Usa a profundidade que o próprio desenho já calculou, então não redesenha a cena.

window.CogniContact = (() => {
  const T = THREE;

  const VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

  const OCCLUSION = `
    varying vec2 vUv;
    uniform sampler2D tDepth; uniform mat4 toView; uniform vec2 texel; uniform float zoom; uniform float aspect;
    const float RADIUS = 0.75;
    vec3 viewAt(vec2 uv) {
      vec4 p = toView * vec4(vec3(uv, textureLod(tDepth, uv, 0.0).x) * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    void main() {
      if (textureLod(tDepth, vUv, 0.0).x > 0.9999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = viewAt(vUv);
      vec3 r = viewAt(vUv + vec2(texel.x, 0.0)) - p; vec3 l = p - viewAt(vUv - vec2(texel.x, 0.0));
      vec3 u = viewAt(vUv + vec2(0.0, texel.y)) - p; vec3 d = p - viewAt(vUv - vec2(0.0, texel.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
      float reach = RADIUS * zoom / -p.z;
      float sum = 0.0;
      for (int i = 0; i < 16; i++) {
        float k = (float(i) + 0.5) / 16.0;
        float a = turn + float(i) * 2.39996;
        vec3 v = viewAt(vUv + vec2(cos(a) / aspect, sin(a)) * k * reach) - p;
        float len = length(v) + 1e-4;
        sum += max(dot(n, v / len) - 0.12, 0.0) * smoothstep(RADIUS * 1.3, 0.0, len);
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - sum / 16.0 * 3.4, 0.0, 1.0)), 1.0);
    }`;

  const BLEND = `
    varying vec2 vUv;
    uniform sampler2D tColor; uniform sampler2D tShade; uniform vec2 texel; uniform float strength;
    void main() {
      float shade = 0.0;
      for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++)
        shade += textureLod(tShade, vUv + (vec2(float(x), float(y)) + 0.5) * texel, 0.0).x;
      vec4 color = texture2D(tColor, vUv);
      gl_FragColor = vec4(color.rgb * mix(1.0, shade / 16.0, strength), color.a);
    }`;

  class ContactPass extends T.Pass {
    constructor(camera) {
      super();
      this.camera = camera;
      this.shade = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
      this.occlusion = new T.ShaderMaterial({
        uniforms: { tDepth: { value: null }, toView: { value: null }, texel: { value: new T.Vector2() }, zoom: { value: 1 }, aspect: { value: 1 } },
        vertexShader: VERTEX, fragmentShader: OCCLUSION, depthTest: false, depthWrite: false,
      });
      this.blend = new T.ShaderMaterial({
        uniforms: { tColor: { value: null }, tShade: { value: this.shade.texture }, texel: { value: new T.Vector2() }, strength: { value: 0.85 } },
        vertexShader: VERTEX, fragmentShader: BLEND, depthTest: false, depthWrite: false,
      });
      this.quad = new T.FullScreenQuad();
    }

    setSize(width, height) {
      this.shade.setSize(width, height);
      this.occlusion.uniforms.texel.value.set(1 / width, 1 / height);
      this.blend.uniforms.texel.value.set(1 / width, 1 / height);
      this.occlusion.uniforms.aspect.value = width / height;
    }

    render(renderer, writeBuffer, readBuffer) {
      this.occlusion.uniforms.tDepth.value = readBuffer.depthTexture;
      this.occlusion.uniforms.toView.value = this.camera.projectionMatrixInverse;
      this.occlusion.uniforms.zoom.value = this.camera.projectionMatrix.elements[5] / 2;
      this.quad.material = this.occlusion;
      renderer.setRenderTarget(this.shade);
      this.quad.render(renderer);

      this.blend.uniforms.tColor.value = readBuffer.texture;
      this.quad.material = this.blend;
      renderer.setRenderTarget(writeBuffer);
      this.quad.render(renderer);
    }
  }

  return { create: (camera) => new ContactPass(camera) };
})();
