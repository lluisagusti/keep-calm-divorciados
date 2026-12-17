# KEEP CALM DIVORCIADOS — web del juego de cartas

Sitio estático, mobile-first y open-source para **KEEP CALM DIVORCIADOS**, la colección fan de 357 cartas paródicas.

Incluye reglas absurdas pero jugables, un índice de todas las cartas por categorías, una ficha por carta y un **Modo risa**: un slideshow que se pasa con un dedo en móvil, con un clic en escritorio y con las flechas del teclado.

## Qué hay dentro

- **357 cartas** en JSON (`src/data/cards.json`), con sus imágenes optimizadas en WebP.
- **Índice** por categorías: Bestias, Herramientas, Terrenos, Full Art, Holográficas y Raras/Épicas.
- **357 fichas individuales** en `dist/cartas/<slug>.html`.
- **Reglas** completas: preparación, turno, conceptos (PACIENCIA, BB, COR, Sellos, EXP), tipos de carta, modos y FAQ.
- **Modo risa** con las 42 cartas más divertidas primero y las 357 en bucle.
- **Ilustraciones** grimdark originales para el sitio, además de la galería.
- **Open source**: código MIT y contenido CC BY-NC-SA 4.0.

## Requisitos

- Node.js 18 o superior (recomendado 20+)
- npm
- git y una cuenta de GitHub para publicar

## Empezar

```bash
npm install
npm run dev        # construye dist/ y sirve la vista local en http://127.0.0.1:4173/
```

Otros scripts:

```bash
npm run build      # genera dist/ sin servidor
npm run preview    # sirve dist/ ya construido
npm run deploy     # construye y publica dist/ en la rama gh-pages
```

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube este proyecto a la rama `main`.
2. Sustituye el usuario de ejemplo en `src/site.json` (`repoUrl`) y en `package.json` (`repository.url`).
3. El repositorio incluye el workflow `.github/workflows/deploy.yml`: cada push a `main` construye `dist/` y lo publica en la rama `gh-pages` usando la dependencia `gh-pages`.
4. En GitHub ve a **Settings → Pages** y elige:
   - **Source**: *Deploy from a branch*
   - **Branch**: `gh-pages` / `/ (root)`
5. Guarda. En unos minutos la web estará en `https://TU_USUARIO.github.io/TU_REPO/`.

Para subir las dos ramas ya creadas en el repositorio local:

```bash
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
git push origin gh-pages
```

También puedes publicar desde tu máquina:

```bash
npm run deploy
```

El script `deploy` usa `predeploy` para ejecutar `npm run build` y después `gh-pages -d dist -b gh-pages --dotfiles`. Necesitarás permisos de escritura sobre el repositorio (por ejemplo, un token de GitHub configurado en git).

### Ramas

- `main`: código fuente, datos, scripts, configuración y este README.
- `gh-pages`: el sitio ya construido (`dist/`), que es lo que sirve GitHub Pages. Se actualiza con `npm run deploy` o con el workflow.

> El repositorio local ya incluye las ramas `main` y `gh-pages`. Si solo subes `main` a GitHub, la rama `gh-pages` se creará o actualizará la primera vez que se ejecute el workflow o `npm run deploy`.
> `dist/` y `node_modules/` están en `.gitignore`: no se versionan en `main`.

## Estructura del proyecto

```
.
├── .github/workflows/deploy.yml   # publicación automática en gh-pages
├── public/                        # archivos que se copian tal cual a dist/
├── scripts/
│   ├── build.mjs                  # genera las páginas y las 357 fichas
│   └── serve.mjs                  # servidor local de vista previa
├── src/
│   ├── site.json                  # URLs, créditos y licencias del sitio
│   ├── data/
│   │   ├── cards.json             # las 357 cartas
│   │   └── risa-curated.json      # orden inicial del Modo risa
│   └── assets/
│       ├── cards/full/            # cartas en WebP (675×900)
│       ├── cards/thumb/           # miniaturas WebP (300×400)
│       ├── gallery/               # ilustraciones de la galería
│       ├── illustrations/         # hero, reglas, colección, código abierto
│       ├── css/styles.css
│       └── js/site.js
├── _raw/                          # ilustraciones originales sin optimizar (ignorado por git)
├── LICENSE                        # MIT (código)
├── LICENSE-CONTENT.md             # CC BY-NC-SA 4.0 (cartas y textos)
└── package.json
```

## Añadir o cambiar cartas

1. Añade el objeto de la carta a `src/data/cards.json` respetando los campos existentes.
2. Coloca la imagen completa en `src/assets/cards/full/<slug>.webp` (675×900) y la miniatura en `src/assets/cards/thumb/<slug>.webp` (300×400).
3. Si quieres que aparezca al principio del slideshow, añade su `slug` a `src/data/risa-curated.json`. El resto de cartas se añade automáticamente al final del mazo.
4. Ejecuta `npm run build`.

Las categorías del índice se calculan solas a partir de `type`, `rarity`, `holo`, `fullArt` y `rare`. Las cartas pueden aparecer en varias categorías.

## Cambiar la configuración del sitio

Edita `src/site.json`:

- `repoUrl`: URL de tu repositorio en GitHub.
- `siteUrl`: opcional. Si lo rellenas (por ejemplo `https://lluisagusti.github.io/keep-calm-divorciados`), las imágenes de redes sociales (Open Graph) usan la URL absoluta.
- `originalGameUrl` / `originalGameLabel`: atribución al juego original.
- `codeLicense` / `contentLicense`: nombres que se muestran en las licencias.

## Créditos y licencias

- **Juego original**: [Warhammer 40K](https://warhammer40000.com/). Inspiración, nombres de cartas y lista de cartas. Proyecto fan no oficial, sin afiliación.
- **Cartas, textos y reglas**: KEEP CALM DIVORCIADOS, bajo **CC BY-NC-SA 4.0** (`LICENSE-CONTENT.md`).
- **Código**: MIT (`LICENSE`).
- **Ilustraciones**: generadas para esta colección con herramientas de imagen de IA. Las Full Art reutilizan la ilustración de su carta base.
- **Tipografías**: Cinzel y Spectral, de Google Fonts (SIL Open Font License).
- **Herramientas**: Node.js, sharp y gh-pages.

Sin cookies, sin rastreadores, sin formularios. Hecho con demasiado café y cartas.
