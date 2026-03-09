'use client';

import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ActiveWave, TYPE_AMPLITUDE, TYPE_COLORS, latLngToUV, GEO_ASPECT } from '@/types/incident';

const MAX_WAVES = 80;

// Removing the old hand-traced SF boundary polygon. 
// The map is now a perfect rectangle covering UV (0,0) to (1,1).

const vertexShader = `
  uniform float u_time;
  uniform int u_numWaves;
  uniform vec2 u_origins[${MAX_WAVES}];
  uniform float u_amplitudes[${MAX_WAVES}];
  uniform float u_ageNorm[${MAX_WAVES}];
  uniform vec2 u_silencedZones[8];
  uniform int u_numSilenced;
  uniform vec3 u_colors[${MAX_WAVES}];

  varying float v_displacement;
  varying vec2 v_uv;
  varying float v_silenced;
  varying vec3 v_waveColor;
  varying float v_totalAmp;
  varying float v_cityMask; // 1.0 = inside SF, 0.0 = outside

  // No custom sf polygon shape injected anymore.

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
    return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
  }

  void main() {
    v_uv = uv;

    // The container aspect-ratio in page.tsx already enforces perfectly rectangular clipping via CSS.
    // Fill the entire quad up to the absolute edge with 1.0 opacity.
    float edgeFade = 1.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      edgeFade = 0.0;
    }
    v_cityMask = edgeFade;

    // Silenced zone check
    float silenceStrength = 0.0;
    for (int s = 0; s < 8; s++) {
      if (s >= u_numSilenced) break;
      float d = distance(uv, u_silencedZones[s]);
      silenceStrength = max(silenceStrength, 1.0 - smoothstep(0.0, 0.11, d));
    }
    v_silenced = silenceStrength;

    // Ambient hum
    float hum = 0.0;
    if (silenceStrength < 0.5) {
      float h1 = noise(uv * 8.0 + u_time * 0.12) * 0.5;
      float h2 = noise(uv * 16.0 - u_time * 0.08) * 0.25;
      float h3 = noise(uv * 32.0 + u_time * 0.05) * 0.125;
      hum = (h1 + h2 + h3) * 0.018 * (1.0 - silenceStrength);
    }

    float totalDisp = 0.0;
    float totalAmp = 0.0;
    vec3 colorSum = vec3(0.0);

    for (int i = 0; i < ${MAX_WAVES}; i++) {
      if (i >= u_numWaves) break;
      float age = u_ageNorm[i];
      float decay = exp(-age * 4.0);
      float amp = u_amplitudes[i] * decay;
      if (amp < 0.001) continue;
      float dist = distance(uv, u_origins[i]);
      float waveFront = age * 0.55;
      float waveWidth = 0.04 + age * 0.08;
      float envelope = exp(-pow((dist - waveFront) / waveWidth, 2.0));
      float freq = 25.0 - u_amplitudes[i] * 12.0;
      float wave = envelope * amp * sin(dist * freq - age * 18.0);
      totalDisp += wave;
      totalAmp += envelope * amp;
      colorSum += u_colors[i] * envelope * amp;
    }

    v_displacement = (totalDisp + hum) * edgeFade;
    v_totalAmp = totalAmp * edgeFade;
    v_waveColor = totalAmp > 0.001 ? colorSum / totalAmp : vec3(0.0);

    vec3 pos = position;
    pos.z += v_displacement * 0.18;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  varying float v_displacement;
  varying vec2 v_uv;
  varying float v_silenced;
  varying vec3 v_waveColor;
  varying float v_totalAmp;
  varying float v_cityMask;

  uniform float u_time;

  void main() {
    // Outside SF → pure void black, fully transparent
    if (v_cityMask < 0.001) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
      return;
    }

    vec3 baseColor = vec3(0.02, 0.015, 0.04);
    vec3 silencedColor = vec3(0.008, 0.005, 0.012);
    float disp = v_displacement;
    float amp = clamp(v_totalAmp, 0.0, 1.0);

    // Topographic contour rings
    float contourScale = 28.0;
    float contourLine = abs(fract(disp * contourScale) - 0.5);
    float contour = smoothstep(0.08, 0.02, contourLine) * amp;

    vec3 incidentColor = v_waveColor;
    float ampBoost = pow(amp, 0.6);
    vec3 violetAccent = vec3(0.38, 0.08, 0.65);
    vec3 glowColor = mix(incidentColor * 1.8, violetAccent, pow(amp, 2.0) * 0.5);
    vec3 col = mix(baseColor, glowColor, ampBoost * 0.85);
    vec3 contourColor = mix(glowColor * 1.5, vec3(0.8, 0.75, 0.95), amp * 0.4);
    col = mix(col, contourColor, contour * 0.9);
    col = mix(col, silencedColor, v_silenced * 0.92);

    // Apply city mask — soft feathered edge at SF boundary
    col *= v_cityMask;

    // City boundary edge glow — faint violet line at the limit
    float edgeGlow = 1.0 - smoothstep(0.0, 0.018, v_cityMask);
    col += vec3(0.12, 0.05, 0.25) * edgeGlow * 0.6;

    gl_FragColor = vec4(col, v_cityMask);
  }
`;

