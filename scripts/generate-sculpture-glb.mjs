import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 procedural sculpture inspired by scultura3D.jpg:
 * - Planar extruded modernist face-profile with crescent crown
 * - Chunky brutalist plinth pedestal with geometric side reliefs
 * Output: public/models/sculpture.glb
 */

function createProfileShape() {
  // Trace silhouette in 2D (X: left-right, Y: bottom-top) matching 0° turntable view
  const s = new THREE.Shape();

  // Base collar resting on pedestal (left tip -> right tip)
  s.moveTo(-0.72, 0.0);
  s.quadraticCurveTo(-0.2, -0.08, 0.48, -0.02);
  s.lineTo(0.62, 0.14);
  s.quadraticCurveTo(0.32, 0.1, 0.05, 0.14);

  // Back of neck rising diagonally to right
  s.quadraticCurveTo(-0.08, 0.45, 0.08, 0.85);
  // Protruding eye/ear fin on back side
  s.lineTo(0.28, 0.72);
  s.lineTo(0.36, 0.8);
  s.lineTo(0.18, 1.05);

  // Upper sweep into crescent crown (right-hand arc)
  s.quadraticCurveTo(0.45, 1.48, 0.78, 1.56);
  s.quadraticCurveTo(1.16, 1.58, 1.48, 1.12);
  // Outer sweeping scythe tip
  s.quadraticCurveTo(1.22, 1.66, 0.68, 1.98);
  s.lineTo(0.42, 2.02);

  // Inner forehead descending from crown
  s.quadraticCurveTo(0.48, 1.62, 0.14, 1.24);
  // Forehead -> Nose bridge -> Nose tip (pointing left)
  s.lineTo(-0.18, 1.02);
  s.quadraticCurveTo(-0.34, 0.94, -0.26, 0.82);
  // Under-nose -> Upper lip
  s.lineTo(-0.04, 0.72);
  s.quadraticCurveTo(-0.16, 0.66, -0.06, 0.58);
  // Lower lip -> Chin
  s.lineTo(-0.18, 0.46);
  s.quadraticCurveTo(-0.22, 0.32, -0.26, 0.18);
  // Front neck -> Base left curve
  s.quadraticCurveTo(-0.42, 0.14, -0.58, 0.22);
  s.lineTo(-0.72, 0.0);

  return s;
}

function buildParts() {
  const parts = [];

  // 1. Extruded face-profile sculpture
  const profileShape = createProfileShape();
  const profileGeo = new THREE.ExtrudeGeometry(profileShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 28,
  });
  profileGeo.translate(0, 0.22, -0.0425);
  profileGeo.computeVertexNormals();
  parts.push({
    name: 'SculptureProfile',
    geometry: profileGeo,
    materialIndex: 0,
  });

  // 2. Main plinth block
  const plinthGeo = new THREE.BoxGeometry(1.12, 0.34, 0.92, 2, 2, 2);
  plinthGeo.translate(-0.04, 0.05, 0);
  plinthGeo.computeVertexNormals();
  parts.push({
    name: 'PlinthCore',
    geometry: plinthGeo,
    materialIndex: 1,
  });

  // 3. Plinth geometric relief plates (brutalist carved bands)
  const reliefSpecs = [
    { w: 0.24, h: 0.18, d: 0.04, x: -0.34, y: 0.05, z: 0.47 },
    { w: 0.18, h: 0.22, d: 0.04, x: 0.02, y: 0.04, z: 0.47 },
    { w: 0.22, h: 0.16, d: 0.04, x: 0.32, y: 0.06, z: 0.47 },
    { w: 0.24, h: 0.18, d: 0.04, x: -0.34, y: 0.05, z: -0.47 },
    { w: 0.18, h: 0.22, d: 0.04, x: 0.02, y: 0.04, z: -0.47 },
    { w: 0.22, h: 0.16, d: 0.04, x: 0.32, y: 0.06, z: -0.47 },
    { w: 0.04, h: 0.18, d: 0.26, x: 0.53, y: 0.05, z: -0.2 },
    { w: 0.04, h: 0.2, d: 0.24, x: 0.53, y: 0.04, z: 0.22 },
    { w: 0.04, h: 0.18, d: 0.26, x: -0.61, y: 0.05, z: -0.2 },
    { w: 0.04, h: 0.2, d: 0.24, x: -0.61, y: 0.04, z: 0.22 },
  ];

  reliefSpecs.forEach((r, idx) => {
    const geo = new THREE.BoxGeometry(r.w, r.h, r.d);
    geo.translate(r.x, r.y, r.z);
    geo.computeVertexNormals();
    parts.push({
      name: `PlinthRelief_${idx + 1}`,
      geometry: geo,
      materialIndex: 0,
    });
  });

  // 4. Lower pedestal collar
  const collarGeo = new THREE.BoxGeometry(0.76, 0.16, 0.62);
  collarGeo.translate(-0.04, -0.2, 0);
  collarGeo.computeVertexNormals();
  parts.push({
    name: 'PlinthCollar',
    geometry: collarGeo,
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
      componentType: 5126, // FLOAT
      count: posAttr.count,
      type: 'VEC3',
      min,
      max,
    });

    const normAccessor = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126, // FLOAT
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
          mode: 4, // TRIANGLES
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
      generator: 'KVEE Procedural Sculpture Builder',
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
        name: 'BrutalistIron',
        pbrMetallicRoughness: {
          baseColorFactor: [0.88, 0.88, 0.86, 1.0],
          metallicFactor: 0.45,
          roughnessFactor: 0.42,
        },
      },
      {
        name: 'MonolithPlinth',
        pbrMetallicRoughness: {
          baseColorFactor: [0.72, 0.72, 0.7, 1.0],
          metallicFactor: 0.2,
          roughnessFactor: 0.65,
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
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4); // version 2
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  const glb = Buffer.concat([
    header,
    jsonChunkHeader,
    jsonBuf,
    binChunkHeader,
    binBuffer,
  ]);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, glb);
  console.log(`Generated ${outPath} (${(glb.length / 1024).toFixed(1)} KB, ${parts.length} meshes)`);
}

const parts = buildParts();
writeGLB(parts, path.resolve('public/models/sculpture.glb'));
