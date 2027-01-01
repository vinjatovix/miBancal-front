# Referencia de diseño

> Extraído el 2026-10-04 de los prototipos de Stitch ("Botanical Precision"). Los prototipos no se versionan en el repo.
> **Solo valen los colores, la tipografía y la distribución.** El contenido y los componentes de los prototipos **no son correctos** y no se usan como especificación funcional ni de datos.
> Paleta, tipografía, radios, espaciado, sombras y anillo de foco están definidos como custom properties en `src/styles/tokens.css` y aplicados en todas las pantallas existentes (feature 009). Fuera de ese archivo no hay colores literales.
> **Nota de gobernanza (FR-040)**: Los tokens Material 3 originales quedan marcados como **heredados** y conviven temporalmente con el nuevo sistema de diseño accesible hasta su retirada en T143. El nuevo sistema se basa en roles semánticos emparejados (con contraste WCAG 2.2 AAA garantizado) y primitivas de familia privadas.

## Sistema de diseño accesible (Spec 039)

### Familias de color (primitivas privadas)

Las variables `--palette-*` son privadas de `src/styles/tokens.css` y no se consumen directamente en componentes:

- `forest`: verde bosque (`--palette-forest-50` a `950`), acción principal, enlaces y foco.
- `sage`: verde salvia (`--palette-sage-50` a `900`), selección activa y confirmación de éxito.
- `earth`: ocres y tierras (`--palette-earth-50` a `600`), acentos cálidos y bancales.
- `harvest`: ámbar cosecha (`--palette-harvest-50` a `600`), advertencias y medidores.
- `clay`: terracota arcilla (`--palette-clay-50` a `990`), errores y acciones destructivas.
- `sky`: azul cielo (`--palette-sky-50` a `600`), mensajes informativos y roles de usuario.
- `neutral`: escala neutra cálida (`--palette-neutral-50` a `980`), superficies, texto y bordes.

### Roles semánticos (ambos temas)

| Rol                    | Claro     | Oscuro    | Uso                                                 |
| ---------------------- | --------- | --------- | --------------------------------------------------- |
| `bg-page`              | `#f3f8f4` | `#0f1714` | Fondo de página y barra del navegador               |
| `bg-surface`           | `#ffffff` | `#16201b` | Tarjetas, cabecera, menús, diálogos, toasts, campos |
| `bg-sunken`            | `#e9f1eb` | `#121b17` | Listas, zonas agrupadas, carril de medidores        |
| `bg-hover`             | `#dfe9e2` | `#1f2b25` | Hover de filas, chips y botones planos              |
| `bg-inverse`           | `#1e2a24` | `#e2ebe5` | Fondos de tooltips e invertidos                     |
| `bg-scrim`             | `fg` 40%  | negro 65% | Velo de modales y cajones vía `color-mix`           |
| `fg`                   | `#13201a` | `#e2ebe5` | Texto principal (≥ 7:1)                             |
| `fg-muted`             | `#35443c` | `#b8c7be` | Texto secundario y auxiliar (≥ 7:1)                 |
| `fg-placeholder`       | `#55635b` | `#97a69d` | Placeholders en campos de formulario (≥ 4.5:1)      |
| `fg-link`              | `#1c5236` | `#9fd8b5` | Enlaces en texto y navegación (≥ 7:1)               |
| `fg-on-inverse`        | `#eef5f0` | `#14201a` | Texto sobre superficies invertidas (≥ 7:1)          |
| `border-decor`         | `#c4d0c7` | `#34443b` | Separadores y divisores decorativos                 |
| `border-control`       | `#62726a` | `#8a9b91` | Bordes de campos y controles (≥ 3:1)                |
| `border-strong`        | `#3f4e46` | `#aebdb4` | Bordes activos y destacados (≥ 3:1)                 |
| `focus`                | `#1f5038` | `#9fe0b8` | Anillo global de foco accesible (≥ 3:1)             |
| `action-bg`            | `#1f5038` | `#8fd0a9` | Fondo de acción principal                           |
| `action-bg-hover`      | `#163d2a` | `#a6dcbb` | Hover de acción principal                           |
| `action-bg-active`     | `#0e2c1e` | `#bde7cc` | Active de acción principal                          |
| `on-action`            | `#ffffff` | `#0a2116` | Texto e icono sobre acción principal (≥ 7:1)        |
| `secondary-fg`         | `#1f5038` | `#9fd8b5` | Texto de acción secundaria (≥ 7:1)                  |
| `secondary-border`     | `#1f5038` | `#8fd0a9` | Borde de acción secundaria (≥ 3:1)                  |
| `selected-bg`          | `#d2e8d8` | `#24402f` | Fondo de selección activa                           |
| `on-selected`          | `#10301e` | `#d4efdc` | Texto de selección activa (≥ 7:1)                   |
| `selected-indicator`   | `#2c6a48` | `#8fd0a9` | Indicador visual de selección (≥ 3:1)               |
| `plan-bed-bg`          | `#f5eadc` | `#443626` | Bancal en el plano                                  |
| `plan-bed-selected-bg` | `#d2e8d8` | `#24523b` | Bancal seleccionado en el plano                     |
| `plan-bed-conflict-bg` | `#ffcfc4` | `#3d1d17` | Bancal en conflicto en el plano                     |
| `plan-greenhouse-bg`   | `#cfe8f7` | `#173a50` | Fondo del invernadero                               |
| `plan-greenhouse-wall` | `#1d6390` | `#86c3ea` | Pared del invernadero (≥ 3:1)                       |
| `plan-on-greenhouse`   | `#0f3d5c` | `#cfe8f7` | Nombre del invernadero (≥ 7:1)                      |
| `plan-guide`           | `#a3b0a7` | `#89938c` | Espacio de cada planta y guías de cota (≥ 1,4:1)    |
| `earth-bg`             | `#f5e8da` | `#3a2a1b` | Fondo tierra / acento cálido                        |
| `on-earth`             | `#4f2e10` | `#f3dcc3` | Texto sobre fondo tierra (≥ 7:1)                    |
| `earth-accent`         | `#8a5a2e` | `#d9a876` | Borde o icono sobre tierra (≥ 3:1)                  |
| `success-bg`           | `#ddf0e2` | `#183526` | Fondo de éxito                                      |
| `on-success`           | `#0f3d22` | `#c9ecd5` | Texto sobre fondo de éxito (≥ 7:1)                  |
| `success-icon`         | `#3a8657` | `#93e0ae` | Icono y borde de éxito (≥ 3:1)                      |
| `warning-bg`           | `#fcecc7` | `#3a2e10` | Fondo de aviso                                      |
| `on-warning`           | `#4a3200` | `#f8e2a8` | Texto sobre fondo de aviso (≥ 7:1)                  |
| `warning-icon`         | `#8a5b00` | `#e7b54a` | Icono y borde de aviso (≥ 3:1)                      |
| `error-bg`             | `#fbe3dc` | `#3d1d17` | Fondo de error                                      |
| `on-error`             | `#6e1a0c` | `#ffd9cf` | Texto sobre fondo de error (≥ 7:1)                  |
| `error-icon`           | `#8e2513` | `#e8806a` | Icono y borde de error (≥ 3:1)                      |
| `error-text`           | `#8c2412` | `#ffb3a3` | Texto de error inline junto a campo (≥ 7:1)         |
| `danger-bg`            | `#9e2c17` | `#ffab98` | Fondo de acción destructiva                         |
| `danger-bg-hover`      | `#82220f` | `#ffc2b3` | Hover destructivo                                   |
| `on-danger`            | `#ffffff` | `#3d0c03` | Texto sobre fondo destructivo (≥ 7:1)               |
| `info-bg`              | `#dcebf4` | `#132d3d` | Fondo informativo                                   |
| `on-info`              | `#0b3550` | `#cfe6f5` | Texto sobre fondo informativo (≥ 7:1)               |
| `info-icon`            | `#1d6390` | `#86c3ea` | Icono y borde informativo (≥ 3:1)                   |
| `disabled-bg`          | `#e4e9e6` | `#222c27` | Fondo de control deshabilitado                      |
| `on-disabled`          | `#56635c` | `#94a299` | Texto de control deshabilitado (≥ 4.5:1)            |
| `disabled-border`      | `#6c7a72` | `#6f8077` | Borde de control deshabilitado (≥ 3:1)              |

