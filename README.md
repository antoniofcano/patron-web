# Orzando · Web

Repositorio de publicación pública de las presentaciones de Orzando mediante GitHub Pages. Patrón se conserva como nombre interno y en las aplicaciones enlazadas durante la transición.

- [Inicio](https://antoniofcano.github.io/patron-web/)
- [Orzando Learn](https://antoniofcano.github.io/patron-web/metodo.html)
- [Orzando SIM](https://antoniofcano.github.io/patron-web/sim.html)
- [Vessel](https://antoniofcano.github.io/patron-web/vessel.html)
- [Cómo ayudar](https://antoniofcano.github.io/patron-web/ayuda.html)

Esta web enseña el proyecto a quien ayuda a probarlo y depurarlo. No publica material para inversores: ni tarifas, ni hipótesis comerciales, ni modelos financieros. No copiar documentos, registros, secretos ni modelos financieros privados a este repositorio; revisar textos y enlaces antes de publicar.

## Revisión antes de publicar

- Las cinco páginas comparten `assets/site-nav.css`: colores, fuentes, navegación, portadas y controles.
- Las cifras de SIM distinguen la etiqueta `v1.0.1` (21 actividades) de los cambios desplegados posteriores (22 actividades); el resto se contrasta con los repositorios técnicos.
- Las portadas son conceptuales; el modelo sigue sin validación náutica. Las cuentas, el nombre técnico Patrón y las URL de las aplicaciones no se migran desde esta web.
- La publicación de GitHub Pages se hace únicamente desde `main` tras aprobar la revisión.

### Comprobaciones

`python3 tests/validate.py` verifica las cinco páginas, enlaces internos, anclas, recursos, navegación y cifras. `node tests/logic.cjs` prueba la lógica de la demo de carta y compartir el reto sin navegador ni envíos externos. Para validar también la presentación y las interacciones con Chromium, instala Playwright (`npm install --no-save --no-package-lock playwright@1.62.1`, `npx playwright install chromium`) y ejecuta `node tests/browser.cjs`. La revisión de PR ejecuta ambas pruebas sin desplegar el sitio. Las pruebas emuladas no sustituyen a las de los dispositivos reales.
