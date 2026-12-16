import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 procedural sculpture faithfully inspired by argento3D.jpg:
 * - Solid beveled wooden base block (materialIndex 1 -> wood)
 * - Upper sweeping metallic arch with left-pointing spikes and right hook (materialIndex 0 -> metal)
 * - Lower sculpted metallic crest with left-reaching 3-pronged claw (materialIndex 0 -> metal)
 * Output: public/models/argento.glb
 */

function createUpperMetalArchShape() {
  const s = new THREE.Shape();

  // Left triangular foot resting on wood base
  s.moveTo(-1.22, 0.0);
  s.lineTo(-0.68, 0.0);

  // Inner ascending arch from right edge of foot
  s.quadraticCurveTo(-0.70, 0.34, -0.52, 0.62);
  // Smooth inner vault sweeping right under the main beam
  s.quadraticCurveTo(-0.22, 0.84, 0.14, 0.80);
  s.lineTo(0.28, 0.76);
  // Small inward barb on underside
  s.quadraticCurveTo(0.18, 0.84, 0.22, 0.90);
  // Undulating middle bridge underside
  s.quadraticCurveTo(0.40, 0.96, 0.56, 0.84);
  s.quadraticCurveTo(0.70, 0.78, 0.82, 0.84);
  // Downward spike beneath the hook junction
  s.lineTo(0.89, 0.70);
  s.lineTo(0.93, 0.86);
  // Inner curve of right hook
  s.quadraticCurveTo(1.06, 1.10, 1.21, 1.04);
  s.quadraticCurveTo(1.30, 0.98, 1.24, 0.80);
  s.quadraticCurveTo(1.16, 0.64, 1.15, 0.52);

  // Tip of right hook curving back up along outer edge
  s.quadraticCurveTo(1.22, 0.66, 1.32, 0.86);
  s.quadraticCurveTo(1.38, 1.04, 1.36, 1.22);
  // Sharp top crest at upper-right tip
  s.quadraticCurveTo(1.26, 1.14, 1.12, 1.12);
  s.quadraticCurveTo(0.96, 1.10, 0.89, 0.92);

  // Upper undulating spine moving left
  s.quadraticCurveTo(0.72, 0.86, 0.56, 0.92);
  s.quadraticCurveTo(0.36, 1.04, 0.12, 0.98);
  // Long sleek upper-left wing
  s.quadraticCurveTo(-0.36, 0.92, -0.94, 0.88);
  s.quadraticCurveTo(-0.98, 0.86, -0.90, 0.83);
  // Upper-left notched barbs
  s.lineTo(-0.70, 0.79);
  s.lineTo(-0.78, 0.74);
  s.lineTo(-0.58, 0.69);
  s.lineTo(-0.54, 0.64);
  // Lower-left blade fin
  s.lineTo(-0.84, 0.60);
  s.lineTo(-0.62, 0.54);
  // Outer diagonal slope back down to left foot
  s.quadraticCurveTo(-0.82, 0.32, -1.22, 0.0);

  return s;
}

function createLowerMetalClawShape() {
  const s = new THREE.Shape();

  // Base resting on wood plinth (right half)
  s.moveTo(0.06, 0.0);
  s.lineTo(1.18, 0.0);

  // Right vertical wall with subtle inward curve
  s.quadraticCurveTo(1.14, 0.16, 1.16, 0.32);
  // Stepped right shoulder
  s.lineTo(0.96, 0.27);
  s.lineTo(0.93, 0.37);
  s.quadraticCurveTo(0.84, 0.36, 0.76, 0.39);
  // Rounded central dome
  s.quadraticCurveTo(0.64, 0.52, 0.46, 0.48);
  s.quadraticCurveTo(0.34, 0.44, 0.32, 0.32);

  // Concave saddle dipping toward left arm
  s.quadraticCurveTo(0.14, 0.19, -0.14, 0.21);
  // Slanted upward fin on the bridge
  s.lineTo(0.04, 0.38);
  s.lineTo(-0.01, 0.46);
  s.quadraticCurveTo(-0.14, 0.32, -0.34, 0.29);

  // 3-pronged claw reaching left
  // Top claw prong
  s.quadraticCurveTo(-0.48, 0.36, -0.58, 0.43);
  s.quadraticCurveTo(-0.65, 0.44, -0.54, 0.38);
  // Middle claw prong
  s.quadraticCurveTo(-0.58, 0.32, -0.68, 0.28);
  s.quadraticCurveTo(-0.74, 0.23, -0.60, 0.26);
  // Lower long fang pointing down
  s.quadraticCurveTo(-0.60, 0.14, -0.58, 0.04);
  s.quadraticCurveTo(-0.52, 0.14, -0.46, 0.22);

  // Underside of left arm returning to base
  s.lineTo(-0.28, 0.26);
  s.lineTo(-0.26, 0.12);
  s.quadraticCurveTo(-0.06, 0.18, 0.06, 0.0);

  return s;
}

function createWoodBaseGeometry() {
  const shape = new THREE.Shape();
  const w = 1.68;
  const h = 0.28;
  const r = 0.02;

  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0.04, -0.30, -0.48);
  geo.computeVertexNormals();
  return geo;
}

function buildParts() {
  const parts = [];

  // 1. Upper sweeping metallic arch
  const archShape = createUpperMetalArchShape();
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 32,
  });
  archGeo.translate(0, 0.0, -0.0325);
  archGeo.computeVertexNormals();
  parts.push({
    name: 'MetalArchBody',
    geometry: archGeo,
    materialIndex: 0,
  });

  // 2. Lower sculpted metallic claw & crest
  const clawShape = createLowerMetalClawShape();
  const clawGeo = new THREE.ExtrudeGeometry(clawShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 32,
  });
  clawGeo.translate(0, 0.0, -0.0325);
  clawGeo.computeVertexNormals();
  parts.push({
    name: 'MetalLowerClaw',
    geometry: clawGeo,
    materialIndex: 0,
  });

  // 3. Solid carved wood base plinth
  const woodBaseGeo = createWoodBaseGeometry();
  parts.push({
    name: 'WoodBasePlinth',
    geometry: woodBaseGeo,
    materialIndex: 1,
  });

  return parts;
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
      generator: 'KVEE Procedural Argento Sculpture Builder',
    },
    scene: 0,
    scenes: [
      {
        name: 'KVEE_Argento_Sculpture',
        nodes: nodes.map((_, i) => i),
      },
    ],
    nodes,
    meshes,
    materials: [
      {
        name: 'BurnishedSilverMetal',
        pbrMetallicRoughness: {
          baseColorFactor: [0.84, 0.85, 0.87, 1.0],
          metallicFactor: 0.92,
          roughnessFactor: 0.24,
        },
      },
      {
        name: 'WalnutWoodBase',
        pbrMetallicRoughness: {
          baseColorFactor: [0.42, 0.24, 0.14, 1.0],
          metallicFactor: 0.05,
          roughnessFactor: 0.78,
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
    `Generated ${outPath} (${(glb.length / 1024).toFixed(1)} KB, ${parts.length} meshes)`
  );
}

const parts = buildParts();
writeGLB(parts, path.resolve('public/models/argento.glb'));