interface DisturbanceFieldProps {
  activeWaves: ActiveWave[];
  currentTime: number;
}

const SILENCED_UVS: [number, number][] = [
  latLngToUV(37.8030, -122.4360),
  latLngToUV(37.7925, -122.4382),
  latLngToUV(37.7874, -122.4481),
  latLngToUV(37.7984, -122.4348),
];

export default function DisturbanceField({ activeWaves, currentTime }: DisturbanceFieldProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { size } = useThree();

  const uniforms = useMemo(() => {
    const origins = Array(MAX_WAVES).fill(null).map(() => new THREE.Vector2(0, 0));
    const amplitudes = new Float32Array(MAX_WAVES);
    const ageNorm = new Float32Array(MAX_WAVES);
    const colors = Array(MAX_WAVES).fill(null).map(() => new THREE.Vector3(0, 0, 0));
    const silencedZones = SILENCED_UVS.map(([u, v]) => new THREE.Vector2(u, v));
    while (silencedZones.length < 8) silencedZones.push(new THREE.Vector2(0, 0));
    return {
      u_time: { value: 0 },
      u_numWaves: { value: 0 },
      u_origins: { value: origins },
      u_amplitudes: { value: amplitudes },
      u_ageNorm: { value: ageNorm },
      u_colors: { value: colors },
      u_silencedZones: { value: silencedZones },
      u_numSilenced: { value: SILENCED_UVS.length },
    };
  }, []);

  const geometry = useMemo(() => {
    // Let's create a plane that explicitly matches the exact GEO_ASPECT in 3D space.
    return new THREE.PlaneGeometry(GEO_ASPECT * 2.5, 2.5, 256, 256);
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.ShaderMaterial;
    mat.uniforms.u_time.value = clock.getElapsedTime();
    const count = Math.min(activeWaves.length, MAX_WAVES);
    mat.uniforms.u_numWaves.value = count;
    const WAVE_LIFE = 6.0;
    for (let i = 0; i < count; i++) {
      const { incident, firedAt } = activeWaves[i];
      const [u, v] = latLngToUV(incident.lat, incident.lng);
      mat.uniforms.u_origins.value[i].set(u, v);
      const baseAmp = TYPE_AMPLITUDE[incident.type] * incident.severity;
      mat.uniforms.u_amplitudes.value[i] = baseAmp;
      const age = (currentTime - firedAt) / WAVE_LIFE;
      mat.uniforms.u_ageNorm.value[i] = Math.min(age, 1.0);
      const [r, g, b] = TYPE_COLORS[incident.type];
      mat.uniforms.u_colors.value[i].set(r, g, b);
    }
    for (let i = count; i < MAX_WAVES; i++) {
      mat.uniforms.u_amplitudes.value[i] = 0;
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        transparent={true}
      />
    </mesh>
  );
}
