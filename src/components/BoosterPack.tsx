import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { motion } from 'framer-motion';
import { ChevronsRight } from 'lucide-react';

interface BoosterPackProps {
  onClick?: () => void;
  disabled?: boolean;
  shaking?: boolean;
  size?: 'md' | 'lg' | 'xl';
  /** Active la languette interactive en haut du sachet pour déchirer réellement l'aluminium */
  tearable?: boolean;
  /** Progression externe du déchirage (0..1), utile pour l'animation automatique */
  tearProgress?: number;
  /** Quand true, la bande supérieure est totalement arrachée et laisse apparaître l'ouverture dentelée */
  isRipped?: boolean;
  onTearProgressChange?: (progress: number) => void;
  onTearComplete?: () => void;
}

const VERTEX_SHADER_SRC = `
attribute vec2 aUv;
uniform float uRotX;
uniform float uRotY;
uniform float uTime;
uniform float uShake;
uniform float uTearProgress;
uniform float uRippedOff;

varying vec2 vUv;
varying vec3 vPos;
varying vec3 vWorldPos;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float pouchHeight(vec2 uv) {
  float ax = abs(uv.x);
  float ay = abs(uv.y);

  float bodyMaskY = 1.0 - smoothstep(0.70, 0.82, ay);
  float bodyMaskX = 1.0 - smoothstep(0.84, 0.94, ax);
  float pillowMask = bodyMaskX * bodyMaskY;

  float domeX = cos(clamp(uv.x / 0.92, -1.0, 1.0) * 1.5707963);
  float domeY = cos(clamp(uv.y / 0.80, -1.0, 1.0) * 1.5707963);
  float pillow = pow(max(0.0, domeX), 0.58) * pow(max(0.0, domeY), 0.52) * 0.24 * pillowMask;

  float cardRectX = 1.0 - smoothstep(0.56, 0.66, ax);
  float cardRectY = 1.0 - smoothstep(0.52, 0.62, ay);
  float cardBlock = cardRectX * cardRectY * 0.042;

  float cornerDist = abs((ax - 0.55) - (ay - 0.50));
  float cornerZone = smoothstep(0.25, 0.9, ax) * smoothstep(0.35, 0.85, ay);
  float diagCrease = sin((ax * 22.0 - ay * 18.0) + noise(uv * 4.5) * 2.5) * exp(-cornerDist * 7.0) * 0.016 * cornerZone;

  float foilWaves =
    (noise(uv * vec2(3.6, 4.8) + 1.3) - 0.5) * 0.022 * pillowMask +
    (noise(uv * vec2(8.5, 11.0) + 5.7) - 0.5) * 0.009 * pillowMask;

  float crimpZone = smoothstep(0.78, 0.82, ay);
  float crimpRidges = sin(uv.y * 230.0) * 0.0075 * crimpZone;

  return pillow + cardBlock + diagCrease + foilWaves + crimpRidges;
}

void main() {
  vUv = aUv;

  float z = pouchHeight(aUv);
  vec3 pos = vec3(aUv.x * 0.68, aUv.y * 0.98, z);

  float pinch = (1.0 - smoothstep(0.0, 0.82, abs(aUv.y))) * 0.022;
  pos.x *= (1.0 - pinch);

  // Déchirure 3D physique de la languette supérieure en aluminium
  float tearLineY = 0.72 + sin(aUv.x * 28.0) * 0.015 + sin(aUv.x * 61.0) * 0.007;
  if (uTearProgress > 0.005 && uRippedOff < 0.5 && aUv.y > tearLineY) {
    float tearFrontX = -1.04 + uTearProgress * 2.12;
    if (aUv.x < tearFrontX) {
      float peel = clamp(tearFrontX - aUv.x, 0.0, 2.0);
      pos.y += peel * 0.16;
      pos.z += sin(min(peel * 2.1, 2.2)) * 0.26;
      pos.x += peel * 0.05;
    }
  }

  // Quand le sachet est ouvert, la lèvre supérieure s'écarte légèrement pour laisser passer les cartes
  if (uRippedOff > 0.5 && aUv.y > 0.50 && aUv.y <= tearLineY) {
    float mouthFactor = smoothstep(0.50, tearLineY, aUv.y);
    pos.z += mouthFactor * 0.08 * (1.0 - aUv.x * aUv.x * 0.75);
  }

  if (uShake > 0.0) {
    pos.x += sin(uTime * 55.0 + aUv.y * 6.0) * 0.015 * uShake;
    pos.z += cos(uTime * 48.0 + aUv.x * 8.0) * 0.012 * uShake;
  }

  float cx = cos(uRotX);
  float sx = sin(uRotX);
  float cy = cos(uRotY);
  float sy = sin(uRotY);

  vec3 p1 = vec3(pos.x, pos.y * cx - pos.z * sx, pos.y * sx + pos.z * cx);
  vec3 p2 = vec3(p1.x * cy + p1.z * sy, p1.y, -p1.x * sy + p1.z * cy);

  vPos = pos;
  vWorldPos = p2;

  float persp = 1.0 / (2.65 - p2.z * 0.55);
  gl_Position = vec4(p2.x * persp * 2.15, p2.y * persp * 2.15, -p2.z * 0.3, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

varying vec2 vUv;
varying vec3 vPos;
varying vec3 vWorldPos;

uniform float uRotX;
uniform float uRotY;
uniform float uTime;
uniform float uTearProgress;
uniform float uRippedOff;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.12;
    a *= 0.5;
  }
  return v;
}

float microSurface(vec2 uv) {
  float ax = abs(uv.x);
  float ay = abs(uv.y);

  float bodyMaskY = 1.0 - smoothstep(0.70, 0.82, ay);
  float bodyMaskX = 1.0 - smoothstep(0.84, 0.94, ax);
  float pillowMask = bodyMaskX * bodyMaskY;

  float domeX = cos(clamp(uv.x / 0.92, -1.0, 1.0) * 1.5707963);
  float domeY = cos(clamp(uv.y / 0.80, -1.0, 1.0) * 1.5707963);
  float pillow = pow(max(0.0, domeX), 0.58) * pow(max(0.0, domeY), 0.52) * 0.24 * pillowMask;

  float cardRectX = 1.0 - smoothstep(0.55, 0.63, ax);
  float cardRectY = 1.0 - smoothstep(0.51, 0.59, ay);
  float cardBlock = cardRectX * cardRectY * 0.042;

  float cornerZone = smoothstep(0.20, 0.92, ax) * smoothstep(0.28, 0.86, ay);
  float crinkle1 = sin(uv.x * 26.0 - uv.y * 21.0 + fbm(uv * 5.0) * 4.5) * 0.0085 * cornerZone * pillowMask;
  float crinkle2 = sin(uv.x * 19.0 + uv.y * 29.0 + fbm(uv * 6.5 + 3.1) * 4.0) * 0.0065 * cornerZone * pillowMask;
  float foilDents = (fbm(uv * vec2(7.0, 9.5)) - 0.5) * 0.022 * pillowMask;

  float crimpTopBot = smoothstep(0.77, 0.80, ay);
  float crimpSides = smoothstep(0.88, 0.91, ax) * (1.0 - crimpTopBot);
  float crimpPattern =
    sin(uv.y * 250.0) * 0.0085 * crimpTopBot +
    sin(uv.x * 320.0) * 0.0032 * crimpTopBot +
    sin(uv.y * 220.0) * 0.004 * crimpSides;

  return pillow + cardBlock + crinkle1 + crinkle2 + foilDents + crimpPattern;
}

vec3 rotateNormal(vec3 n) {
  float cx = cos(uRotX);
  float sx = sin(uRotX);
  float cy = cos(uRotY);
  float sy = sin(uRotY);

  vec3 n1 = vec3(n.x, n.y * cx - n.z * sx, n.y * sx + n.z * cx);
  return normalize(vec3(n1.x * cy + n1.z * sy, n1.y, -n1.x * sy + n1.z * cy));
}

vec3 sampleFactoryEnv(vec3 r) {
  float up = clamp(r.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 base = mix(vec3(0.14, 0.15, 0.165), vec3(0.62, 0.65, 0.69), pow(up, 0.85));

  float studioBand1 = smoothstep(0.18, 0.0, abs(r.x * 0.72 + r.y * 0.45 - 0.18));
  float studioBand2 = smoothstep(0.12, 0.0, abs(-r.x * 0.65 + r.y * 0.55 + 0.28));
  float darkMachinery = smoothstep(0.22, 0.0, abs(r.x * 0.5 - r.y * 0.3 + 0.05));

  vec3 env = base;
  env = mix(env, vec3(0.10, 0.11, 0.125), darkMachinery * 0.72);
  env += vec3(0.72, 0.74, 0.78) * pow(studioBand1, 1.6);
  env += vec3(0.58, 0.60, 0.64) * pow(studioBand2, 2.0);

  float neonTube = smoothstep(0.22, 0.02, abs(r.x - 0.12)) * smoothstep(0.25, 0.85, r.y);
  env += vec3(0.85, 0.87, 0.90) * neonTube;

  return env;
}

void main() {
  // Ligne dentelée de déchirure
  float tearLineY = 0.72 + sin(vUv.x * 28.0) * 0.015 + sin(vUv.x * 61.0) * 0.007;

  // Si la languette est totalement arrachée, on supprime le haut du sachet
  if (uRippedOff > 0.5 && vUv.y > tearLineY) {
    discard;
  }

  // Pendant le déchirage, on ouvre une fente physique nette le long de la déchirure
  float tearFrontX = -1.04 + uTearProgress * 2.12;
  if (uTearProgress > 0.01 && uRippedOff < 0.5 && vUv.x < tearFrontX) {
    float slitWidth = 0.016 * clamp(tearFrontX - vUv.x, 0.0, 1.0);
    if (abs(vUv.y - tearLineY) < slitWidth) {
      discard;
    }
  }

  // Découpe dentelée haut & bas
  float sawTooth = abs(fract(vUv.x * 26.0) - 0.5) * 0.032;
  if (abs(vUv.y) > 0.985 - sawTooth) {
    discard;
  }

  // Encoches latérales en V (tear notches)
  float notchDistY = abs(vUv.y - 0.72);
  if (abs(vUv.x) > 0.935 - max(0.0, 0.038 - notchDistY * 1.9)) {
    discard;
  }

  float eps = 0.0035;
  float hC = microSurface(vUv);
  float hX = microSurface(vUv + vec2(eps, 0.0));
  float hY = microSurface(vUv + vec2(0.0, eps));

  float millGrain = (noise(vec2(vUv.x * 420.0, vUv.y * 24.0)) - 0.5) * 0.055;

  vec3 localNormal = normalize(vec3(
    -(hX - hC) / (eps * 0.68) + millGrain,
    -(hY - hC) / (eps * 0.98),
    1.0
  ));

  vec3 N = rotateNormal(localNormal);
  vec3 V = normalize(vec3(0.0, 0.0, 2.5) - vWorldPos);
  vec3 R = reflect(-V, N);

  vec3 envColor = sampleFactoryEnv(R);

  vec3 L1 = normalize(vec3(-0.55, 0.72, 0.85));
  vec3 L2 = normalize(vec3(0.68, -0.25, 0.70));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);

  float specBroad1 = pow(max(dot(N, H1), 0.0), 18.0);
  float specSharp1 = pow(max(dot(N, H1), 0.0), 110.0);
  float specBroad2 = pow(max(dot(N, H2), 0.0), 22.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

  vec3 aluBase = vec3(0.73, 0.75, 0.78);
  vec3 color =
    aluBase * (0.24 + diff1 * 0.34 + diff2 * 0.18) +
    envColor * 0.56 +
    vec3(0.96, 0.97, 1.0) * (specBroad1 * 0.36 + specSharp1 * 0.72) +
    vec3(0.82, 0.84, 0.87) * (specBroad2 * 0.25) +
    vec3(0.88, 0.90, 0.93) * fresnel * 0.28;

  // Éclat métallique vif sur l'arête fraîchement déchirée de l'aluminium
  if (uTearProgress > 0.02 || uRippedOff > 0.5) {
    float edgeHighlight = smoothstep(0.028, 0.0, abs(vUv.y - tearLineY));
    color += vec3(0.32, 0.34, 0.38) * edgeHighlight;
  }

  float heatSealZone = max(
    smoothstep(0.77, 0.81, abs(vUv.y)),
    smoothstep(0.88, 0.92, abs(vUv.x))
  );
  color = mix(color, color * 0.88 + vec3(0.05), heatSealZone * 0.45);

  // Marquage jet d'encre / laser d'usine minimaliste sur la soudure basse
  float inBatchBox =
    step(-0.62, vUv.x) * step(vUv.x, 0.15) *
    step(-0.90, vUv.y) * step(vUv.y, -0.84);
  if (inBatchBox > 0.5) {
    float cellX = floor((vUv.x + 0.62) * 95.0);
    float cellY = floor((vUv.y + 0.90) * 115.0);
    float dotMark = step(0.62, hash(vec2(cellX, cellY)));
    color = mix(color, vec3(0.22, 0.23, 0.25), dotMark * 0.42);
  }

  float ao = clamp(0.86 + hC * 0.9, 0.72, 1.06);
  color *= ao;
  color = color / (color + vec3(0.55)) * 1.48;

  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Sachet Booster 3D en aluminium brut d'usine (WebGL temps réel),
 * avec languette supérieure interactive à tirer pour déchirer réellement la feuille d'aluminium.
 */
export function BoosterPack({
  onClick,
  disabled = false,
  shaking = false,
  size = 'lg',
  tearable = false,
  tearProgress: externalTearProgress,
  isRipped = false,
  onTearProgressChange,
  onTearComplete,
}: BoosterPackProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const completedRef = useRef<boolean>(false);

  const [internalTear, setInternalTear] = useState<number>(0);
  const [webglReady, setWebglReady] = useState<boolean>(true);

  const activeTear =
    typeof externalTearProgress === 'number'
      ? externalTearProgress
      : internalTear;

  const tearRef = useRef<number>(activeTear);
  const rippedRef = useRef<boolean>(isRipped);
  const shakingRef = useRef<boolean>(shaking);

  const targetRotRef = useRef<{ x: number; y: number; hovering: boolean }>({
    x: -0.06,
    y: 0.18,
    hovering: false,
  });
  const currentRotRef = useRef<{ x: number; y: number }>({
    x: -0.06,
    y: 0.18,
  });

  useEffect(() => {
    tearRef.current = activeTear;
  }, [activeTear]);

  useEffect(() => {
    rippedRef.current = isRipped;
    if (!isRipped) {
      completedRef.current = false;
    }
  }, [isRipped]);

  useEffect(() => {
    shakingRef.current = shaking;
  }, [shaking]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });

    if (!gl) {
      queueMicrotask(() => setWebglReady(false));
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      queueMicrotask(() => setWebglReady(false));
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      queueMicrotask(() => setWebglReady(false));
      return;
    }

    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);

    const nx = 84;
    const ny = 120;
    const vertices: number[] = [];
    const indices: number[] = [];

    for (let j = 0; j <= ny; j++) {
      const v = (j / ny) * 2 - 1;
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1;
        vertices.push(u, v);
      }
    }

    const rowStride = nx + 1;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const topLeft = j * rowStride + i;
        const topRight = topLeft + 1;
        const bottomLeft = (j + 1) * rowStride + i;
        const bottomRight = bottomLeft + 1;

        indices.push(topLeft, bottomLeft, topRight);
        indices.push(topRight, bottomLeft, bottomRight);
      }
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(indices),
      gl.STATIC_DRAW
    );

    const aUvLoc = gl.getAttribLocation(program, 'aUv');
    gl.enableVertexAttribArray(aUvLoc);
    gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);

    const uRotXLoc = gl.getUniformLocation(program, 'uRotX');
    const uRotYLoc = gl.getUniformLocation(program, 'uRotY');
    const uTimeLoc = gl.getUniformLocation(program, 'uTime');
    const uShakeLoc = gl.getUniformLocation(program, 'uShake');
    const uTearLoc = gl.getUniformLocation(program, 'uTearProgress');
    const uRippedLoc = gl.getUniformLocation(program, 'uRippedOff');

    let rafId = 0;
    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let contextLost = false;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const startTime = performance.now();

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const drawSingleFrame = (now: number) => {
      if (contextLost) return;
      resizeCanvas();
      const elapsed = (now - startTime) * 0.001;

      const isTearingNow = tearRef.current > 0.02 || rippedRef.current;

      const idleX =
        isTearingNow || prefersReducedMotion
          ? -0.05
          : -0.07 + Math.sin(elapsed * 1.1) * 0.04;
      const idleY = isTearingNow
        ? (tearRef.current - 0.5) * 0.22
        : prefersReducedMotion
          ? 0.14
          : Math.sin(elapsed * 0.75) * 0.22;

      const goalX =
        targetRotRef.current.hovering && !isTearingNow
          ? targetRotRef.current.x
          : idleX;
      const goalY =
        targetRotRef.current.hovering && !isTearingNow
          ? targetRotRef.current.y
          : idleY;

      currentRotRef.current.x += (goalX - currentRotRef.current.x) * 0.1;
      currentRotRef.current.y += (goalY - currentRotRef.current.y) * 0.1;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.uniform1f(uRotXLoc, currentRotRef.current.x);
      gl.uniform1f(uRotYLoc, currentRotRef.current.y);
      gl.uniform1f(uTimeLoc, elapsed);
      gl.uniform1f(uShakeLoc, shakingRef.current ? 1.0 : 0.0);
      gl.uniform1f(uTearLoc, tearRef.current);
      gl.uniform1f(uRippedLoc, rippedRef.current ? 1.0 : 0.0);

      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };

    const renderFrame = (now: number) => {
      if (!isInViewport || !isTabVisible || contextLost) {
        rafId = 0;
        return;
      }
      drawSingleFrame(now);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const ensureLoopRunning = () => {
      if (isInViewport && isTabVisible && !contextLost && rafId === 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        ensureLoopRunning();
      } else if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setWebglReady(false);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInViewport = Boolean(entry?.isIntersecting);
        if (isInViewport) {
          ensureLoopRunning();
        } else if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 }
    );

    observer.observe(canvas);
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    canvas.addEventListener('webglcontextlost', handleContextLost);

    ensureLoopRunning();

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  const updateTearFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const raw = (clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, raw));
    setInternalTear(clamped);
    onTearProgressChange?.(clamped);
    return clamped;
  };

  const handleTabPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!tearable || disabled || isRipped) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    isDraggingRef.current = true;
    updateTearFromClientX(event.clientX);
  };

  const handleTabPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || disabled || isRipped) return;
    event.stopPropagation();
    const progress = updateTearFromClientX(event.clientX);
    if (progress >= 0.85 && !completedRef.current) {
      completedRef.current = true;
      isDraggingRef.current = false;
      setInternalTear(1);
      onTearProgressChange?.(1);
      onTearComplete?.();
    }
  };

  const handleTabPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    event.stopPropagation();
    isDraggingRef.current = false;
    const progress = updateTearFromClientX(event.clientX);
    if (progress >= 0.62 && !completedRef.current) {
      completedRef.current = true;
      setInternalTear(1);
      onTearProgressChange?.(1);
      onTearComplete?.();
    } else if (!completedRef.current) {
      setInternalTear(0);
      onTearProgressChange?.(0);
    }
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;

    targetRotRef.current = {
      x: ny * 0.68,
      y: nx * 0.98,
      hovering: true,
    };
  };

  const handleMouseLeave = () => {
    targetRotRef.current.hovering = false;
  };

  const sizeClass =
    size === 'xl'
      ? 'h-[430px] w-[310px] sm:h-[470px] sm:w-[340px]'
      : size === 'lg'
        ? 'h-[390px] w-[285px] sm:h-[430px] sm:w-[315px]'
        : 'h-[320px] w-[235px]';

  return (
    <motion.div
      onClick={!disabled && !tearable ? onClick : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        shaking
          ? {
              x: [-6, 7, -9, 9, -5, 6, -3, 0],
              rotate: [-1.5, 1.5, -2, 2, -1, 1, 0],
            }
          : undefined
      }
      transition={
        shaking ? { duration: 0.45, repeat: Infinity } : undefined
      }
      className={`group relative flex flex-col items-center justify-center select-none ${
        onClick && !disabled && !tearable ? 'cursor-pointer' : ''
      }`}
    >
      {/* Ombre portée physique sous le sachet 3D */}
      <div className="pointer-events-none absolute bottom-3 h-7 w-4/5 rounded-full bg-black/60 blur-xl" />

      <div className={`relative ${sizeClass}`}>
        {webglReady ? (
          <canvas
            ref={canvasRef}
            className="h-full w-full drop-shadow-[0_22px_28px_rgba(0,0,0,0.65)]"
          />
        ) : (
          <div className="alu-brushed relative flex h-full w-full flex-col justify-between border border-carbon/60 shadow-2xl">
            <div className="h-8 w-full border-b border-carbon/30 bg-black/10" />
            <div className="my-auto px-6 text-center font-mono text-[10px] tracking-widest text-carbon/45 uppercase">
              ALUMINIUM BRUT 120µm
            </div>
            <div className="h-8 w-full border-t border-carbon/30 bg-black/10" />
          </div>
        )}

        {/* =====================================================
            LANGUETTE INTERACTIVE DE DÉCHIRAGE SUR L'ENCOCHE HAUTE
           ===================================================== */}
        {tearable && !isRipped && (
          <div
            ref={trackRef}
            onPointerDown={handleTabPointerDown}
            onPointerMove={handleTabPointerMove}
            onPointerUp={handleTabPointerUp}
            onPointerCancel={handleTabPointerUp}
            className="absolute inset-x-[13%] top-[16.5%] z-30 flex h-12 touch-none items-center cursor-grab active:cursor-grabbing"
          >
            {/* Ligne de pré-découpe visible au niveau des encoches en V */}
            <div className="pointer-events-none relative h-[2px] w-full border-t-2 border-dashed border-white/75 shadow-[0_0_8px_rgba(0,0,0,0.9)]">
              <div
                className="absolute top-[-2px] left-0 h-[3px] bg-signal"
                style={{ width: `${Math.round(activeTear * 100)}%` }}
              />
            </div>

            {/* Languette métallique préhensible qui suit le doigt / curseur */}
            <div
              style={{
                left: `calc(${Math.round(activeTear * 100)}% - 22px)`,
              }}
              className="alu-brushed absolute top-1/2 flex -translate-y-1/2 items-center gap-1 border-2 border-carbon px-2.5 py-1.5 font-mono text-[10px] font-bold text-carbon uppercase shadow-[3px_3px_0px_0px_#141517] transition-transform group-hover:scale-105"
            >
              <span>TIRER</span>
              <ChevronsRight className="h-3.5 w-3.5 animate-pulse text-signal" />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