### Foco, objetivo táctil y movimiento

- **Foco global**: `--focus-ring-width: 2px`, `--focus-ring-offset: 2px`, `--focus-ring-color: var(--color-focus)`. En `:focus-visible`, outline de 2px sólido sin halos ni `box-shadow` difusos.
- **Objetivos táctiles**: `--target-min: 24px` con ratón, sea cual sea el ancho de la ventana, y `44px` en dispositivos táctiles (`pointer: coarse`). `--target-min-fine: 24px`.
- **Movimiento**: `--motion-fade: 150ms`, `--motion-enter: 200ms`. Se anula o minimiza con `@media (prefers-reduced-motion: reduce)`.

## Decisiones

| Tema   | Decisión                                                                                                                                                                                                                                                                                                                                           | Motivo                                                                                                                                                                                                                                                                                  |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paleta | Los tokens Material 3 de abajo (front-matter del `DESIGN.md` de Stitch, idénticos al `tailwind.config` de todos los prototipos)                                                                                                                                                                                                                    | Es la paleta que realmente pintan los prototipos. Cada fondo tiene su color de texto emparejado (`on-*`), así que el contraste viene resuelto. Se traslada tal cual a custom properties. Los hex sueltos del texto del `DESIGN.md` (`#F9F8F5`, `#6C8A74`, `#D4A373`…) **no** se adoptan |
| Iconos | Iconos vectoriales SVG a todo color (Twemoji), generados a partir de `@twemoji/svg` y renderizados a través de `<Icon />`. Los que usa la estructura de la aplicación (`SHELL_ICONS`) van en el JavaScript inicial, en `iconPaths.tsx`; el resto, en `iconSprite.svg`, que el navegador guarda en caché. Sustituye al antiguo `iconsMap` de texto. | Recupera la viveza, calidez y metáforas botánicas originales (ADN, calavera, maceta, gota de agua, etc.) garantizando renderizado vectorial nítido e idéntico en todas las plataformas y control de accesibilidad.                                                                      |
| Emojis | Se eliminan de la UI al 100%. Sin excepciones. Comprobado en CI con `npm run check:emoji`.                                                                                                                                                                                                                                                         | Decisión de diseño y accesibilidad: coherencia visual multiplataforma y ausencia de ruido en lectores de pantalla.                                                                                                                                                                      |

## Paleta (tokens)

