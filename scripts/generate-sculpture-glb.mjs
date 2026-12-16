import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 procedural sculpture faithfully matching scultura3D.jpg:
 * - Sweeping planar face-profile with slender diagonal stem, protruding nose (left),
 *   curled lip hook & eye fin (right), and wide curved upper scythe crown with carved reliefs
 * - Boat/axe-shaped lower sculptural foot elevated on two thin mounting pins
 * - Angled diamond/pentagonal wooden pedestal with geometric carved side reliefs
 * Output: public/models/sculpture.glb
 */

function createSculptureProfileShape() {
  const s = new THREE.Shape();

  // Start at bottom-left flat edge of the sculptural foot
  s.moveTo(-0.78, 0.04);
  s.lineTo(-0.96, 0.14); // Sharp far-left triangular prow
  s.lineTo(-0.62, 0.42); // Upper-left triangle peak
  s.lineTo(-0.54, 0.34); // Small notch before neck
  s.lineTo(-0.46, 0.42);

  // Left outer contour of slender ascending neck
  s.quadraticCurveTo(-0.42, 0.62, -0.36, 0.78);
  s.quadraticCurveTo(-0.30, 0.96, -0.22, 1.12);

  // Protruding rounded nose pointing left
  s.lineTo(-0.34, 1.18);
  s.quadraticCurveTo(-0.44, 1.24, -0.36, 1.32);
  // Straight diagonal nose bridge ascending to right
  s.lineTo(0.18, 1.62);

  // Slender forehead stem sweeping up into the upper scythe crown
  s.quadraticCurveTo(0.36, 1.80, 0.48, 2.04);
  s.quadraticCurveTo(0.52, 2.18, 0.42, 2.40); // Sharp upper-left crown tip

  // Wide sweeping outer upper arc of the scythe crown
  s.quadraticCurveTo(0.96, 2.32, 1.34, 1.98);
  s.quadraticCurveTo(1.58, 1.76, 1.72, 1.54); // Razor-sharp far-right scythe tip

  // Inner concave underside arc of the scythe crown returning to forehead
  s.quadraticCurveTo(1.42, 1.82, 1.04, 1.92);
  s.quadraticCurveTo(0.72, 1.98, 0.50, 1.86);
  s.quadraticCurveTo(0.38, 1.74, 0.28, 1.58);

  // Protruding eye/wing fin on back-right side of bridge
  s.quadraticCurveTo(0.46, 1.46, 0.58, 1.26); // Outer-right wing tip
  s.quadraticCurveTo(0.42, 1.32, 0.30, 1.34);
  s.lineTo(0.24, 1.30); // Small inward hook under eye fin
  s.lineTo(0.34, 1.38);
  s.lineTo(0.20, 1.52);

  // Descend back-right side of nose bridge to the curled lip hook
  s.lineTo(-0.18, 1.28);
  s.quadraticCurveTo(-0.24, 1.22, -0.14, 1.16);
  // Upward-curling lip/mouth hook on right
  s.quadraticCurveTo(0.06, 1.06, 0.14, 1.16);
  s.quadraticCurveTo(0.18, 1.22, 0.14, 1.26);
  s.quadraticCurveTo(0.22, 1.20, 0.18, 1.10);
  s.quadraticCurveTo(0.10, 0.98, -0.12, 1.06);

  // Descend front-right of neck with small chin spur
  s.lineTo(-0.24, 0.86);
  s.lineTo(-0.10, 0.80); // Small chin spur pointing right
  s.lineTo(-0.26, 0.74);

  // Curved lower neck widening into the right foot blade
  s.quadraticCurveTo(-0.32, 0.56, -0.34, 0.40);
  s.quadraticCurveTo(-0.16, 0.22, 0.18, 0.24);
  s.quadraticCurveTo(0.42, 0.26, 0.56, 0.28);
  s.quadraticCurveTo(0.62, 0.24, 0.56, 0.16);
  s.lineTo(0.42, 0.04); // Bottom-right corner of foot

  // Flat underside of foot back to start
  s.lineTo(-0.78, 0.04);

  return s;
}

function createPedestalShape() {
  // Angled diamond/shield plinth matching scultura3D.jpg (front corner facing viewer)
  const s = new THREE.Shape();
  s.moveTo(-0.72, 0.14);
  s.lineTo(0.0, 0.56);
  s.lineTo(0.72, 0.14);
  s.lineTo(0.62, -0.34);
  s.lineTo(0.0, -0.58);
  s.lineTo(-0.62, -0.34);
  s.closePath();
  return s;
}

