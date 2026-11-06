import { useEffect, useRef } from 'react';

// Emerald "silk" — domain-warped noise ribbons rendered on the GPU. Runs at a
// fraction of screen resolution (it's soft by design, so you can't tell) which
// keeps it cheap on mid-range phones. It pauses when scrolled out of view or
// when the tab is hidden, renders one still frame under prefers-reduced-motion
// or Data Saver, and the cursor gently steers the flow.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}

void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float t = u_time * 0.05;
  vec2 m = (u_mouse - 0.5) * 0.35;

  vec2 q = vec2(fbm(p * 1.2 + t), fbm(p * 1.2 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 1.7 + 3.0 * q + vec2(1.7, 9.2) + t * 1.4),
                fbm(p * 1.7 + 3.0 * q + vec2(8.3, 2.8) - t * 1.1));
  float f = fbm(p * 1.4 + 3.2 * r + m);

  float ridge = 1.0 - abs(2.0 * f - 1.0);
  float soft  = pow(ridge, 3.4);
  float sharp = pow(ridge, 9.0);

  vec3 base    = vec3(0.002, 0.030, 0.021);
  vec3 teal    = vec3(0.010, 0.250, 0.150);
  vec3 emerald = vec3(0.063, 0.725, 0.506);
  vec3 mint    = vec3(0.560, 0.980, 0.690);
  vec3 lime    = vec3(0.700, 0.900, 0.350);

  vec3 col = base;
  col += teal    * smoothstep(0.25, 0.9, f) * 0.30;
  col += emerald * soft  * 0.55;
  col += mint    * sharp * 0.95;
  col += lime    * pow(ridge, 14.0) * smoothstep(0.35, 1.0, q.x) * 0.22;

  // light pools drifting independently of the ribbons
  float pool = 1.0 - smoothstep(0.0, 0.9, length(p - vec2(0.45 * sin(t * 2.0), 0.25 * cos(t * 1.5)) - m));
  col += emerald * pool * 0.10;

  float vig = 1.0 - smoothstep(0.2, 1.35, length(p * vec2(0.85, 1.0)));
  col *= 0.30 + 0.70 * vig;
  col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.018;

  if (!(col.r >= 0.0 && col.g >= 0.0 && col.b >= 0.0)) { col = vec3(0.0); }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';

type NetInfo = { saveData?: boolean };

export function MotionBackdrop({ className = '', onStatus }: { className?: string; onStatus?: (ok: boolean) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    const fail = (why: string) => { console.warn('[VeloGrow] animated hero background unavailable:', why); statusRef.current?.(false); };
    if (!gl) return fail('WebGL not available in this browser');

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return fail('shader did not compile');

    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fail('shader did not link');
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = !!(navigator as Navigator & { connection?: NetInfo }).connection?.saveData;
    const still = reduced || saveData;
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(lowEnd ? 0.4 : 0.55, 1000 / Math.max(rect.width, 1));
      canvas.width = Math.max(2, Math.round(rect.width * scale));
      canvas.height = Math.max(2, Math.round(rect.height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const target = { x: 0.5, y: 0.5 };
    const eased = { x: 0.5, y: 0.5 };
    const onPointer = (e: PointerEvent) => {
      target.x = e.clientX / window.innerWidth;
      target.y = 1 - e.clientY / window.innerHeight;
    };
    if (!still) window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    let visible = true;
    const start = performance.now();
    let reported = false;
    const draw = (now: number) => {
      eased.x += (target.x - eased.x) * 0.035;
      eased.y += (target.y - eased.y) * 0.035;
      gl.uniform1f(uTime, still ? 14 : (now - start) / 1000 + 14);
      gl.uniform2f(uMouse, eased.x, eased.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reported) { reported = true; statusRef.current?.(true); }
    };
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (still) { draw(performance.now()); return; }
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { threshold: 0 });
    io.observe(canvas);
    document.addEventListener('visibilitychange', run);
    const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); fail('graphics context was lost'); };
    canvas.addEventListener('webglcontextlost', onLost);
    run();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', run);
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