| Token                       | Valor     | Token                        | Valor     |
| --------------------------- | --------- | ---------------------------- | --------- |
| `primary`                   | `#002718` | `on-primary`                 | `#ffffff` |
| `primary-container`         | `#133e2b` | `on-primary-container`       | `#bfedd2` |
| `primary-fixed`             | `#bfedd2` | `primary-fixed-dim`          | `#a3d1b6` |
| `on-primary-fixed`          | `#002113` | `on-primary-fixed-variant`   | `#254f3a` |
| `inverse-primary`           | `#a3d1b6` | `surface-tint`               | `#3d6751` |
| `secondary`                 | `#486551` | `on-secondary`               | `#ffffff` |
| `secondary-container`       | `#caebd1` | `on-secondary-container`     | `#4e6b56` |
| `secondary-fixed`           | `#caebd1` | `secondary-fixed-dim`        | `#aeceb6` |
| `on-secondary-fixed`        | `#042011` | `on-secondary-fixed-variant` | `#314d3a` |
| `tertiary`                  | `#341b00` | `on-tertiary`                | `#ffffff` |
| `tertiary-container`        | `#502f09` | `on-tertiary-container`      | `#c69667` |
| `tertiary-fixed`            | `#ffdcbd` | `tertiary-fixed-dim`         | `#f0bd8b` |
| `on-tertiary-fixed`         | `#2c1600` | `on-tertiary-fixed-variant`  | `#623f18` |
| `error`                     | `#ba1a1a` | `on-error`                   | `#ffffff` |
| `error-container`           | `#ffdad6` | `on-error-container`         | `#93000a` |
| `background`                | `#f3fbf6` | `on-background`              | `#151d1a` |
| `surface`                   | `#f3fbf6` | `on-surface`                 | `#151d1a` |
| `surface-dim`               | `#d3dcd7` | `surface-bright`             | `#f3fbf6` |
| `surface-container-lowest`  | `#ffffff` | `surface-container-low`      | `#edf6f1` |
| `surface-container`         | `#e7f0eb` | `surface-container-high`     | `#e2eae5` |
| `surface-container-highest` | `#dce4e0` | `surface-variant`            | `#dce4e0` |
| `on-surface-variant`        | `#414943` | `outline`                    | `#717973` |
| `outline-variant`           | `#c1c8c1` | `inverse-surface`            | `#2a322f` |
| `inverse-on-surface`        | `#eaf3ee` |                              |           |

Asignación por rol en el front:

- Fondo de página `background`; superficies (tarjetas, barra superior, drawer, sidebar, secciones) `surface-container-lowest`; fondos suaves (listas, badges) `surface-container-low`; hover `surface-container-high` o `elevation-1-hover` en tarjetas.
- Texto principal `on-surface`; etiquetas y texto secundario `on-surface-variant`; enlaces de acción `surface-tint`.
- Estados activos: `primary-container` + `on-primary-container` en página activa, hemisferio activo, meses activos y botón flotante de filtros; `secondary-container` + `on-secondary-container` en filtros activos, pestañas activas y badges de familia y nombre científico.
- Bordes `outline` en controles interactivos y `outline-variant` en superficies y separadores. Error: `error-container` + `on-error-container` con borde `error`. Deshabilitado: `opacity: 0.6`.
- `Loader` con la paleta: tierra `tertiary-container`, semillas `on-tertiary-fixed-variant`, sol y centro de la flor `tertiary-fixed-dim`, tallo `secondary`, hojas `surface-tint`, nube `surface-dim`, gotas `secondary-fixed-dim`, pétalos `tertiary-fixed`.

Equivalencias para quien lea el texto original de Stitch: el verde "Deep Forest Emerald" (`#133E2B`) es `primary-container`; el acento ocre se cubre con `tertiary-fixed-dim` (`#f0bd8b`).

Usos de referencia: `primary-container` para acciones principales, estado activo de navegación, toggles activos, página activa de la paginación y relleno de sliders; `secondary-container` para fondos suaves y filtros activos; `tertiary-fixed-dim` como acento puntual (avisos, siembra, fotoperiodo).

Todos los tokens están en `src/styles/tokens.css` como `--color-<token>`, con el valor de esta tabla. Es el único archivo del front con colores literales.

Derivados (colores de la paleta con transparencia, no colores nuevos): `--color-scrim` = `color-mix(in srgb, var(--color-on-surface) 40%, transparent)` para el overlay del drawer, y `--color-surface-translucent` = `color-mix(in srgb, var(--color-surface) 80%, transparent)` para la cabecera sticky de la ficha.

## Tipografía

| Estilo                | Familia                 | Tamaño / interlineado                 | Peso |
| --------------------- | ----------------------- | ------------------------------------- | ---- |
| `headline-xl`         | Newsreader              | 2.5rem / 3rem (móvil 2rem / 2.5rem)   | 500  |
| `headline-lg`         | Newsreader              | 1.75rem / 2.25rem                     | 500  |
| `headline-md`         | Newsreader              | 1.375rem / 1.75rem                    | 600  |
| `headline-sm`         | Newsreader              | 1.125rem / 1.5rem                     | 600  |
| `taxonomy-scientific` | Newsreader, **cursiva** | 0.875rem / 1.25rem, tracking 0.015em  | 400  |
| `body-lg`             | Manrope                 | 1rem / 1.5rem                         | 400  |
| `body-md`             | Manrope                 | 0.875rem / 1.375rem                   | 400  |
| `body-sm`             | Manrope                 | 0.75rem / 1.125rem                    | 400  |
| `label-lg`            | Manrope                 | 0.875rem / 1.25rem                    | 600  |
| `label-md`            | Manrope                 | 0.75rem / 1rem, tracking 0.025em      | 600  |
| `label-sm`            | Manrope                 | 0.6875rem / 0.875rem, tracking 0.05em | 700  |

