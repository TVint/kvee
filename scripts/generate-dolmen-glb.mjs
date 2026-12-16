import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 bifrontal carved-face Dolmen sculpture in volcanic pumice:
 * - Side 1 (+Z, dolmen3D_1.jpg): Strong archaic carved face with prominent brow arches,
 *   deeply recessed eye sockets + sculpted lids, bold broad nose with sharp underside shadow,
 *   high cheekbones, carved mouth slit & heavy chin.
 * - Side 2 (-Z, dolmen3D_2.jpg): Second distinct carved face on the opposite side with
 *   twin-crested crown, dramatic brow arch, deep eye cavities, sculpted nasal ridge,
 *   stepped cheeks & deep carved mouth hollow.
 * Output: public/models/dolmen.glb
 */

function gauss(d, sigma) {
  return Math.exp(-(d * d) / (2 * sigma * sigma));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function fbm3(x, y, z) {
  const n1 = Math.sin(x * 3.4 + y * 2.6) * Math.cos(z * 3.1 - x * 1.9);
  const n2 = Math.sin(x * 7.2 - z * 5.8 + y * 4.5) * 0.45;
  const n3 = Math.cos(y * 12.1 + x * 9.7 - z * 8.9) * 0.22;
  return (n1 + n2 + n3) / 1.67;
}

/**
 * Evaluates a strongly carved archaic stone face relief in local face coordinates:
 * fx in [-1, 1] (left-right), fy in [-1, 1] (bottom-top).
 */
function evalCarvedFaceRelief(fx, fy, variant) {
  let d = 0;

  if (variant === 'front') {
    // 1. Cranial dome & temple framing
    const forehead = gauss(Math.hypot(fx * 0.85, (fy - 0.62) * 1.25), 0.34);
    d += forehead * 0.16;

    // 2. Strong arched brow ridges (sweeping downward at temples)
    const browArcY = 0.26 - Math.pow(Math.abs(fx), 1.6) * 0.26;
    const browBand = gauss(fy - browArcY, 0.085) * smoothstep(0.76, 0.25, Math.abs(fx));
    const glabella = gauss(Math.hypot(fx * 1.8, (fy - 0.24) * 2.2), 0.18);
    d += browBand * 0.26 + glabella * 0.12;

    // 3. Deeply recessed eye sockets + sculpted eyeball/eyelid mounds inside
    const eyeLX = -0.31;
    const eyeRX = 0.31;
    const eyeY = 0.06;

    const socketL = gauss(Math.hypot((fx - eyeLX) * 1.15, (fy - eyeY) * 1.65), 0.18);
    const socketR = gauss(Math.hypot((fx - eyeRX) * 1.12, (fy - eyeY) * 1.6), 0.19);
    const lidL = gauss(Math.hypot((fx - eyeLX) * 1.75, (fy - (eyeY + 0.01)) * 2.8), 0.14);
    const lidR = gauss(Math.hypot((fx - eyeRX) * 1.75, (fy - (eyeY + 0.01)) * 2.8), 0.14);
    const eyeSlitL = gauss(Math.hypot((fx - eyeLX) * 1.6, (fy - (eyeY - 0.02)) * 5.2), 0.13);
    const eyeSlitR = gauss(Math.hypot((fx - eyeRX) * 1.6, (fy - (eyeY - 0.02)) * 5.2), 0.13);

    d -= socketL * 0.34 + socketR * 0.38;
    d += lidL * 0.14 + lidR * 0.14;
    d -= eyeSlitL * 0.09 + eyeSlitR * 0.09;

    // 4. Bold sculpted nose (bridge + broad lower tip + nostrils + crisp shadow under tip)
    const noseBridge =
      gauss(fx, 0.115 + Math.max(0, -fy) * 0.08) *
      smoothstep(0.32, 0.16, fy) *
      smoothstep(-0.34, -0.14, fy);
    const noseTip = gauss(Math.hypot(fx * 1.25, (fy + 0.24) * 1.9), 0.19);
    const nostrilL = gauss(Math.hypot((fx + 0.12) * 2.4, (fy + 0.30) * 2.6), 0.13);
    const nostrilR = gauss(Math.hypot((fx - 0.12) * 2.4, (fy + 0.30) * 2.6), 0.13);
    const underNoseCut = gauss(Math.hypot(fx * 1.1, (fy + 0.36) * 4.2), 0.18);

    d += noseBridge * 0.30 + noseTip * 0.28 + nostrilL * 0.09 + nostrilR * 0.09;
    d -= underNoseCut * 0.18;

    // 5. High sculpted cheekbones & nasolabial folds
    const cheekL = gauss(Math.hypot((fx + 0.46) * 1.0, (fy + 0.16) * 1.25), 0.24);
    const cheekR = gauss(Math.hypot((fx - 0.46) * 1.0, (fy + 0.16) * 1.25), 0.24);
    const foldL = gauss(Math.hypot((fx + 0.28) * 2.0, (fy + 0.36) * 1.4), 0.17);
    const foldR = gauss(Math.hypot((fx - 0.28) * 2.0, (fy + 0.36) * 1.4), 0.17);
    d += cheekL * 0.18 + cheekR * 0.18 - foldL * 0.10 - foldR * 0.10;

    // 6. Sculpted lips, deep horizontal mouth slit & strong chin
    const upperLip = gauss(Math.hypot(fx * 0.95, (fy + 0.46) * 4.0), 0.18);
    const mouthSlit = gauss(Math.hypot(fx * 0.78, (fy + 0.54) * 5.4), 0.18);
    const lowerLip = gauss(Math.hypot(fx * 0.95, (fy + 0.62) * 3.8), 0.18);
    const chin = gauss(Math.hypot(fx * 0.88, (fy + 0.74) * 2.2), 0.24);

    d += upperLip * 0.15 - mouthSlit * 0.28 + lowerLip * 0.16 + chin * 0.16;

    // 7. Lower-right carved stone hollow from dolmen3D_1.jpg
    const rightHollow = gauss(Math.hypot(fx - 0.56, fy + 0.62), 0.18);
    d -= rightHollow * 0.22;
  } else {
    // BACK FACE (-Z, dolmen3D_2.jpg): Dramatic expressive carved archaic face
    // 1. Twin-crested brow crown
    const crestL = gauss(Math.hypot((fx + 0.32) * 1.1, (fy - 0.60) * 1.3), 0.26);
    const crestR = gauss(Math.hypot((fx - 0.28) * 1.1, (fy - 0.64) * 1.3), 0.26);
    const crownDip = gauss(Math.hypot(fx * 1.8, (fy - 0.64) * 1.4), 0.18);
    d += crestL * 0.20 + crestR * 0.22 - crownDip * 0.12;

    // 2. Sweeping heavy horseshoe brow arch
    const browArcY = 0.28 - Math.pow(Math.abs(fx), 1.45) * 0.32;
    const browArch = gauss(fy - browArcY, 0.09) * smoothstep(0.78, 0.22, Math.abs(fx));
    d += browArch * 0.30;

    // 3. Deeply carved expressive eye caverns + sculpted brow shadow
    const eyeLX = -0.30;
    const eyeRX = 0.30;
    const eyeY = 0.05;

    const socketL = gauss(Math.hypot((fx - eyeLX) * 1.1, (fy - eyeY) * 1.45), 0.20);
    const socketR = gauss(Math.hypot((fx - eyeRX) * 1.15, (fy - (eyeY + 0.02)) * 1.55), 0.19);
    const lidL = gauss(Math.hypot((fx - eyeLX) * 1.8, (fy - (eyeY + 0.02)) * 2.9), 0.13);
    const lidR = gauss(Math.hypot((fx - eyeRX) * 1.8, (fy - (eyeY + 0.03)) * 2.9), 0.13);

    d -= socketL * 0.40 + socketR * 0.36;
    d += lidL * 0.12 + lidR * 0.12;

    // 4. Long bold sculptural nose with angular bridge & flared base
    const noseBridge =
      gauss(fx + 0.02, 0.11 + Math.max(0, -fy) * 0.07) *
      smoothstep(0.34, 0.18, fy) *
      smoothstep(-0.32, -0.12, fy);
    const noseTip = gauss(Math.hypot((fx + 0.02) * 1.3, (fy + 0.24) * 1.8), 0.18);
    const underNose = gauss(Math.hypot(fx * 1.2, (fy + 0.35) * 4.0), 0.17);
    d += noseBridge * 0.34 + noseTip * 0.26 - underNose * 0.18;

    // 5. Angular carved cheekbones & vertical stone flank planes
    const cheekL = gauss(Math.hypot((fx + 0.48) * 1.05, (fy + 0.18) * 1.2), 0.24);
    const cheekR = gauss(Math.hypot((fx - 0.48) * 1.05, (fy + 0.16) * 1.2), 0.24);
    const hollowCheekL = gauss(Math.hypot((fx + 0.26) * 1.8, (fy + 0.34) * 1.5), 0.16);
    const hollowCheekR = gauss(Math.hypot((fx - 0.26) * 1.8, (fy + 0.34) * 1.5), 0.16);
    d += cheekL * 0.20 + cheekR * 0.20 - hollowCheekL * 0.12 - hollowCheekR * 0.12;

    // 6. Deeply carved open/archaic mouth cavity & heavy basal jaw
    const upperLip = gauss(Math.hypot(fx * 1.0, (fy + 0.45) * 3.8), 0.17);
    const mouthCavern = gauss(Math.hypot(fx * 0.95, (fy + 0.56) * 3.2), 0.18);
    const lowerJaw = gauss(Math.hypot(fx * 0.82, (fy + 0.72) * 2.4), 0.22);

    d += upperLip * 0.16 - mouthCavern * 0.34 + lowerJaw * 0.18;
  }

  return d;
}

function buildDolmenGeometry() {
  // High-resolution monolith sphere for crisp carved stone planes on both faces
  const geo = new THREE.SphereGeometry(1.0, 112, 88);
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // 1. Monolithic Dolmen head silhouette: wide solid base tapering to sculpted twin-dome crown
    const heightT = (ny + 1) * 0.5;
    const taperX = 1.18 - heightT * 0.36;
    const taperZ = 1.04 - heightT * 0.22;

    let x = nx * taperX;
    let y = ny * 1.12;
    let z = nz * taperZ;

    // Flatten the bottom base so the Dolmen stands solidly
    if (y < -0.82) {
      y = -0.82 - (y + 0.82) * 0.14;
    }

    // Subtle lateral temple compression to make the two opposite faces feel like a sculpted Janus head
    const sideMask = smoothstep(0.45, 0.92, Math.abs(nx)) * (1 - Math.abs(nz) * 0.5);
    x *= 1 - sideMask * 0.08;

    // Twin cranial crowns (one above front face +Z, one above back face -Z)
    const frontCrown = gauss(Math.hypot(nx * 0.8, ny - 0.76, nz - 0.42), 0.36);
    const backCrown = gauss(Math.hypot(nx * 0.8, ny - 0.78, nz + 0.42), 0.36);
    const midGroove = gauss(Math.hypot(ny - 0.86, nz), 0.16);
    y += frontCrown * 0.18 + backCrown * 0.20 - midGroove * 0.12;

    // 2. Apply strongly carved face #1 on +Z
    if (nz > 0.02) {
      const frontMask = smoothstep(0.02, 0.36, nz);
      const faceDisp = evalCarvedFaceRelief(nx, ny, 'front') * frontMask;
      z += faceDisp;
    }

    // 3. Apply strongly carved face #2 on -Z (mirror X so left/right read naturally when orbiting behind)
    if (nz < -0.02) {
      const backMask = smoothstep(0.02, 0.36, -nz);
      const faceDisp = evalCarvedFaceRelief(-nx, ny, 'back') * backMask;
      z -= faceDisp;
    }

    // 4. Subtle hand-hewn pumice stone irregularity (kept gentle so facial features stay crisp)
    const stoneNoise = fbm3(x * 1.8, y * 1.8, z * 1.8);
    const microCrag = fbm3(x * 4.8 + 1.3, y * 4.8, z * 4.8 - 0.7);
    const radialBoost = 1 + stoneNoise * 0.024 + microCrag * 0.01;

    pos.setXYZ(i, x * radialBoost, y * radialBoost, z * radialBoost);
  }

  geo.computeVertexNormals();
  return geo;
}

