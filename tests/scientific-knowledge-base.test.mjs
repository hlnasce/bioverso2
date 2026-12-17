import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const base=JSON.parse(await readFile(new URL("../assets/scientific-knowledge-base.json",import.meta.url),"utf8"));
const catalog=JSON.parse(await readFile(new URL("../assets/prokaryotic-cell.json",import.meta.url),"utf8"));
const refs=new Map(base.references.map(r=>[r.id,r])); const ids=new Set(catalog.structures.map(s=>s.id));
assert.equal(base.locale,"pt-BR"); assert.equal(base.metadata.humanSpecialistReview,"pending");
assert.equal(base.structures.length,catalog.structures.length);
for(const s of base.structures){assert.ok(ids.has(s.catalogId),`ID ausente: ${s.id}`);for(const level of ["discovery","investigation","advanced"])assert.ok(s.teaching[level],`nível faltante: ${s.id}/${level}`);assert.ok(s.referenceIds.length);}
for(const item of [...base.structures,...base.concepts,...base.faq,...base.investigativePrompts,...base.relations]){for(const id of item.referenceIds??[])assert.ok(refs.has(id),`referência inexistente ${id}`);}
for(const r of base.references)assert.ok(r.url.startsWith("https://"));
assert.ok(base.concepts.some(c=>c.id==="prokaryote-no-mitochondria"));
console.log(`Base científica íntegra: ${base.structures.length} estruturas, ${base.concepts.length} conceitos, ${base.faq.length} FAQs, ${refs.size} referências.`);
