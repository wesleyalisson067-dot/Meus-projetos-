// Cria o LOD1 (mesmos vértices, menos índices), comprime com meshopt e grava. uso: node feras_b_empacotar.mjs entrada.glb saida.glb [tris do lod1]
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import fs from 'fs'; import path from 'path';
const B = process.env.NODE_FERAS || '/tmp/claude-0/s/637253342454/scratchpad/node/', rq = createRequire(B), im = n => import(pathToFileURL(rq.resolve(n)).href);
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), { meshopt } = await im('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await im('meshoptimizer');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [, , e, s, alvo = 3000] = process.argv, d = await io.read(e), r = d.getRoot(), p = r.listMeshes()[0].listPrimitives()[0], ix = new Uint32Array(p.getIndices().getArray()), ps = p.getAttribute('POSITION'), P = new Float32Array(ps.getArray()), n = Math.min(+alvo, ix.length / 9 | 0) * 3;
let [q] = MeshoptSimplifier.simplify(ix, P, 3, n, 1, ['Prune', 'Permissive']); if (q.length > n * 1.35) [q] = MeshoptSimplifier.simplifySloppy(ix, P, 3, null, n, 1);
const a = d.createAccessor('lod1').setType('SCALAR').setArray(ps.getCount() < 65536 ? new Uint16Array(q) : q).setBuffer(r.listBuffers()[0]), pr = d.createPrimitive().setIndices(a).setMaterial(p.getMaterial()); for (const k of p.listSemantics()) pr.setAttribute(k, p.getAttribute(k));
const nm = r.listNodes().find(x => x.getName() === 'malha'); r.listScenes()[0].addChild(d.createNode('malha1').setMesh(d.createMesh('lod1').addPrimitive(pr)).setSkin(nm.getSkin()));
await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeTexcoord: 12, quantizeNormal: 10, quantizeColor: 8, quantizeWeight: 8 })); fs.mkdirSync(path.dirname(s), { recursive: true }); await io.write(s, d);
console.log(' glb', path.basename(s), (fs.statSync(s).size / 1024 | 0) + ' KB', 'lod0', ix.length / 3, 'lod1', q.length / 3);