function buildParts() {
  const parts = [];

  // 1. Main sculpted profile silhouette
  const profileShape = createSculptureProfileShape();
  const profileGeo = new THREE.ExtrudeGeometry(profileShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 32,
  });
  profileGeo.translate(0, 0.14, -0.036);
  profileGeo.computeVertexNormals();
  parts.push({
    name: 'SculptureProfile',
    geometry: profileGeo,
    materialIndex: 0,
  });

  // 2. Carved geometric relief inlays on both sides of the upper scythe crown
  const crownReliefs = [
    { x: 0.56, y: 2.34, w: 0.11, h: 0.16, rot: -0.25 },
    { x: 0.78, y: 2.26, w: 0.14, h: 0.14, rot: -0.38 },
    { x: 1.02, y: 2.14, w: 0.13, h: 0.12, rot: -0.52 },
    { x: 1.24, y: 1.98, w: 0.11, h: 0.09, rot: -0.64 },
  ];
  crownReliefs.forEach((r, idx) => {
    for (const side of [-1, 1]) {
      const geo = new THREE.BoxGeometry(r.w, r.h, 0.022);
      geo.rotateZ(r.rot);
      geo.translate(r.x, r.y, side * 0.044);
      geo.computeVertexNormals();
      parts.push({
        name: `CrownRelief_${idx + 1}_${side > 0 ? 'F' : 'B'}`,
        geometry: geo,
        materialIndex: 0,
      });
    }
  });

  // 3. Two thin mounting pins elevating the foot slightly above the wooden pedestal
  for (const [idx, px] of [
    [1, -0.52],
    [2, 0.16],
  ]) {
    const pinGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.16, 10);
    pinGeo.translate(px, 0.11, 0);
    pinGeo.computeVertexNormals();
    parts.push({
      name: `MountPin_${idx}`,
      geometry: pinGeo,
      materialIndex: 0,
    });
  }

  // 4. Angled diamond wooden pedestal (rotated into XZ horizontal plane)
  const pedShape = createPedestalShape();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  pedGeo.rotateX(Math.PI / 2);
  pedGeo.translate(-0.14, 0.04, 0);
  pedGeo.computeVertexNormals();
  parts.push({
    name: 'WoodPedestalCore',
    geometry: pedGeo,
    materialIndex: 1,
  });

  // 5. Geometric carved relief blocks around the pedestal front & back facets
  const plinthReliefs = [
    { x: -0.52, y: -0.12, z: 0.30, w: 0.18, h: 0.18, d: 0.04, ry: -0.52 },
    { x: -0.28, y: -0.12, z: 0.44, w: 0.16, h: 0.20, d: 0.04, ry: -0.52 },
    { x: 0.02, y: -0.12, z: 0.44, w: 0.18, h: 0.18, d: 0.04, ry: 0.52 },
    { x: 0.26, y: -0.12, z: 0.30, w: 0.16, h: 0.16, d: 0.04, ry: 0.52 },
    { x: -0.52, y: -0.12, z: -0.30, w: 0.18, h: 0.18, d: 0.04, ry: 0.52 },
    { x: 0.26, y: -0.12, z: -0.30, w: 0.16, h: 0.16, d: 0.04, ry: -0.52 },
  ];
  plinthReliefs.forEach((r, idx) => {
    const geo = new THREE.BoxGeometry(r.w, r.h, r.d);
    geo.rotateY(r.ry);
    geo.translate(r.x, r.y, r.z);
    geo.computeVertexNormals();
    parts.push({
      name: `WoodPedestalRelief_${idx + 1}`,
      geometry: geo,
      materialIndex: 1,
    });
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
      generator: 'KVEE Procedural Sculpture Builder v2',
    },
    scene: 0,
    scenes: [
      {
        name: 'KVEE_Sculpture',
        nodes: nodes.map((_, i) => i),
      },
    ],
    nodes,
    meshes,
    materials: [
      {
        name: 'DarkWoodProfile',
        pbrMetallicRoughness: {
          baseColorFactor: [0.32, 0.2, 0.12, 1.0],
          metallicFactor: 0.06,
          roughnessFactor: 0.68,
        },
      },
      {
        name: 'DarkWoodPedestal',
        pbrMetallicRoughness: {
          baseColorFactor: [0.28, 0.17, 0.1, 1.0],
          metallicFactor: 0.06,
          roughnessFactor: 0.72,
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
writeGLB(parts, path.resolve('public/models/sculpture.glb'));