Newsreader para titulares, nombres comunes destacados y nombres científicos (en cursiva). Manrope para toda la interfaz, etiquetas, meses, métricas e inputs.

Cada estilo es un token shorthand de `font` (`--type-<estilo>`, por ejemplo `--type-label-lg: 600 0.875rem/1.25rem var(--font-ui)`) más `--tracking-<estilo>` cuando tiene tracking; `headline-xl` cambia a su tamaño móvil con `max-width: 768px`. Las fuentes se sirven desde el propio origen con Fontsource (`@fontsource/manrope` y `@fontsource/newsreader`, solo subconjunto latin): Manrope 400/600/700 y Newsreader 500/600/400 cursiva/600 cursiva, con `font-display: swap` y fuentes de respaldo con métricas ajustadas (`src/styles/fonts.css`). Los nombres científicos usan el componente `ScientificName` (`taxonomy-scientific`, o la variante `title` que hereda el tamaño del titular).

## Forma, espaciado y elevación

- **Radios**: `sm` 0.125rem · `DEFAULT` 0.25rem (inputs, chips de mes, thumbs de slider) · `md` 0.375rem · `lg` 0.5rem (tarjetas, media, menús, botones) · `xl` 0.75rem (paneles de filtros, diálogos) · `full` 9999px (solo badges, etiquetas y toggles tipo pill).
- **Espaciado**: ritmo base de 8px. `space-xs` 0.25rem (solo huecos entre badges), `space-sm` 0.5rem, `space-md` 1rem, `space-lg` 1.5rem, `space-xl` 2.5rem. Gutter 1.25rem (escritorio 1.5rem). Margen lateral 1rem / tablet 2rem / escritorio 3rem.
- **Elevación** con planos tonales y sombras tintadas en verde, no con bordes gruesos:
  - Nivel 1 (tarjetas): `0 1px 3px rgba(19,62,43,0.04), 0 6px 16px rgba(19,62,43,0.03)`; hover `0 8px 24px rgba(19,62,43,0.08)`.
  - Nivel 2 (drawers, menús, modales): `0 12px 32px rgba(19,62,43,0.12)`.
  - Bordes finos de 1px con `outline-variant`.
- **Tokens**: `--radius-sm|default|md|lg|xl|full`, `--space-xs|sm|md|lg|xl`, `--gutter`, `--margin-inline` (1rem; 2rem desde 769px) y `--margin-inline-desktop` (3rem, definido sin conectar porque el front aún no tiene el breakpoint de 1200px), `--elevation-1`, `--elevation-1-hover` y `--elevation-2`.
- **Foco**: anillo común de 2px `primary` con separación de 2px en `:focus-visible` (`src/index.css`), sin estilos de foco propios por componente.

## Distribución

| Breakpoint           | Layout                                                                  |
| -------------------- | ----------------------------------------------------------------------- |
| Escritorio (≥1200px) | Sidebar de filtros sticky de 320px más un grid de 3–4 tarjetas por fila |
| Tablet (768–1199px)  | Filtros en drawer o sheet; grid de 2–3 tarjetas                         |
| Móvil (<768px)       | Una columna; barra o botón flotante para abrir filtros y orden          |

Coincidencias con el front actual: el `Drawer` ya mide 320px por defecto y `PlantsPage` ya cambia de layout a 768px. El front actual no tiene el breakpoint de 1200px.

