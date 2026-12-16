# AuraNet Web

## Instalación

1. Pide la carpeta `environments` al responsable del proyecto y ponla dentro de `src`. Debe quedar `src/environments` con `environment.ts`, `environment.prod.ts` y `.env`. Sin ella el proyecto no compila.
2. `npm install`
3. `npm start` y abrir https://localhost:4200

Si cambias `src/environments/.env`, vuelve a ejecutar `npm start`. Para compilar usa `npm run build`, no `ng build` directo.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory. Use the `--prod` flag for a production build.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via [Protractor](http://www.protractortest.org/).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI README](https://github.com/angular/angular-cli/blob/master/README.md).
