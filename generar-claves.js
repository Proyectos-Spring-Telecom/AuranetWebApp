// Lee src/environments/.env (o las variables de entorno) y genera src/claves.ts, que no se sube a git.
// Se ejecuta solo con npm install, npm start y npm run build.
const fs = require('fs');
const path = require('path');

const origen = path.join(__dirname, 'src', 'environments', '.env');
const datos = {};

if (!fs.existsSync(path.join(__dirname, 'src', 'environments', 'environment.ts'))) {
  console.warn('\n[AuraNet] Falta la carpeta src/environments. Pídela al responsable del proyecto: sin ella no compila.\n');
}

if (fs.existsSync(origen)) {
  for (const linea of fs.readFileSync(origen, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const par = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(linea);
    if (par) datos[par[1]] = par[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const leer = (nombre) => process.env[nombre] || datos[nombre] || '';
const claves = {
  devextremeLicense: leer('DEVEXTREME_LICENSE'),
  googleMapsKey: leer('GOOGLE_MAPS_KEY'),
};

fs.writeFileSync(
  path.join(__dirname, 'src', 'claves.ts'),
  '// Generado por generar-claves.js. No editar ni subir a git.\nexport const claves = ' + JSON.stringify(claves, null, 2) + ';\n',
);

const faltan = [];
if (!claves.devextremeLicense) faltan.push('DEVEXTREME_LICENSE (saldrá el aviso de licencia de DevExtreme)');
if (!claves.googleMapsKey) faltan.push('GOOGLE_MAPS_KEY (no cargarán los mapas)');
if (faltan.length) console.warn('\n[AuraNet] Faltan claves en src/environments/.env:\n  - ' + faltan.join('\n  - ') + '\n');
else console.log('[AuraNet] Claves cargadas.');