- **Barra superior**: sticky (`position: sticky; top: 0; z-index: 1000;`), altura fijada mediante `--app-header-height: 64px`, superficie blanca con borde inferior fino; navegación con subrayado de 2px en el elemento activo.
- **Scroll y arquitectura de layout**: scroll vertical único a nivel de `window` del navegador en toda la aplicación (`.app-shell` con `min-height: 100dvh; display: flex; flex-direction: column;`). En `.app-content`, padding estándar de `var(--space-lg)`.
- **Catálogo de plantas**: maquetación fluida `.plants-layout` sin recorte de altura que compensa el padding exterior con margen negativo. Sidebar de escritorio (`.plants-sidebar`) sticky (`top: var(--app-header-height); height: calc(100dvh - var(--app-header-height)); overflow-y: auto;`) con scroll interno exclusivo cuando la altura de los filtros supera el viewport; columna principal `.plants-main` (`<section>`) integrada en el scroll nativo del documento con su propio padding. En móvil (<768px), layout en bloque con apertura de filtros mediante Drawer y bloqueo de scroll en el `body`.
- **Diario (vista dividida)**: desde 768 px, `.journal--split` reparte el Cuaderno y la Agenda en dos columnas de igual ancho (`grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)`), cada una con su propio scroll vertical (`overflow-y: auto`), que llega hasta el borde inferior de la ventana. Cada columna lleva `position: relative`: sin él, los textos `sr-only` de las listas largas alargan la página y aparece un segundo scroll. La página no rebota al llegar al final de una lista (`overscroll-behavior: none`). Una línea horizontal separa la cabecera común y otra vertical, las dos columnas; el margen lo pone cada zona, no la página. Es la única excepción al scroll único de `window`: `.app-shell:has(.journal--split)` fija la altura a `100dvh` y oculta el desbordamiento. Por debajo de 768 px, dos pestañas («Cuaderno», «Agenda») con roles ARIA de pestañas y flechas con vuelta; el panel oculto sigue montado (`hidden`) y cada pestaña recuerda su posición de scroll. Los selectores de huertos y bancal viven en la cabecera común: juntos sobre la columna de la Agenda en la vista dividida, y siempre juntos con pestañas, al lado del título si caben o debajo si no. Los filtros de cada panel están siempre a la vista, sin botón para desplegarlos ni tarjeta: comparten fila y saltan de línea cuando no caben.
- **Tarjeta del Diario** (`JournalCard`): la misma para labores y recordatorios. De más a menos importante: tarea; cultivo; bancal, atenuado; detalles y notas; y, en pequeño junto a los botones, quién y cuándo. Solo la tarea y los botones llevan icono. No repite lo que ya se ve: el día es el del grupo (la tarjeta solo lo dice en «Vencidos»), un trasplante dice «Desde» y «Hasta» en lugar del bancal, y un pendiente no lleva marca de estado. «Completar» es el único botón relleno y los demás llevan borde; el rojo queda para la confirmación de borrar.
- **Restauración y reinicio de scroll**: `<ScrollRestoration />` en `MainLayout` para restaurar coordenadas en navegación histórica (`POP`), complementado con `useCatalogScrollReset` en el catálogo para reiniciar el scroll a la parte superior (`0, 0`) al cambiar página, filtros, orden o límite de página.
- **Tarjeta de planta**: imagen con proporción 4:3 o 1:1, nombre común en Newsreader y nombre científico como badge en cursiva.
- **Modales** (`Modal`): la cabecera y el pie quedan siempre a la vista y solo se desplaza el contenido, con un filo inferior mientras quede contenido por debajo. Los botones de la acción van en `footer`; si envían un formulario, se asocian a él con `form`.
- **Paginación**: página activa en pill con `primary-container`; el resto, texto plano con hover suave.
- **Plano de ubicación, trasplante**: el diálogo pone el día en una línea y el buscador junto al título «Bancal de destino». El intervalo del día solo se ve con un error; el lector de pantalla lo oye siempre. La lista agrupa cada ubicación en «Bancales», «Semilleros» y «Macetas», con filas de 28 px con ratón y de 44 px en táctil, y es lo único que se desplaza. Su alto mínimo es de 180 px; si no cabe, o con 480 px de alto o menos, se desplaza el cuerpo entero. El pie lleva «Cancelar», «Dejar sin colocar» y «Colocar en el plano» (primario), siempre a la vista y bloqueados sin destino; hacia otra ubicación falta el último y «Dejar sin colocar» es el primario. Hasta 480 px de ancho van apilados, con el primario arriba. En la fase de colocación, `TransplantPlacementBar` ocupa el sitio de la barra de selección fija bajo la toolbar (`role="toolbar"`, recibe el foco): estado «Quedan {n} por colocar» o «Todos colocados», pista del patrón activo, «Siguiente: {planta}» si hay varias especies, los pendientes agrupados («Lechuga × 40»), los conflictos (texto `--color-error-text`), el mensaje de un rechazo con `role="alert"` y los botones «Cambiar destino», «Cancelar» y «Confirmar trasplante» (primario, bloqueado con descripción si no hay ninguno colocado o hay conflictos), todos de 44 px de alto. Hasta 767 px de ancho los tres botones van en una sola fila y parten su texto en dos líneas si hace falta. Debajo va la barra de patrones de la Brocha, salvo en un semillero. Si se confirma con pendientes, un diálogo pregunta qué hacer con ellos; su acción principal nombra el bancal de origen. En el lienzo, `TransplantPlacementLayer` traza el contorno del destino con `--color-focus`, los colocados con radio discontinuo `--color-primary` sobre `--color-primary-container` (en conflicto, `--color-error` sobre `--color-error-container`) y los culpables de un rechazo con un anillo `--color-error`.
- **Plano de ubicación, cultivos sin sitio**: en el modo Cultivos, `UnplacedCropsPanel` es una región «Cultivos sin sitio» en la pestaña «Sin sitio» de la columna derecha (puntero fino, con el título solo para el lector de pantalla) o en la pila superior (táctil), con un grupo por bancal. La cabecera del grupo lleva el nombre del bancal y, con dos o más cultivos, el botón «Todos» a la derecha. Debajo va la frase, a todo el ancho y a `--space-xs` de la cabecera y de los botones, sin alto reservado: «Marca los que quieras colocar» o, con marcas y la Brocha, en qué bancal trazar y cuántos cultivos (`aria-live="polite"`, `sticky`). Después van los botones conmutables (`aria-pressed`), uno por cultivo y con su nombre, seguidos en varias líneas. Entre bancales hay `--space-md`. Su nombre accesible es «Seleccionar {planta}», con «({n} de {total})» si hay varios iguales. El cultivo marcado lleva un icono de confirmación, que siempre ocupa su sitio, fondo `--color-selected-bg`, borde `--color-selected-indicator` y texto `--color-on-selected`; así los botones no se mueven al marcar. Miden 2rem de alto con puntero fino y 2.75rem en táctil. En táctil, la lista tiene un alto máximo con scroll propio y va antes de los patrones; en una pantalla baja, el título va a la izquierda de los grupos. La vista previa usa la capa de la Brocha, con el radio de cada cultivo. En el modo Ver, el bancal solo lo anuncia en su nombre accesible («· {n} sin sitio»).
- **Plano de ubicación, bloqueos**: durante el trasplante, los controles que no proceden (modos, herramientas, catálogo y botones de la tarjeta del golpe) siguen visibles con `disabled` y los colores `--color-disabled-*`, y las tarjetas del catálogo dejan de ser arrastrables. Los patrones siguen activos al colocar y se bloquean durante el trazo, con la pregunta por las pendientes abierta y durante el envío. La lista «Cultivos sin sitio» se bloquea mientras se coloca el trasplante. Durante el trazo que coloca cultivos sin sitio se bloquean la lista, los patrones, deshacer y rehacer. El menú del bancal o del invernadero se oculta durante su arrastre. Mientras se guarda el plano se ven desactivados todos los controles que lo cambian, también «Añadir», que no abre su menú; un menú de acciones abierto se cierra. Siguen activos el zoom, el encaje, las capas, la pantalla completa, la ayuda y las pestañas. Los botones conservan el foco (`aria-disabled`).
- **Plano de ubicación, franja de guardado**: `LayoutPlanNotice` (`layoutPlanNotice.css`) es un `Notice` centrado abajo, sobre la regla de escala; en móvil, sobre los controles flotantes. Sale a los 400 ms con «Guardando… Puedes mirar el plano, pero no cambiarlo» y a los 10 s cambia a «Está tardando por la conexión. No cierres la página». Si no se pudo recargar, dice si los cambios están guardados o siguen pendientes y ofrece «Reintentar». Solo el botón recibe pulsaciones. La región viva está siempre montada.
- **Plano de ubicación, salir durante el guardado**: `SavingLeavePrompt` es un `Modal` con «Esperar» (principal, con el foco inicial, igual que Escape) y «Salir ahora» (secundario), sin botón de cerrar. Si el guardado termina bien, la pregunta se cierra y la salida se completa; si falla, pasa a la pregunta habitual de cambios sin guardar. Cambiar de pestaña dentro de la ubicación no pregunta.
- **Plano de ubicación, teclas**: `ShortcutKey` (`shortcutKey.css`) pinta la tecla de un botón tras su texto o icono: `<kbd>` con `--type-label-sm`, texto `--color-fg-muted`, fondo `--color-bg-sunken`, borde `--color-border-decor` y radio `--radius-default`, legible también sobre el botón primario y las pestañas activas. Es `aria-hidden`: el botón la anuncia con `aria-keyshortcuts` y conserva su nombre. Con `(pointer: coarse), (pointer: none)` no se ve ninguna tecla ni el botón de la ayuda. La ayuda usa su propio `<kbd>`, que el lector de pantalla sí lee, en listas por grupo repartidas en columnas; el diálogo tiene scroll propio. Con puntero fino, la barra superior pasa a varias líneas si sus controles no caben, las herramientas y los patrones muestran solo icono y tecla hasta 560 px, y los controles flotantes crecen a lo ancho para mostrar la tecla junto al icono.
- **Campo de texto** (`TextField`, catálogo compartido): etiqueta visible encima, ancho completo del contenedor, borde `border-control` y altura mínima `target-min`. La ayuda va debajo en `fg-muted`; el error, en `error-text` con borde `error-border` de 2 px, y se anuncia (`role="alert"`). Deshabilitado y solo lectura (`readOnly`) usan `--color-on-disabled` sobre `--color-disabled-bg`. Admite fechas, con `min` y `max` si hay un intervalo, y texto de una línea. `TextArea` es el mismo campo en varias líneas y solo cambia de alto. `SelectField` es la misma envoltura con un `Select`. Los tres usan `FieldFrame`, que une etiqueta, ayuda y error con cualquier control y admite algo debajo (`footer`) o junto a la etiqueta (`labelAside`). Con `density="compact"` (formularios y filtros del Diario) la etiqueta y los mensajes son más pequeños y todos los campos miden 2,5 rem, como los desplegables. Si dos controles comparten ayuda y error, se montan con las piezas de `FieldParts`. No se crean etiquetas, ayudas ni errores propios de una pantalla.
- **Grupo de opciones** (`RadioField`: en fila o, con `direction="column"`, una opción por línea; una opción desactivada dice su motivo debajo, el error del grupo se anuncia y su `ref` es la primera opción activa, para llevarle el foco), **avisos** (`Notice` y `LoadErrorNotice`, este con «Reintentar») y **ventana de formulario** (`FormDialog`: cancelar, guardar, foco en el primer campo con error y pantalla completa hasta 600 px): catálogo compartido. El texto y el botón de un aviso van en la misma línea si caben.
- **Casilla** (`Checkbox`, catálogo compartido): casilla nativa con la etiqueta a la derecha, y toda la fila se puede pulsar, con alto mínimo `--target-min` (44 px en táctil). Tiene tres estados: marcada, sin marcar e intermedia, para una selección con valores distintos. La ayuda o el motivo del bloqueo va debajo en `fg-muted`, unido con `aria-describedby`.
- **Plano de ubicación, colores**: bancales, semilleros y macetas van en `--color-plan-bed-bg`, un tono de tierra. Seleccionado, en `--color-plan-bed-selected-bg`, un verde propio del plano, más vivo en el tema oscuro; en conflicto, en `--color-plan-bed-conflict-bg` con borde `--color-error`, que manda sobre la selección. El invernadero es azul celeste (`--color-plan-greenhouse-bg` y `--color-plan-greenhouse-wall`) y los puntos del suelo siguen por dentro. Su nombre (`--color-plan-on-greenhouse`, en negrita) se ve encima de los bancales y debajo de las plantas, sin recibir pulsaciones ahí. En conflicto pasa a `--color-error-bg` translúcido, para ver los dos que se solapan. Las cuadrículas (`--bed-grid-*`) tienen valores propios en el tema oscuro. Con la preferencia de más contraste, las cuadrículas y el espacio de cada planta (`--color-plan-guide`) llegan a 3:1. El PDF usa su propia paleta.
- **Plano de ubicación, estado de un cultivo**: el borde y el centro dicen el estado, también sin color. Plantado: relleno `--color-primary` tenue y punto. Previsto (día futuro): sin relleno, borde de puntos finos y anillo hueco, en `--color-info-border`. Cosechado: borde de rayas largas y anillo hueco, en `--color-success-border`. Muerto: borde de puntos y aspa, en `--color-fg-muted`. Los dos anillos miden lo mismo (radio 2,8 y trazo 1,4, en unidades del plano) y van rellenos de `--color-plan-bed-bg`. Un golpe previsto no tiene centro: conserva el fondo `--color-plan-bed-bg` de uno plantado, para que su número se lea sobre la cuadrícula, y lleva un borde de puntos azules medido en píxeles (2 px de grosor), porque su trazo no escala con el plano. El verde y el azul llegan a 3:1 sobre el bancal, también seleccionado. La selección (`--color-focus`), el grupo (`--color-primary`) y los choques (`--color-error-border`) mandan sobre esos colores; la marca de un golpe solo cambia con la selección y el grupo, no con un choque.
- **Pestañas** (`TabList`, catálogo compartido): grupo en forma de píldora sobre `--color-bg-sunken`, con la elegida en `--color-bg-surface` y texto `--color-primary`. Las flechas cambian de pestaña y llevan el foco; solo la elegida está en el orden de tabulación. Lo usan el diario, la ubicación y la columna del plano.
- **Plano de ubicación, columna de los cultivos**: con puntero fino enseña una sola cosa a la vez: las pestañas «Catálogo» y «Sin sitio», «Colocar {planta}» o «Datos del cultivo». El número de «Sin sitio» va en un círculo rojo lleno, sin borde, como un aviso de pendientes, para que no se confunda con una tecla; con dos cifras se alarga a píldora. En claro usa `--color-danger-bg` con `--color-on-danger` y en oscuro `--color-error-container` con `--color-on-error-container`, porque el fondo de peligro oscuro es salmón y pide un número oscuro. No cambia con la pestaña activa ni con el ratón encima, y forma parte de su nombre accesible. Sin cultivos sin sitio no hay pestañas y el catálogo muestra su título. «Colocar {planta}» lleva a la derecha del título el botón «Cambiar planta» (`secondary`, pequeño), que vuelve al catálogo con la búsqueda intacta y se ve desactivado durante el guardado. **Foco**: si estaba en la columna, al elegir una planta pasa al título y al volver a las pestañas pasa al buscador o a la pestaña «Sin sitio»; un cambio iniciado en el plano no lo mueve. La región fija se llama «Panel de cultivos», para no repetir el nombre del catálogo. En táctil la disposición es la de siempre, con el rótulo «Colocar {planta}».
- **Plano de ubicación, día de siembra**: con la Brocha y una planta elegida, el campo «Día de siembra» va con puntero fino en la columna derecha, primero dentro del bloque «Colocar {planta}» y encima de «Semillas por golpe». Con puntero táctil va en la barra superior: junto a los patrones o, en un semillero, junto a «Semillas por golpe»; si no cabe, baja de línea. Un día futuro se explica con la ayuda del campo, no con un error.
- **Plano de ubicación, datos del cultivo**: tarjeta con título (`--type-headline-sm`), recuento de cultivos, campos en el orden día, origen (con los datos del plantón), lote, variedad y notas. No tiene botón propio: lo cambiado se guarda con el plano. Si hay cultivos recibidos, encima del día va su llegada como texto (`--type-body-md`), con «varios valores» si difiere; el origen y el lote desaparecen si todos lo son, y se bloquean con su motivo debajo si no. Con puntero fino va en la columna derecha, debajo de la tarjeta del golpe si lo hay, y sustituye al catálogo. Con valores distintos, el campo queda vacío con la ayuda «Varios valores»; en el lote, «Varios valores» es la opción marcada. La variedad, las notas y el vivero añaden entonces debajo un botón pequeño, «Borrar en todos»: al pulsarlo, la ayuda dice «Se borrará en todos al guardar» y el botón pasa a «Cancelar». Los textos no se cortan al escribir: el límite se explica al guardar. El desplegable de lotes no lleva la caducidad, salvo que dos se lean igual; la del lote elegido va debajo («Caduca el…»). El lote se bloquea con su motivo debajo; si su lista no carga, muestra el error y «Reintentar» sin bloquear los demás campos, y un lote borrado se lee como «Lote no disponible». La ficha del lote de un cultivo suelto solo sale con puntero táctil; la del golpe, con los dos. Durante la carga y el guardado, los campos se deshabilitan y el motivo se lee debajo, sin depender de un `title`. Si la carga falla, se usa `ErrorResponse`. Un error al guardar o al dejar el cultivo lleva el foco al primer campo con error. Mientras se guarda, los campos conservan el foco y no admiten cambios: solo lectura en los de texto y fecha, `aria-disabled` en el resto, con el aspecto de deshabilitado y el motivo debajo. Con un dato no válido, debajo del primer error sale el botón «Deshacer» (`secondary`, pequeño, de 44 px con puntero grueso), que queda a la vista también en el panel del móvil.
- **Plano de ubicación, origen del cultivo**: la pregunta «¿De dónde viene?» es un `RadioField` con «Semilla, sembrada en el huerto», «Plantón de vivero» y «Otro (esqueje, regalo, ya estaba)». Va después del día de siembra, igual al colocar y en la tarjeta de datos. Con «Plantón de vivero» aparecen debajo «Día en que se plantó», vacío y obligatorio, la casilla «La fecha de siembra es estimada» y el campo opcional «Vivero». Cada opción lleva debajo, sangrado y en `--type-body-sm`, su motivo de bloqueo y su aviso (`<output>` siempre presente, en la descripción de la opción): si la siembra o la plantación se anotará en el cuaderno (icono de cuaderno), si saldrá de él (icono de aviso y texto en `--type-label-md` y `--color-fg`) y si se quitará el lote, cuyo campo se bloquea sin perder el nombre. Con varios orígenes no hay ninguna opción marcada y la ayuda dice «Varios valores»; tras elegir una, se vuelve atrás con «Deshacer». Un día futuro se explica con «Plantación prevista para el…». Una opción que no se puede elegir se desactiva y su motivo empieza por «No disponible:».
- **Plano de ubicación, día y origen en móvil**: al colocar, los dos campos empiezan plegados en una línea con su resumen («Hoy · Otro») y el botón «Cambiar», que pasa a «Listo» al abrirlos (`aria-expanded`). Abiertos, la barra tiene un alto máximo y se desplaza por dentro. Si falta un dato para colocar, la línea plegada lo dice. En la columna de escritorio no se pliegan.
- **Plano de ubicación, ventana estrecha con ratón** (`max-width: 768px` y `pointer: fine`): las barras ocupan su sitio encima del plano, sin taparlo, y el panel acoplado va a su lado (hasta 38 % del ancho). Hasta 600 px en vertical, el panel va debajo, con un 40 % del alto como máximo.
- **Plano de ubicación, recuento en táctil**: el recuento de la barra de selección es un botón («3 cultivos», alto `--target-min`, `aria-expanded`) que abre la tarjeta en el panel inferior, o en el panel acoplado en apaisado. Lleva `aria-haspopup="dialog"` solo cuando abre el panel inferior. Al abrir, el foco va al título de la tarjeta; al cerrar, vuelve al recuento y la selección se conserva. Con puntero fino sigue siendo texto.
- **Plano de ubicación, datos de la tarjeta**: pasan solos al plano al guardar, al cambiar de selección, herramienta o modo y al cerrar el panel, sin preguntar. Con un dato no válido, la acción se cancela y el error se ve en la tarjeta con el foco en el campo; en móvil se abre el panel. Un dato que cambió en otro sitio mientras se editaba no es un error: se descarta con un toast de aviso que nombra el cultivo y el dato, y la acción continúa.
- **Plano de ubicación, planta soltada**: con puntero fino, una planta arrastrada desde el catálogo queda seleccionada y con su tarjeta a la vista; con puntero táctil no, porque la taparía.
- **Plano de ubicación, modos y teclas**: los modos se llaman «Ver», «Bancales» y «Cultivos». Los imanes se llaman «Rejilla» y «Alinear», y guardar es siempre «Guardar cambios». Cada botón con atajo muestra su tecla con puntero fino; en táctil no se ve ninguna. En Mac las combinaciones van con «⌘» y espacios («⌘ S», «⌘ Mayús Z»); en los demás sistemas, con «Ctrl» y signos («Ctrl + S»).
- **Plano de ubicación, texto al señalar**: tras un segundo sobre una planta sale su nombre y, si hace falta, su estado detrás de «·»: «Tomate · Cosechado, sigue ocupando sitio». Fondo `--color-bg-inverse` y texto `--color-fg-on-inverse`. Mide como mucho la mitad del plano y puede ocupar varias líneas. Se ancla a la izquierda, al centro o a la derecha según el tercio del plano, y sale debajo del puntero cerca del borde superior.
- **Plano de ubicación, selección**: un recuadro discontinuo `--color-primary` rodea las plantas seleccionadas, que son de un solo bancal, sin ningún texto que tape el plano. El número está en la barra de la selección.
- **Plano de ubicación, mover y acercar**: deslizar dos dedos en el touchpad mueve el plano en cualquier dirección, tantos píxeles como el gesto; la rueda lo mueve arriba y abajo y, con Mayús, a los lados. Pellizcar, o la rueda con Ctrl o ⌘, acerca y aleja hacia el puntero. La rueda sola nunca acerca. Sobre listas, paneles, menús y controles flotantes el gesto no mueve el plano, y a mitad de un arrastre, un recuadro o un trazo no hace nada. La ayuda de teclas lo explica en una frase bajo el título (`--type-body-md`, `--color-fg`).
- **Plano de ubicación, vista previa de puntero**: en el modo Cultivos, con puntero fino, la planta activa sigue al puntero sobre el bancal sembrable con el mismo aspecto que la vista previa de arrastre desde el catálogo (`PlacementPreviewMark`, clases `location-placement-layer__preview`, `--collision` y `--out` de `locationPlacementLayer.css`): radio vital y punto central, solo el punto en un semillero, y una marca por planta con los patrones de hilera. La capa (`LocationCursorPreviewLayer`) es `aria-hidden`, no recibe eventos de puntero ni tiene texto. Con la Brocha, el cursor es `crosshair` en los bancales y también sobre los cultivos, que llevan `aria-disabled`: solo Seleccionar los selecciona y los mueve.
