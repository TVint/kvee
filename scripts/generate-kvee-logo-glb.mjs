import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

/**
 * Generates a spec-compliant GLB 2.0 3D extruded KVEE logo sculpture
 * from the exact vector paths of public/assets/logo.svg (viewBox 450x188).
 * Output: public/models/kvee-logo.glb
 */

const SCALE = 0.0085; // Maps 450px width -> ~3.82 world units
const CENTER_X = 231; // Visual horizontal center of the 4 logo shapes (65.5..396.5)
const CENTER_Y = 94;  // Visual vertical center (33..155)

function toWorld(x, y) {
  // Flip SVG Y-down to Three.js Y-up
  return [(x - CENTER_X) * SCALE, (CENTER_Y - y) * SCALE];
}

function makeShapeFromPoints(points) {
  const shape = new THREE.Shape();
  points.forEach(([px, py], i) => {
    const [wx, wy] = toWorld(px, py);
    if (i === 0) shape.moveTo(wx, wy);
    else shape.lineTo(wx, wy);
  });
  shape.closePath();
  return shape;
}

function makeRectShape(x, y, w, h) {
  return makeShapeFromPoints([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
}

function buildLogoParts() {
  const extrudeSettings = {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.024,
    bevelSegments: 4,
    curveSegments: 12,
  };

  // Exact polygon 1 from public/assets/logo.svg
  const mainBodyShape = makeShapeFromPoints([
    [65.5, 94.65],
    [88.49, 64],
    [130.07, 64],
    [103.18, 97.65],
    [140.06, 155],
    [184.88, 155],
    [140.15, 64],
    [179.46, 64],
    [196.34, 115],
    [213.42, 64],
    [250.1, 64],
    [213.44, 155.26],
    [321.5, 155.14],
    [321.5, 128],
    [259.5, 128],
    [259.5, 103],
    [321.5, 103],
    [321.5, 88],
    [260.5, 88],
    [260.5, 64],
    [321.5, 64],
    [321.5, 33],
    [65.5, 33],
  ]);

  // Exact polygon 2 (lower-left triangle of K)
  const kFootShape = makeShapeFromPoints([
    [67.5, 134.55],
    [67.5, 155],
    [103.39, 155],
    [81.21, 120.93],
  ]);

  // Exact rectangles of final E bars
  const eTopBarShape = makeRectShape(348.5, 68, 48, 17);
  const eBottomBarShape = makeRectShape(348.5, 103, 48, 24);

  const specs = [
    { name: 'KVEE_MainBody', shape: mainBodyShape },
    { name: 'KVEE_KFoot', shape: kFootShape },
    { name: 'KVEE_EBarTop', shape: eTopBarShape },
    { name: 'KVEE_EBarBottom', shape: eBottomBarShape },
  ];

  return specs.map(({ name, shape }) => {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.translate(0, 0, -extrudeSettings.depth * 0.5);
    geo.computeVertexNormals();
    return { name, geometry: geo, materialIndex: 0 };
  });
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
      generator: 'KVEE 3D Logo Builder',
    },
    scene: 0,
    scenes: [
      {
        name: 'KVEE_3D_Logo',
        nodes: nodes.map((_, i) => i),
      },
    ],
    nodes,
    meshes,
    materials: [
      {
        name: 'KVEE_Silver',
        pbrMetallicRoughness: {
          baseColorFactor: [0.88, 0.89, 0.91, 1.0],
          metallicFactor: 0.94,
          roughnessFactor: 0.18,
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

const parts = buildLogoParts();
writeGLB(parts, path.resolve('public/models/kvee-logo.glb'));
