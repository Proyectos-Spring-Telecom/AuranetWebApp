import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { environment } from './environments/environment';

import config from 'devextreme/core/config';
import { DxDateBoxComponent } from 'devextreme-angular/ui/date-box';
import { claves } from './claves'; // lo genera generar-claves.js a partir de src/environments/.env

config({ licenseKey: claves.devextremeLicense } as any);

// Google Maps: los componentes esperan a que exista window.google.maps.
if (claves.googleMapsKey) {
  const mapas = document.createElement('script');
  mapas.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(claves.googleMapsKey)}&libraries=drawing&v=weekly`;
  mapas.async = true;
  document.head.appendChild(mapas);
}

// Los formularios inician las fechas con '' y el calendario de DevExtreme lo toma como fecha inválida:
// al cambiar a meses/años la vista queda vacía. Solo al dx-date-box se le entrega null;
// el valor del formulario no cambia (writeValue no notifica al form).
const escribirFecha = DxDateBoxComponent.prototype.writeValue;
DxDateBoxComponent.prototype.writeValue = function (valor: any) {
  return escribirFecha.call(this, valor === '' ? null : valor);
};

if (environment.production) {
  enableProdMode();
}
platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.error(err));
