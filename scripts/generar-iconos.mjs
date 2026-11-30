/**
 * Genera src/lib/iconosLineas.tsx con los íconos de Phosphor que usa el sitio,
 * solo en el estilo "regular" (el que se ve en la página).
 *
 * La librería trae cada ícono en 6 estilos y los manda todos al celular
 * (unos 80 KB comprimidos). Así se manda solo el que usamos, con el mismo dibujo.
 *
 * Para sumar un ícono: agregalo al import de src/lib/iconosRubro.tsx
 * y corré `node scripts/generar-iconos.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const fuente = path.join(raiz, 'src/lib/iconosRubro.tsx');
const destino = path.join(raiz, 'src/lib/iconosLineas.tsx');
const require = createRequire(path.join(raiz, 'package.json'));
const defsDir = path.join(path.dirname(require.resolve('@phosphor-icons/react')), 'defs');

const codigo = fs.readFileSync(fuente, 'utf8');
const bloque = codigo.match(/import\s*\{([^}]*)\}\s*from\s*'\.\/iconosLineas'/);
if (!bloque) throw new Error("No encontré el import de './iconosLineas' en iconosRubro.tsx");
const nombres = bloque[1].split(',').map((s) => s.trim()).filter(Boolean).sort();

const atributo = (k, v) => `${k === 'class' ? 'className' : k}="${String(v)}"`;
function jsx(el) {
  if (el == null || el === false) return '';
  if (Array.isArray(el)) return el.map(jsx).join('');
  const { children, ...props } = el.props ?? {};
  const hijos = children == null ? [] : Array.isArray(children) ? children : [children];
  if (typeof el.type !== 'string') return hijos.map(jsx).join(''); // Fragment
  const attrs = Object.entries(props).map(([k, v]) => atributo(k, v)).join(' ');
  return hijos.length ? `<${el.type} ${attrs}>${hijos.map(jsx).join('')}</${el.type}>` : `<${el.type} ${attrs} />`;
}

let salida = `// GENERADO por scripts/generar-iconos.mjs — no editar a mano.
// Íconos de Phosphor (phosphoricons.com, licencia MIT), solo en estilo "regular".
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { xmlns: 'http://www.w3.org/2000/svg', width: '1em', height: '1em', fill: 'currentColor', viewBox: '0 0 256 256' } as const;
`;
for (const n of nombres) {
  const archivo = path.join(defsDir, `${n}.es.js`);
  if (!fs.existsSync(archivo)) throw new Error(`No existe el ícono ${n} en Phosphor`);
  const { default: pesos } = await import(pathToFileURL(archivo).href);
  const regular = pesos.get('regular');
  salida += `\nexport function ${n}(props: P) {\n  return <svg {...base} {...props}>${jsx(regular)}</svg>;\n}\n`;
}
fs.writeFileSync(destino, salida);
console.log(`Listo: ${nombres.length} íconos en ${path.relative(raiz, destino)}`);