function pad4(buf) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, 0)]);
}

function writeGLB(parts, outPath) {
  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];

  let byteOffset = 0;

  function appendBufferView(typedArray, target) {
    const raw = Buffer.from(
      typedArray.buffer,
      typedArray.byteOffset,
      typedArray.byteLength
    );
    const padded = pad4(raw);
    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: raw.length,
      ...(target ? { target } : {}),
    });
    chunks.push(padded);
    byteOffset += padded.length;
    return viewIndex;
  }

  for (const part of parts) {
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    geo.computeVertexNormals();

    const posAttr = geo.getAttribute('position');
    const normAttr = geo.getAttribute('normal');

    const posArray = new Float32Array(posAttr.array);
    const normArray = new Float32Array(normAttr.array);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posArray.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (posArray[i + k] < min[k]) min[k] = posArray[i + k];
        if (posArray[i + k] > max[k]) max[k] = posArray[i + k];
      }
    }

    const posView = appendBufferView(posArray, 34962);
    const normView = appendBufferView(normArray, 34962);

    const posAccessor = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126,
      count: posAttr.count,
      type: 'VEC3',
      min,
      max,
    });

    const normAccessor = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normAttr.count,
      type: 'VEC3',
    });

    const meshIndex = meshes.length;
    meshes.push({
      name: part.name,
      primitives: [
        {
          attributes: {
            POSITION: posAccessor,
            NORMAL: normAccessor,
          },
          material: part.materialIndex,
          mode: 4,
        },
      ],
    });

    nodes.push({
      name: part.name,
      mesh: meshIndex,
    });
  }

  const binBuffer = Buffer.concat(chunks);

  const gltf = {
    asset: {
      version: '2.0',
      generator: 'KVEE Procedural Dolmen Pumice Sculpture Builder',
    },
    scene: 0,
    scenes: [
      {
        name: 'KVEE_Dolmen_Pumice',
        nodes: nodes.map((_, i) => i),
      },
    ],
    nodes,
    meshes,
    materials: [
      {
        name: 'VolcanicPumiceStone',
        pbrMetallicRoughness: {
          baseColorFactor: [0.87, 0.88, 0.87, 1.0],
          metallicFactor: 0.02,
          roughnessFactor: 0.94,
        },
      },
    ],
    accessors,
    bufferViews,
    buffers: [
      {
        byteLength: binBuffer.length,
      },
    ],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonRem = jsonBuf.length % 4;
  if (jsonRem !== 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(4 - jsonRem, 0x20)]);
  }

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4);

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4);

  const glb = Buffer.concat([
    header,
    jsonChunkHeader,
    jsonBuf,
    binChunkHeader,
    binBuffer,
  ]);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glb);
  console.log(
    `Generated ${outPath} (${(glb.length / 1024).toFixed(1)} KB, ${parts.length} mesh)`
  );
}

const dolmenGeo = buildDolmenGeometry();
writeGLB(
  [
    {
      name: 'DolmenPumiceMonolith',
      geometry: dolmenGeo,
      materialIndex: 0,
    },
  ],
  path.resolve('public/models/dolmen.glb')
);
