import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 bifrontal monolith sculpture faithfully inspired by
 * dolmen3D_1.jpg (front face, +Z) and dolmen3D_2.jpg (back face, -Z) in volcanic pumice stone.
 * Output: public/models/dolmen.glb
 */

function gauss(d, sigma) {
  return Math.exp(-(d * d) / (2 * sigma * sigma));
}

function fbm3(x, y, z) {
  const n1 = Math.sin(x * 3.1 + y * 2.4) * Math.cos(z * 2.9 - x * 1.7);
  const n2 = Math.sin(x * 6.7 - z * 5.3 + y * 4.1) * 0.5;
  const n3 = Math.cos(y * 11.3 + x * 9.1 - z * 8.4) * 0.25;
  return (n1 + n2 + n3) / 1.75;
}

function buildDolmenGeometry() {
  // High-density organic monolith sphere sculpted on both +Z and -Z faces
  const geo = new THREE.SphereGeometry(1.0, 80, 64);
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // 1. Global Dolmen trapezoid silhouette: broader heavy base tapering to twin domes on top
    const heightT = (ny + 1) * 0.5; // 0 at bottom, 1 at top
    const taperX = 1.24 - heightT * 0.44;
    const taperZ = 1.12 - heightT * 0.28;

    let x = nx * taperX;
    let y = ny * 1.06;
    let z = nz * taperZ;

    // Flatten the resting base cleanly
    if (y < -0.76) {
      y = -0.76 - (y + 0.76) * 0.16;
    }

    // Twin cranial domes along Z (+Z dome slightly front-left, -Z dome slightly back-right)
    const frontDome = gauss(Math.hypot(nx + 0.08, ny - 0.72, nz - 0.42), 0.36);
    const backDome = gauss(Math.hypot(nx - 0.14, ny - 0.76, nz + 0.46), 0.36);
    const twinGroove = gauss(Math.hypot(ny - 0.84, nz), 0.18);
    y += (frontDome * 0.24 + backDome * 0.26 - twinGroove * 0.14);

    // 2. FRONT FACE (+Z, dolmen3D_1.jpg)
    if (nz > -0.1) {
      const frontMask = THREE.MathUtils.smoothstep(nz, -0.1, 0.28);

      // Arched brow ridges
      const browL = gauss(Math.hypot((nx + 0.34) * 0.9, (ny - 0.24) * 2.1), 0.22);
      const browR = gauss(Math.hypot((nx - 0.34) * 0.9, (ny - 0.26) * 2.1), 0.22);

      // Deeply carved eye sockets under brows
      const eyeL = gauss(Math.hypot((nx + 0.36) * 1.15, (ny - 0.08) * 1.65), 0.19);
      const eyeR = gauss(Math.hypot((nx - 0.34) * 1.1, (ny - 0.08) * 1.55), 0.21);

      // Broad sculpted nose bridge & prominent lower nose tip
      const noseBridge = gauss(Math.hypot(nx * 1.8, (ny + 0.06) * 0.95), 0.22);
      const noseTip = gauss(Math.hypot((nx + 0.04) * 1.35, (ny + 0.28) * 1.6), 0.21);

      // Prominent cheekbones sweeping outward
      const cheekL = gauss(Math.hypot(nx + 0.52, ny + 0.22), 0.28);
      const cheekR = gauss(Math.hypot(nx - 0.50, ny + 0.24), 0.28);

      // Horizontal carved mouth slit + heavy lower jaw
      const mouthSlit = gauss(Math.hypot(nx * 0.65, (ny + 0.58) * 3.8), 0.18);
      const chin = gauss(Math.hypot(nx * 0.9, (ny + 0.70) * 2.0), 0.24);

      // Lower-right carved hollow visible in dolmen3D_1.jpg
      const rightHollow = gauss(Math.hypot(nx - 0.54, ny + 0.62), 0.20);

      const frontDisp =
        (browL * 0.14 +
          browR * 0.16 -
          eyeL * 0.22 -
          eyeR * 0.28 +
          noseBridge * 0.16 +
          noseTip * 0.22 +
          cheekL * 0.10 +
          cheekR * 0.12 -
          mouthSlit * 0.16 +
          chin * 0.10 -
          rightHollow * 0.24) *
        frontMask;

      z += frontDisp;
    }

    // 3. BACK FACE (-Z, dolmen3D_2.jpg)
    if (nz < 0.1) {
      const backMask = THREE.MathUtils.smoothstep(-nz, -0.1, 0.28);

      // Dramatic horseshoe brow arch on left-center
      const backArchTop = gauss(Math.hypot((nx + 0.18) * 0.85, (ny - 0.18) * 2.0), 0.24);
      const backEyeCavern = gauss(Math.hypot((nx + 0.26) * 1.15, (ny - 0.02) * 1.45), 0.21);

      // Diagonal sculpted nasal ridge descending down-right
      const diagDist = Math.abs((nx - 0.04) * 0.85 + (ny + 0.14) * 0.52);
      const diagMask = gauss(ny + 0.16, 0.36);
      const backRidge = gauss(diagDist, 0.16) * diagMask;

      // Stepped vertical flank on the right side
      const flankStep = gauss(Math.hypot(nx - 0.56, ny + 0.08), 0.30);
      const flankGroove = gauss(Math.hypot((nx - 0.34) * 2.2, ny + 0.06), 0.22);

      // Deep basal mouth/cavern at bottom center-left
      const backMouthHollow = gauss(Math.hypot(nx + 0.22, ny + 0.62), 0.20);

      // Secondary upper-left horn/crest
      const backCrestL = gauss(Math.hypot(nx + 0.42, ny - 0.56), 0.24);

      const backDisp =
        (backArchTop * 0.18 -
          backEyeCavern * 0.28 +
          backRidge * 0.18 +
          flankStep * 0.14 -
          flankGroove * 0.16 -
          backMouthHollow * 0.25 +
          backCrestL * 0.16) *
        backMask;

      z -= backDisp;
    }

    // 4. Organic hand-carved stone irregularity
    const stoneNoise = fbm3(x * 1.6, y * 1.6, z * 1.6);
    const microCrag = fbm3(x * 4.2 + 1.3, y * 4.2, z * 4.2 - 0.7);
    const radialBoost = 1 + stoneNoise * 0.045 + microCrag * 0.016;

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
