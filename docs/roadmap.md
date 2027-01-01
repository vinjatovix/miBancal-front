# Roadmap: Catálogo fiel al contrato y con el diseño Botanical Precision

## Objetivo final (reformulado)

Que el catálogo público que ya existe (listado y ficha de plantas, listado y ficha de familias)
funcione exactamente según `contracts/openapi.yaml`, muestre todos sus datos correctamente en
castellano y tenga la identidad visual de `docs/design.md`. Todo ello verificado por los quality
gates que exige la constitución.

Se considera cumplido cuando:

1. Ninguna petición del front viola el contrato: claves de orden, operadores, límites,
   `fields`/`include` y forma de las respuestas. Lo demuestran los tests de servicio (URL exacta)
   y las fixtures validadas contra el OpenAPI en CI.
2. La ficha de planta muestra bien todos los campos que el contrato devuelve y no se rompe cuando
   faltan los opcionales. No aparece ninguna clave i18n cruda ni ningún UUID donde debería haber
   un nombre.
3. La UI usa solo tokens de color, tipografía y espaciado de `docs/design.md`, iconos Material
   Symbols (cero emojis) y la distribución por breakpoints definida allí.
4. Todos los gates de CI de la constitución que dependen del código están activos y en verde.

**Fuera de alcance**: autenticación y sesión, CRUD de admin, bancales, enciclopedias y feature
flags, selección de varios meses de siembra, Lighthouse post-deploy, protección de ramas en
GitHub y destino de observabilidad en producción.

**Mapa de dependencias** (el resto de iteraciones son independientes entre sí):

- 5 → 4 · 7 → 4, 5
- 12 → 10 · 13 → 10 · 14 → 4, 10 · 15 → 6, 10
- Se recomienda cerrar 1 y 2 antes que las demás, para que ya se verifiquen con los gates.

## Siguientes features, listas para lanzar (2026-12-26)

Cada bloque de texto se pega tal cual en una sesión limpia. El contrato del front es el de `develop`
de `agro-back`, `26d4ccc0…` (comprobado el 2026-12-27).

| Orden | Feature                         | Cuándo se puede lanzar                     | Cuándo se puede publicar                                            |
| ----- | ------------------------------- | ------------------------------------------ | ------------------------------------------------------------------- |
| 1     | Textos legales al día           | Ya. Urge antes de abrir la app a más gente | Tras revisar el titular el texto y los acuerdos de datos            |
| 2     | Cierre de sesión y borrado      | Hecha: feature 092, en `develop`           | Con `agro-back` 2.3.0 en producción                                 |
| 3     | Mapa del sitio más ligero       | Hecha: feature 094                         | Ya: `agro-back` 2.3 está en producción                              |
| 4     | Compartir ubicaciones           | Hecha, en `develop`                        | [Antes de publicar en producción](#antes-de-publicar-en-producción) |
| 5     | Contraseña en el entorno de dev | Hecha                                      | Las variables se crean en Railway antes de fusionar en `develop`    |

### Orden acordado después de compartir ubicaciones (2026-12-28)

Sale de usar la app en un huerto real. Va por delante de lo que ofrece el back y la app no usa. Cada
paso espera a lo que dice su última columna. El 2026-12-29 se añadieron tres: buscar por fechas,
que es corto y se usa a diario; las mismas opciones en los dos formularios del Diario, porque hoy no se
comportan igual y confunde; y más tipos de labor.

| Orden | Qué                                                     | Dónde está planificado                 | Espera a        |
| ----- | ------------------------------------------------------- | -------------------------------------- | --------------- |
| 1     | Más tipos de labor y de recordatorio                    | Cuaderno de cultivo, iteración 9       | Back: 72f       |
| 2     | Completar un recordatorio anota la labor                | Cuaderno de cultivo, iteración 3       | Back: 80b y 80c |
| 3     | Avisos de plagas en la app y tratamiento desde el aviso | Avisos de plagas, iteraciones 8 y 7    | Nada            |
| 4     | Portada con sesión                                      | Portada y visitantes, iteración 1      | La 3            |
| 5     | Kilos de cosecha y totales                              | Cuaderno de cultivo, iteraciones 2 y 5 | Back: 72e       |
| 6     | Bandejas de alveolos y siembra por golpes               | Semilleros y siembra por golpes        | Back: 74b y 52b |
| 7     | Germinación                                             | Vida de cada cultivo, iteración 2      | Back: 52c       |
| 8     | Recordatorios que se repiten                            | Cuaderno de cultivo, iteración 6       | Back: 80d       |
| 9     | Elaborados                                              | Elaborados                             | Back: 95 y 96   |

Si un paso espera al back, se adelanta el siguiente que no espere a nada.

**Versiones (acordado el 2026-12-30).** La 1.5.0 se cierra con el paso 1 y, después, con más
cambios del plano, en este orden: el plano bloqueado mientras se guarda (iteración 12), el trasplante
(13), la barra lateral, las teclas, los nombres de los modos y la selección de plantas de un solo
bancal (10), y mover y acercar el plano con el touchpad y la rueda (17). Las cuatro están hechas, sin
publicar.
También incluye compartir las
fichas (iteración 6 de «Portada y visitantes»). Sale justo después de la 2.4.0
de `agro-back`, que ya escribe esas labores. Antes del paso 1 se aligera el JavaScript inicial, que
está casi en su límite, sacando los iconos que el arranque no usa. Recién publicada la 1.5.0 se
completa el catálogo de componentes (iteración 24 del catálogo). La 1.6.0 lleva solo el rediseño del
plano en el móvil (iteración 18 del plano). La 1.7.0 lleva el paso 2, junto con la 2.5.0 de `agro-back`:
hasta entonces, completar un riego en la agenda no anota nada ni programa el siguiente. Lleva también
los números de las plantas y el PDF completo (iteraciones 11 y 14 del plano) y la vista previa de los
enlaces (iteración 5 de «Portada y visitantes»).

**Antes de buscar usuarios**, en este orden: mejorar la interfaz (sin definir todavía), grabar los
vídeos, hacer la portada pública y el resto del SEO. También hacen falta los textos legales y el
acuerdo de datos con Grafana Labs, que exige su plan de pago.

### Ideas sin fecha (2026-12-28)

Son propuestas de `agro-back` que algún día tendrán pantalla. No bloquean nada y no se detallan aquí
hasta que el back las planifique.

| Idea                                                              | Iteración de `agro-back` |
| ----------------------------------------------------------------- | ------------------------ |
| Litros que necesita un bancal en cada riego                       | 86b                      |
| Avisar antes de que un sobre de semillas pierda fuerza            | 52e                      |
| Plantillas de plantas compañeras, que se colocan de una vez       | 63b                      |
| Sugerir qué plantar al lado de un cultivo                         | 87b                      |
| Sol y sombra del bancal según su orientación y lo que tiene cerca | 62b                      |
| Comparar un día de siembra con el clima de años anteriores        | 84ad                     |
| Siembra en línea o a voleo                                        | 52d                      |
| Ver al momento lo que hace otra persona en un huerto compartido   | 94g                      |

### Pendiente de la feature 091 (direcciones y mapa del sitio)

- **Estado**: en `develop` (PR 190), sin publicar en producción.
- **Antes de la release**, el propietario:
  1. Abre en el navegador 10 fichas de cada tipo por su identificador, sin sesión y con sesión de
     editor. La dirección cambia a la legible y no se pierde una edición abierta.
  2. En el Railway de desarrollo pone un momento `SITE_ENV=production` con un catálogo inaccesible.
     El build debe fallar y la web anterior debe seguir activa. Después restaura las variables. Si no
     se cumple, la release espera.
  3. Añade `NO_CACHE=1` al servicio de producción en Railway.
- **Después de la release**, el propietario:
  1. Comprueba la redirección de `mibancal.app`, `/health` y `/sw.js`.
  2. Compara el mapa publicado con el catálogo y abre 10 direcciones de cada tipo.
  3. Envía el mapa en Search Console.
  4. Mira si «Redeploy» en Railway vuelve a leer el catálogo y lo anota en `docs/context.md`.
- **Primera publicación**: `SITEMAP_KEEP_PUBLISHED_FOR` no sirve, porque el mapa publicado aún no tiene
  fichas. El catálogo tiene que responder.
- Los pasos exactos están en `docs/context.md` 8.5 y en `specs/091-seo-canonical-sitemap/quickstart.md`,
  que solo existe en local.

### 1. Textos legales al día

Incluye la iteración 23 de este documento.

```text
/speckit-flow-frontend TEXTOS LEGALES AL DÍA. Incluye la «Iteración 23: Textos legales al día con los ajustes de la cuenta» de docs/roadmap.md, cuya Definition of Done se mantiene. Parte de develop.

POR QUÉ: La política de privacidad es del 18 de noviembre de 2026 y no menciona tratamientos que ya están en producción.

QUÉ, en docs/legal/politica-privacidad.md:
- Grafana Labs como encargado: registros, métricas y trazas en la UE durante 14 días. Incluyen la IP completa y el identificador de usuario; el email, el nombre de usuario, las coordenadas y los tokens se ocultan.
- Cloudflare R2 como encargado: copia diaria cifrada de la base de datos, en la UE, que se borra a los 30 días aproximadamente. Usar este texto: «Después de borrar tu cuenta, tus datos pueden permanecer en nuestras copias de seguridad cifradas durante unos 30 días como máximo. Solo las usamos para recuperar el servicio tras un fallo grave y después se borran automáticamente.»
- Emails invitados a una ubicación, también de personas sin cuenta: se guardan 7 días desde la última invitación o hasta que se retire, y hasta unos 30 días más en las copias cifradas.
- Kafka: algunos eventos internos contienen el nombre de usuario. Se conservan unos 14 días.
- Previsión del tiempo: ya está activa, y el texto dice «cuando esté disponible». Explicar qué datos de ubicación envía el servidor a Open-Meteo.
- Plazos concretos en el apartado 6, en lugar de «el tiempo necesario».
- Datos que faltan en la tabla del apartado 2: cuaderno de cultivo, recordatorios, lotes de semillas y accesos compartidos.
- Actualizar la fecha de los documentos que cambien.

COMPROBAR, NO SUPONER: contrastar cada dato con ../agro-back (docs/spec/modules/auth.md, observability-pipeline.md, event-bus.md, location-sharing.md, weather y docs/adr/0009). Lo que no se pueda comprobar se pregunta. Las garantías de transferencia de cada proveedor las confirma el titular.

CLOUDFLARE Y EL SITIO PÚBLICO: el 2026-12-26 el panel DNS mostraba www, mibancal.app, api, dev y dev-api en «DNS only», así que el tráfico web va directo a Railway y Cloudflare no trata esas IP. Volver a comprobarlo antes de publicar. El correo entrante del dominio sí pasa por Cloudflare (registros MX de Email Routing): valorar si hay que citarlo por los mensajes a hola@mibancal.app.

A DECIDIR EN CLARIFY:
- Cómo se avisa a los usuarios actuales, porque el apartado 10 promete avisar de los cambios relevantes.
- Si el cambio de los Términos obliga a aceptarlos de nuevo. La versión vigente es TERMS_VERSION en agro-back (2026-12-01 en su .env_example) y tiene que coincidir con la del front.
```

**Antes de publicar**, el titular revisa el texto y confirma los acuerdos de datos con Grafana Labs y
Cloudflare.

### 2. Cierre de sesión y borrado de cuenta

- **Estado**: hecha en la feature 092 (PR 192), en `develop`, sin publicar en producción.
- **Antes de la release**, el propietario:
  1. Valida con el servidor real el cierre de sesión, el cierre en todos los dispositivos, el cambio y
     el restablecimiento de la contraseña y el borrado con cuentas de prueba.
  2. Recorre las acciones nuevas con un lector de pantalla.
  3. Confirma que `agro-back` 2.3.0 está en producción.
- Los pasos exactos están en `specs/092-server-side-logout/quickstart.md`, que solo existe en local.

### 3. Mapa del sitio más ligero

- **Estado**: implementada en la feature 094, sin publicar en producción.
- El build pide solo el slug de las plantas. El mapa no cambia. Si una planta no tiene slug, el build
  falla, como con los otros tres tipos.
- **Después de la release**, el propietario comprueba que el total del registro del build coincide con el
  mapa publicado (`docs/context.md` 8.5).

### 4. Compartir ubicaciones

- **Estado**: implementada en `develop`, visible y sin publicar. No hace falta lanzar el texto de abajo.

La Definition of Done está en «Roadmap del objetivo: Compartir ubicaciones», al final de este documento.

```text
/speckit-flow-frontend COMPARTIR UBICACIONES. Es el apartado «Roadmap del objetivo: Compartir ubicaciones» de docs/roadmap.md; su Definition of Done manda. Parte de develop.

CONTEXTO: El back lo publicó en la 2.2.0. El correo de invitación enlaza a /invitations, que hoy da «página no encontrada».

PRECISIONES DEL CONTRATO:
- Aceptar o rechazar una invitación caducada, retirada, ya respondida o dirigida a otra cuenta da 404.
- Aceptar puede dar 409: editorLimitReached (la invitación sigue pendiente) o concurrentModification (se puede repetir).
- Rechazar no avisa a la persona dueña y su lista no cambia. La interfaz tampoco debe insinuarle que se rechazó.
- Al retirar el acceso, la siguiente petición de quien editaba recibe 404: explicarlo y sacarlo de esa ubicación.
- Quien edita ve las plagas, los recordatorios y el cuaderno de la ubicación compartida (feature 095).
- /invitations sin sesión lleva al acceso y después vuelve a la página.

A DECIDIR EN CLARIFY: el back pide no anunciarlo hasta publicar sus iteraciones 94b, 94e y 94c, que ya están en su `develop`. Decidir si la opción de invitar queda visible, oculta o se publica solo la página /invitations.

SI NO CABE EN UNA SPEC: proponer dos, primero recibir y aceptar invitaciones, y después gestionar editores.
```

### 5. Contraseña en el entorno de desarrollo

- **Estado**: implementada, sin publicar.
- **Antes de fusionar en `develop`**, el propietario crea `DEV_USER` y `DEV_PASSWORD_HASH` en el entorno
  dev de Railway. Sin ellas, el build falla y sigue activa la versión anterior, sin contraseña.
- **Después**, comprueba en el navegador los accesos con Google y GitHub y la instalación y
  actualización de la aplicación.
- Los pasos están en `docs/context.md` 8.5.

## Lo que ofrece el back y la app no usa (2026-12-25)

Comparación entre el contrato de `agro-back` (`develop`, `5f6e6958`) y lo que `src/` usa de verdad.
Está hecha leyendo el código, no usando la app. Es la lista de partida para elegir la siguiente
feature; el detalle está en cada iteración.

| Orden | Hueco                                    | En el back                     | Dónde está planificado                                 |
| ----- | ---------------------------------------- | ------------------------------ | ------------------------------------------------------ |
| 1     | Fechas y datos del cultivo               | Publicado en la 2.1.0          | Vida de cada cultivo, iteración 1: hecha, sin publicar |
| 2     | Germinación                              | Publicado en la 2.1.0          | Vida de cada cultivo, iteración 2                      |
| 3     | Progreso por temperatura                 | Publicado en la 2.1.0          | Vida de cada cultivo, iteración 3                      |
| 4     | De la agenda al cuaderno                 | En `develop`, sale en la 2.2.0 | Cuaderno de cultivo, iteración 3                       |
| 5     | Tratamientos, avisos y plantas afectadas | Publicado en la 2.1.0          | Avisos de plagas, iteraciones 5, 7 y 8                 |
| 6     | Rotación                                 | Publicado en la 2.1.0          | Diseñador de bancales, 6b y 6c                         |
| 7     | Historial de trasplantes de un cultivo   | Publicado en la 2.1.0          | Vida de cada cultivo, iteración 4                      |
| 8     | Compartir ubicaciones                    | Publicado en la 2.2.0          | Compartir ubicaciones                                  |

El orden es una propuesta, pendiente de decidir.

## Migración pendiente: campos nativos al catálogo compartido (2026-12-26)

La feature 090 creó `TextField`, `TextArea` y `Checkbox` en `src/shared/components/` y solo los usa en
el plano. Estos archivos siguen pintando `<input>` o `<textarea>` nativos. Hay que migrarlos pantalla
a pantalla, sin cambiar su comportamiento. Los componentes solo declaran las propiedades que ya usan:
cada migración añade las que necesite (tipo, obligatorio, mínimo, máximo). Los botones de opción pasan
a `RadioField`. Los deslizadores no tienen componente: hay que crearlo antes. Los del Diario ya están
migrados (PR 207). `pages/dev/` queda fuera.

| Archivo (en `src/`)                                                                   | Pasa a                                                                        |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `components/beds/BedEditDrawer/BedEditField.tsx`                                      | `TextField`                                                                   |
| `components/beds/BedForm/BedTypeChoiceField.tsx`                                      | `RadioField`                                                                  |
| `components/beds/layout/BedCompassHud.tsx`                                            | `TextField`                                                                   |
| `components/beds/layout/BedDuplicationDialog/BedDuplicationForm.tsx`                  | `TextField`, `Checkbox`                                                       |
| `components/beds/layout/BedPropertiesPanel.tsx`                                       | `TextField`                                                                   |
| `components/beds/layout/BedRotationControl.tsx`                                       | `TextField`                                                                   |
| `components/beds/layout/CropReasonField.tsx`                                          | `RadioField`                                                                  |
| `components/beds/layout/CropRetirementDialog.tsx`                                     | `TextField`                                                                   |
| `components/beds/layout/SowingHoleBar.tsx`                                            | `TextField`                                                                   |
| `components/beds/layout/SowingHolePanel.tsx`                                          | `Checkbox`                                                                    |
| `components/beds/layout/TransplantDialog/TransplantDayField.tsx`                      | `TextField`                                                                   |
| `components/beds/layout/TransplantDialog/TransplantDestinationList.tsx`               | `TextField`, `RadioField`                                                     |
| `components/beds/layout/TransplantDialog/TransplantDialog.tsx`                        | `RadioField`                                                                  |
| `components/beds/visualizer/PlantPlacementPalette.tsx`                                | `TextField`                                                                   |
| `components/plants/PlantFilters/components/TextFilter.tsx`                            | `TextField`                                                                   |
| `components/plants/PlantRelationFormModal/PlantRelationCompanionField.tsx`            | `TextField`                                                                   |
| `components/plants/PlantRelationFormModal/PlantRelationFormFields.tsx`                | `TextField`, `TextArea`, `Checkbox`, `RadioField`, sin componente: deslizador |
| `components/plants/PlantRelationSearchCombobox/PlantRelationSearchCombobox.tsx`       | `TextField`                                                                   |
| `components/plants/SliderFilter.tsx`                                                  | sin componente: deslizador                                                    |
| `pages/admin/components/RoleManagementForm.tsx`                                       | `Checkbox`                                                                    |
| `pages/admin/components/UserSearchForm.tsx`                                           | `TextField`                                                                   |
| `pages/anomalies/components/AnomalyForm/AnomalyConfusedWithSection.tsx`               | `TextArea`                                                                    |
| `pages/anomalies/components/AnomalyForm/AnomalyFormControls.tsx`                      | `TextField`, `TextArea`                                                       |
| `pages/anomalies/components/AnomalyForm/AnomalyResourcesSection.tsx`                  | `TextField`                                                                   |
| `pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem.tsx`             | `TextField`, `Checkbox`                                                       |
| `pages/anomalies/components/AnomalyForm/components/AnomalyRiskSeasonFields.tsx`       | `Checkbox`                                                                    |
| `pages/auth/ForgotPassword/ForgotPassword.tsx`                                        | `TextField`                                                                   |
| `pages/auth/Login.tsx`                                                                | `TextField`                                                                   |
| `pages/auth/Register.tsx`                                                             | `TextField`                                                                   |
| `pages/auth/components/PasswordField.tsx`                                             | `TextField`                                                                   |
| `pages/auth/components/TermsAcceptanceField.tsx`                                      | `Checkbox`                                                                    |
| `pages/families/components/FamilyForm/FamilyFormFields.tsx`                           | `TextField`, `TextArea`                                                       |
| `pages/gardenInputs/components/GardenInputForm.tsx`                                   | `TextField`, `TextArea`                                                       |
| `pages/gardenInputs/components/RecipeFormCard.tsx`                                    | `TextField`, `TextArea`                                                       |
| `pages/gardenInputs/components/ResourcesFormSection.tsx`                              | `TextField`                                                                   |
| `pages/locations/LocationLayoutPage/components/BedPdfExportModal/BedSelectorList.tsx` | `Checkbox`                                                                    |
| `pages/locations/LocationLayoutPage/components/PlantCatalogSheet.tsx`                 | `TextField`                                                                   |
| `pages/locations/LocationLayoutPage/components/weather/WeatherHistoryView.tsx`        | `TextField`                                                                   |
| `pages/locations/LocationLayoutPage/components/weather/WeatherVariableSelector.tsx`   | `Checkbox`                                                                    |
| `pages/plants/components/PlantForm/AnomalyPicker.tsx`                                 | `TextField`                                                                   |
| `pages/plants/components/PlantForm/ImageUrlFieldWithPreview.tsx`                      | `TextField`                                                                   |
| `pages/plants/components/PlantForm/PlantIdentitySection.tsx`                          | `TextField`                                                                   |
| `pages/plants/components/PlantForm/PlantKnowledgeSection.tsx`                         | `TextField`                                                                   |
| `pages/plants/components/PlantForm/PlantNotesSection.tsx`                             | `TextArea`                                                                    |
| `pages/plants/components/PlantForm/PlantPhenologySection.tsx`                         | `TextField`, `TextArea`, `Checkbox`                                           |
| `pages/plants/components/PlantForm/PlantResourcesSection.tsx`                         | `TextField`                                                                   |
| `pages/plants/components/PlantForm/PlantThermalSubsection.tsx`                        | `TextField`, `Checkbox`                                                       |
| `pages/plants/components/PlantForm/PlantTraitsSection.tsx`                            | `TextField`, `TextArea`, `Checkbox`                                           |
| `pages/plants/components/PlantForm/ThermalMilestoneFields.tsx`                        | `TextField`, `TextArea`, `Checkbox`                                           |
| `pages/plants/components/PlantForm/ThermalSourcesFields.tsx`                          | `TextField`                                                                   |
| `pages/seeds/components/SeedLotFormDialog/SeedLotFormDialog.tsx`                      | `TextField`, `TextArea`                                                       |
| `pages/settings/components/DeleteAccountSection/DeleteAccountModal.tsx`               | `TextField`                                                                   |
| `pages/settings/locations/components/LocationFormFields/LocationFormFields.tsx`       | `TextField`                                                                   |
| `shared/components/PdfExport/PdfExportCheckbox.tsx`                                   | `Checkbox`                                                                    |

## Deuda de la interfaz (2026-12-29)

Sale de la revisión de la PR 207. Esa PR ya unifica los campos, los avisos, las ventanas de formulario y
las tarjetas del Diario. Queda fuera de ella, sin fecha y sin cambiar lo que hace la app:

- **Campos nativos fuera del Diario**: la lista está en «Migración pendiente». `RadioField`,
  `SelectField` y `FormDialog` ya existen.
- **Pestañas**: hay cuatro implementaciones (`SupportResources`, `JournalTabs`, `PlantRelationTabs` y
  `LocationViewTabs`). Falta un componente común, con el mismo manejo de teclado.
- **Ventanas propias**: `RoleChangeConfirmModal` y `DeleteLocationModal` se comparan con `Modal` y pasan
  a él si no pierden nada.
- **Marcas y avisos**: `Badge`, `Notice` y `LoadErrorNotice` sustituyen a los que pinta cada pantalla.
- **Separación entre elementos**: muchos archivos CSS solo ponen elementos en fila o en columna. Valorar
  un componente común antes de crear más.
- **Capturas en CI**: es la [iteración 19](#iteración-19-regresión-visual-por-captura-en-ambos-temas).
  Conviene hacerla antes que lo demás, porque estos cambios solo se ven en pantalla.
- **Por decidir**: si los conjuntos cerrados de valores siguen siendo siempre un objeto `as const`, o si
  basta una unión de textos cuando solo los usa un archivo. En ese caso resultan largos de leer.

## Fallos conocidos sin arreglar (2026-12-25)

- **Trazo del catálogo soltado sobre el zoom o la brújula**: el trazo queda abierto y se coloca con
  el clic siguiente.
- **Deshacer tras rotar un bancal**: rotarlo cuenta como cambio sin guardar, pero «Deshacer» sigue
  apagado. Solo se puede girar otra vez o descartar todo. Visto en el móvil el 2027-01-01.
- **Formulario de semillas**: a unos 490 px de ancho, la tercera fecha sale cortada.
- **Test que mide milisegundos**: «finishes 20 copies among 200 beds in under 100 ms», en
  `tests/shared/utils/bedDuplication/findCopyPlacements.test.ts`, falla a veces en CI (101,6 ms el
  2027-01-01). Propuesta: contar las posiciones probadas en vez de medir el tiempo.
- **Contador de «me gusta» (sin reproducir)**: el servidor lo actualiza unos segundos después, pero
  `useTogglePlantLike` lo vuelve a pedir enseguida. Podría verse 12, 13 y otra vez 12.
- **Diálogo de borrar o exportar una planta (sin reproducir, desde la feature 091)**: si se abre
  mientras se actualiza una ficha abierta por identificador, el cambio de dirección lo cierra. No se
  pierde nada escrito. Visto leyendo el código.
- **Slug sin codificar al llamar al API**: los servicios de plantas, anomalías e insumos ponen el slug
  en la ruta sin `encodeURIComponent`. Una ficha con `?`, `#` o `%` en el slug no abriría. Hoy no hay
  ninguna. La feature 091 lo corrige solo en las familias.
- **Mensaje en castellano dentro del código**: `AuthContext.tsx` lanza «Token de sesión no válido». Los
  mensajes de error van en inglés; si ese texto llega a la pantalla, debe pasar por el diccionario.

## Estado a 2026-11-17

Revisado contra el código real, los tests de contrato y las 55 especificaciones completadas en `specs/`. Los prompts de cada iteración describen el problema de partida y se conservan como contexto histórico.

| It. | Título                                     | Estado    | Evidencia / estado actual                                                                                                                                                                                                              |
| --- | ------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Gates de tipado y lint                     | Parcial   | `strict`, lint `--max-warnings=0`, regla custom `local/no-hardcoded-ui-text`, `sonarjs/cognitive-complexity` (≤ 15) y `skott` contra dependencias circulares. Pendiente: `max-lines` formal (250) e imports de capas.                  |
| 2   | Gates de tests, build y dependencias       | Hecha     | Specs 002 y 015. `vite.config.ts` con thresholds (85/85/85/80 global, 95 % en `services` y `shared/`), `.env.example` (`check:env`), bundle budget (150 KB JS / 20 KB CSS gzip en `check:bundle`), `check:audit` y `check:test-focus`. |
| 3   | Listado de plantas que respeta el contrato | Hecha     | Spec 003. Orden `sort[name]`/`sort[scientificName]`, límite ≤ 100, tests de URL exacta en `tests/contract/` y umbral del 95 % en `services/` activo.                                                                                   |
| 4   | Ficha de planta fiel al modelo             | Hecha     | Spec 004 y commit `d4aa28e`. `Plant` con `seasons[]`, opcionales y validación estricta de esquemas OpenAPI en CI con `pure-openapi-assert` (`openApiContract.ts`).                                                                     |
| 5   | Nombre de la familia en las plantas        | Hecha     | Commit `a8c6866`. Familia embebida con enlace por slug y degradación elegante ("Familia no disponible").                                                                                                                               |
| 6   | Familias robustas                          | Hecha     | Commit `e1f528a` y spec 008. Resolución por ID o slug, paginación completa hasta `totalPages` y selector ordenado.                                                                                                                     |
| 7   | Peticiones ligeras en los listados         | Hecha     | Specs 007 y 008. Sparse fieldsets en plantas (−82,6 %) y familias (−95,7 %).                                                                                                                                                           |
| 8   | Errores, rutas inválidas y vacíos          | Hecha     | Specs 010 y 032. Error boundary por sección/página/app, pantallas no encontrado y toasts unificados de error.                                                                                                                          |
| 9   | Toda la interfaz en castellano             | Hecha     | Spec 011. Diccionario i18n, meses en castellano, regla `no-hardcoded-ui-text` y gate `check:ui-text-bypass`.                                                                                                                           |
| 10  | Tokens de diseño                           | Hecha     | Specs 009, 038 y 039. Newsreader y Manrope (`@fontsource`), tokens en `src/styles/tokens.css`, soporte claro/oscuro y gate `check:colors`.                                                                                             |
| 11  | Iconos en lugar de emojis                  | Hecha     | Spec 012. 0 emojis en `src/`, componente `Icon` y gate `check:emoji`.                                                                                                                                                                  |
| 12  | Estructura de la aplicación                | Hecha     | Specs 016, 027 y 031. Rail lateral en escritorio (colapsable/expandible, tooltips, activo resaltado), barra inferior en móvil y `CatalogLayout` unificado sin scroll a 320 px.                                                         |
| 13  | Catálogo de plantas con el nuevo diseño    | Hecha     | Specs 013 y 031. Grid responsive, tarjetas con imagen 4:3 diferida (`PlantCard`), filtros laterales sticky / drawer móvil y paginación pill.                                                                                           |
| 14  | Ficha de planta con el nuevo diseño        | Hecha     | `PlantHero`, secciones (`QuickFacts`, `Cultivation`, `Ecology`, `Calendar`, etc.), likes (028/029) y exportación a PDF imprimible (spec 055).                                                                                          |
| 15  | Familias con el nuevo diseño               | Hecha     | Listado de familias en grid responsive y ficha jerarquizada (`FamilyHero`, `FamilyInfo`, `FamilyPlants`).                                                                                                                              |
| 16  | Accesibilidad base                         | Hecha     | Spec 039. Contraste WCAG 2.2 AAA en claro y oscuro (`check:contrast`), focus trap en modales/drawers, soporte de teclado y tests a11y en `tests/a11y/`.                                                                                |
| 17  | Pantallas de acceso y menú MiBancal        | Hecha     | Specs 016, 017, 018, 019, 020, 021 y 042. Login, registro, activación, recuperación de clave, SSO Google/GitHub y sincronización de sesión entre pestañas.                                                                             |
| 18  | Lenguaje claro en los textos               | Hecha     | Spec 040. `docs/guia-redaccion.md`, glosario agronómico accesible y gate de CI `check:readability` (INFLESZ ≥ 55).                                                                                                                     |
| 19  | Regresión visual por captura               | Pendiente | Descartada de la spec 039. Sin suite de capturas en CI.                                                                                                                                                                                |
| 20  | Fotografías adaptadas al tema oscuro       | Pendiente | Descartada de la spec 039. Sin atenuación de fotos en oscuro.                                                                                                                                                                          |
| 21  | Estructura de títulos y regiones de página | Parcial   | `h1` único por página y landmarks declarados auditados en spec 039; pendiente test global estricto de jerarquía.                                                                                                                       |
| 22  | Cumplimiento legal y acceso a documentos   | Pendiente | Borradores en `docs/legal/`; pendiente aceptación de términos, primera capa informativa, cláusula SSO y rutas públicas `/legal`, `/privacidad`, `/terminos`.                                                                           |
| 23  | Textos legales al día con los ajustes      | Hecha     | Implementada y pendiente de publicar. Pasos en `docs/context.md` 8.6.                                                                                                                                                                  |

Specs de trabajo completadas en `specs/` (001 a 055): cubren el catálogo base, calidad estática, accesibilidad, autenticación, administración, insumos, anomalías, PWA, ubicaciones y el diseñador interactivo de bancales.

## Iteración 1: Gates de tipado y lint

- **Estado (2026-11-17)**: parcial. Hecho: `typecheck` sobre `src/` con `strict`, lint con
  `--max-warnings=0`, regla custom `local/no-hardcoded-ui-text`, `sonarjs/cognitive-complexity` (≤ 15)
  y control de dependencias circulares con `skott`. Pendiente: regla formal de `max-lines` (250) y
  regla específica de restricciones de capas en ESLint.
- **Valor entregado**: el CI comprueba de verdad los tipos y no admite warnings ni complejidad
  cognitiva descontrolada.
- **Definition of Done**:
  - `typecheck` comprueba `src/` y `strict` está activo.
  - ESLint pasa con `--max-warnings=0` e incluye `complexity` ≤ 10 (con las 4 funciones
    conocidas como excepciones documentadas), `max-lines`, `no-console` y las restricciones de
    imports entre capas.
  - Las 3 importaciones que hoy violan las capas están corregidas.
  - CI en verde y sin cambios visibles para el usuario.
- **Dependencias**: ninguna.
- **Riesgos**:
  - `strict` puede destapar errores que hoy no se ven, porque el typecheck no compila nada.
  - Las excepciones de complejidad no deben convertirse en permanentes.
- **Prompt para /speckit.specify**:
  ```
  Queremos que la integración continua de agro-front verifique de verdad la calidad estática del
  código, tal como exige la constitución del proyecto. Hoy el paso de typecheck no comprueba
  ningún archivo, TypeScript no está en modo estricto, el lint admite warnings y nada impide que
  aparezcan funciones demasiado complejas, archivos enormes, console.* sueltos o importaciones que
  rompen el sentido de las capas (páginas → componentes → shared; hooks → servicios). Por qué: sin
  estas comprobaciones automáticas, cualquier cambio posterior puede degradar el código sin que
  nadie lo note. Resultado esperado: un PR falla si introduce errores de tipos en modo estricto,
  cualquier warning de lint, una función con complejidad ciclomática mayor que 10, un archivo de
  más de 250 líneas útiles (salvo el diccionario de traducciones), console.* fuera del módulo de
  observabilidad o una importación entre capas no permitida. Las cuatro funciones que hoy superan
  la complejidad quedan registradas como excepciones explícitas y temporales. Las importaciones
  que hoy violan las capas se corrigen. El comportamiento de la aplicación no cambia.
  ```

## Iteración 2: Gates de tests, build y dependencias

- **Estado (2026-11-17)**: hecha (specs 002 y 015). `vite.config.ts` cuenta con umbrales estrictos
  (85/85/85/80 global y 95 % en `services` y módulos de `shared/`), `.env.example` verificado en CI
  mediante `check:env`, presupuesto de bundle en `check:bundle` (150 KB JS gzip / 20 KB CSS gzip),
  `npm audit` en `check:audit` y prohibición de tests con `.only` o `.skip` en `check:test-focus`.
- **Valor entregado**: la cobertura, el tamaño del bundle, las vulnerabilidades y las variables
  de entorno quedan vigiladas en cada PR, con los umbrales de la constitución.
- **Definition of Done**:
  - La cobertura se mide sobre todo `src/` y falla por debajo de 85/85/85/80 (líneas,
    statements, funciones, ramas).
  - Los directorios de lógica que ya cumplen ≥ 95 % tienen ese umbral activo.
  - CI falla si el JS inicial supera 150 KB gzip o el CSS 20 KB, si `npm audit` encuentra algo
    de severidad alta, si una variable `VITE_*` usada no está en `.env.example`, o si hay
    `.only`, o `.skip` sin incidencia.
  - Existe `.env.example`.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - `npm audit` puede fallar hoy por dependencias transitivas.
  - `services/` (77 %) no cumple todavía el 95 %, así que su umbral no se activa en esta
    iteración.
- **Prompt para /speckit.specify**:
  ```
  Queremos que cada PR de agro-front se rechace automáticamente si empeora la red de seguridad
  del proyecto. Hoy la cobertura solo cuenta los archivos que algún test importa y no tiene mínimo,
  el tamaño del bundle no se vigila, no se auditan vulnerabilidades, no existe un .env.example que
  documente las variables públicas y nada impide subir tests marcados con .only o .skip. Por qué:
  la constitución fija estos umbrales y, mientras no se comprueben en CI, solo son buenas
  intenciones. Resultado esperado: la cobertura se mide sobre todo el código fuente y bloquea el
  PR por debajo de 85 % en líneas, statements y funciones o de 80 % en ramas; los directorios de
  lógica que ya alcanzan el 95 % de líneas quedan protegidos con ese umbral; el PR falla si el
  JavaScript inicial supera 150 KB gzip o el CSS 20 KB gzip, si hay vulnerabilidades de severidad
  alta en dependencias de producción, si se usa una variable VITE_* que no figura en .env.example,
  o si hay tests con .only, o con .skip sin referencia a una incidencia. Hoy todo esto debe quedar
  en verde.
  ```

## Iteración 3: Listado de plantas que respeta el contrato

- **Estado (2026-11-17)**: hecha. Criterios de ordenación `sort[name]` y `sort[scientificName]`,
  límite máximo de 100 (`PAGINATION_LIMIT_MAX`), tests de contrato en `tests/contract/` con URL exacta
  y umbral de cobertura del 95 % en `src/services/**` activo.
- **Valor entregado**: el listado de plantas deja de pedir un orden que el contrato rechaza con
  400 y permite ordenar por nombre común o científico.
- **Definition of Done**:
  - Las peticiones usan solo `sort[name]` o `sort[scientificName]`, y `pagination[limit]` ≤ 100
    aunque la URL diga otra cosa.
  - Cada función del servicio de plantas tiene un test que comprueba la URL exacta.
  - El servicio queda en complejidad ≤ 10 y sale de la lista de excepciones.
  - El umbral de cobertura del 95 % en `services/` queda activo.
  - CI en verde.
- **Dependencias**: ninguna (se recomienda tras la 1 y la 2).
- **Riesgos**: si el back de dev todavía acepta la clave antigua, el error no se ve en dev. La
  verificación se hace contra el contrato, no contra el entorno.
- **Prompt para /speckit.specify**:
  ```
  El listado público de plantas de agro-front pide a la API un criterio de orden que el contrato
  vigente (contracts/openapi.yaml) no declara, y el contrato responde 400 a cualquier clave de
  orden desconocida. Además, el número de resultados por página se toma de la URL sin límite,
  aunque el contrato admite 100 como máximo. Por qué: el contrato es la fuente de verdad y el
  catálogo es la funcionalidad principal; si el listado falla, la aplicación no sirve. Resultado
  esperado: el usuario puede ordenar las plantas por nombre común o por nombre científico, en
  orden ascendente o descendente; cualquier valor de la URL fuera de lo que admite el contrato se
  corrige a un valor válido en lugar de provocar un error; y queda demostrado con tests que cada
  petición del listado coincide exactamente con lo que declara el contrato (ruta, filtros,
  paginación y orden).
  ```

## Iteración 4: Ficha de planta fiel al modelo del contrato

- **Estado (2026-11-17)**: hecha. Tipos de `Plant` con `seasons[]`, `pollination` y campos
  opcionales en `src/types/Plants/Plant.ts`, estaciones de poda y propagación, y validación estricta
  contra el schema OpenAPI en CI a través de `tests/contract/openApiContract.ts` con
  `pure-openapi-assert` (commit `d4aa28e`). Render verificado ante ausencia de opcionales.
- **Valor entregado**: la ficha muestra bien las estaciones de poda y propagación y no se rompe
  cuando faltan datos opcionales. Las fixtures pasan a validarse contra el contrato.
- **Definition of Done**:
  - Los tipos de planta reflejan el schema `Plant` (opcionalidad, `seasons[]`,
    `pollination.types[]`, `status` sin `INACTIVE`, fechas como string, texto libre donde no hay
    `enum`).
  - Las fixtures cumplen el schema y CI lo valida.
  - Una planta con solo los campos obligatorios se renderiza sin errores.
  - Ninguna clave i18n cruda aparece en pantalla.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - Es la iteración más ancha porque toca tipos usados en todo el catálogo.
  - Puede haber datos reales en dev con claves que el diccionario aún no tiene.
- **Prompt para /speckit.specify**:
  ```
  La ficha de planta de agro-front se construye sobre un modelo de datos que ya no coincide con
  el contrato de la API (contracts/openapi.yaml): las estaciones de poda y de propagación llegan
  como listas y el front espera un único valor, la polinización tiene otra forma, hay campos que
  el contrato marca como opcionales y el front da por presentes, y campos de texto libre que el
  front trata como listas cerradas. Consecuencias: en la ficha aparecen claves de traducción sin
  traducir y una planta sin ciertos datos opcionales puede romper la pantalla. Además, los datos
  de prueba de los tests siguen la forma antigua, así que los tests no detectan nada de esto. Por
  qué: el contrato es la fuente de verdad y el usuario debe ver información correcta y completa.
  Resultado esperado: la ficha muestra todas las estaciones de cada método de poda y propagación,
  sigue funcionando con una planta que solo tenga los campos obligatorios, nunca enseña una clave
  de traducción (si llega un valor sin traducir se muestra el valor recibido) y los datos de
  prueba se validan automáticamente contra el contrato para que cualquier divergencia futura haga
  fallar el CI.
  ```

## Iteración 5: Nombre de la familia en las plantas

- **Estado (2026-10-10)**: hecha (`a8c6866`). La ficha muestra el nombre de la familia con enlace por
  slug y, si no se resuelve, «Familia no disponible» sin enlace.

- **Valor entregado**: la ficha de planta muestra el nombre de su familia, que hoy aparece como
  un UUID, y enlaza a su ficha.
- **Definition of Done**:
  - La ficha pide la familia embebida tal como permite el contrato y muestra su nombre.
  - Si la familia no se encuentra, la pantalla se degrada sin romperse: no muestra un UUID ni un
    enlace roto.
  - Existe un test para cada uno de los dos casos.
  - CI en verde.
- **Dependencias**: 4 (forma de `identity.family`).
- **Riesgos**: con la familia embebida, la respuesta no trae `ETag`. Hoy es irrelevante porque el
  catálogo es de solo lectura.
- **Prompt para /speckit.specify**:
  ```
  En la ficha de planta de agro-front, la familia botánica aparece como un identificador interno
  ilegible en lugar de su nombre, porque el front no aprovecha que la API puede devolver un
  resumen de la familia (identificador, nombre y slug) junto con la planta. Por qué: el usuario
  necesita saber a qué familia pertenece una planta y poder navegar a ella; un UUID no le dice
  nada. Resultado esperado: la ficha de planta muestra el nombre de la familia y enlaza a su
  ficha; si la API no encuentra la familia y solo devuelve el identificador, la pantalla lo
  gestiona sin mostrar el identificador en crudo ni un enlace que lleve a un error. Todo conforme
  a lo que declara contracts/openapi.yaml.
  ```

## Iteración 6: Familias robustas

- **Estado (2026-10-10)**: hecha (`e1f528a`). La ficha resuelve la familia por id o slug y pide sus
  plantas con el id real. Muestra «Mostrando X de Y plantas» o «Y plantas en total» con enlace al
  listado filtrado. El selector muestra nombres ordenados. Riesgo resuelto en la spec 008: `getFamilyList`
  pide todas las páginas de 100 familias hasta `totalPages`.

- **Valor entregado**: las fichas de familia funcionan tanto por id como por slug, y el selector
  de familias muestra nombres legibles en lugar de slugs.
- **Definition of Done**:
  - Abrir `/families/<slug>` muestra la familia y sus plantas, filtrando por el id real.
  - La ficha indica cuántas plantas tiene la familia y enlaza al listado filtrado.
  - El selector de familia del listado de plantas muestra nombres ordenados.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: resuelto en la spec 008 (`getFamilyList` pide todas las páginas).
- **Prompt para /speckit.specify**:
  ```
  Las pantallas de familias de agro-front tienen comportamientos incorrectos frente al contrato
  de la API (contracts/openapi.yaml). Si se entra en la ficha de una familia por su slug, la lista
  de sus plantas falla, porque la API exige el identificador real para filtrar plantas por
  familia. La ficha solo enseña las primeras plantas sin indicar que hay más. Y el selector de
  familia del listado de plantas muestra slugs técnicos en lugar de nombres. Por qué: las familias
  son la segunda vía de navegación del catálogo y deben funcionar con cualquier enlace válido.
  Resultado esperado: la ficha de familia funciona igual por identificador que por slug, muestra
  sus plantas e indica cuántas hay en total con un acceso al listado filtrado por esa familia, y
  el selector de familias muestra los nombres en castellano, ordenados alfabéticamente.
  ```

## Iteración 7: Peticiones ligeras en los listados

- **Estado (2026-10-10)**: hecha (spec 007). El listado pide
  `fields[plants]=identity,traits,image,status` y la ficha de familia
  `fields[plants]=identity,status`. Medición en
  [measurements.md](../specs/007-lightweight-list-requests/measurements.md), hecha contra el back
  local porque no hay URL de dev documentada: la familia baja un 94,5 % y el listado un 82,6 %.
  El riesgo de `knowledge` se resolvió con el campo `image` del contrato (2026-10-10).
  Spec 008 (2026-10-11): el listado de familias que comparten el selector de `/plants` y
  `/families` pide `fields[families]=name,scientificName` y baja un 95,7 % (161 336 B → 6 887 B;
  [measurements.md](../specs/008-lightweight-family-list/measurements.md)).
- **Valor entregado**: los listados descargan solo los campos que pintan, en lugar de la planta
  completa, lo que reduce de forma apreciable el tamaño de las respuestas.
- **Definition of Done**:
  - El listado de plantas y las plantas de una familia piden solo los campos que muestran,
    usando `fields` del contrato.
  - Los tests de servicio comprueban esos parámetros.
  - Existe una comparación documentada del tamaño de la respuesta antes y después en dev.
  - CI en verde.
- **Dependencias**: 4 (tipos de respuesta parcial) y 5 (`include` solo funciona si se pide
  `identity`).
- **Riesgos**: si la tarjeta necesita un campo anidado (la imagen está en `knowledge.resources`),
  hay que pedir `knowledge` completo y el ahorro es menor.
- **Prompt para /speckit.specify**:
  ```
  Los listados del catálogo de agro-front (plantas y plantas de una familia) descargan cada
  planta completa, con todo su bloque de conocimiento agronómico, aunque solo pintan el nombre, el
  nombre científico, los alias y la imagen. El contrato (contracts/openapi.yaml) permite pedir
  solo determinados campos de cada recurso. Por qué: la constitución obliga a que los listados
  pidan únicamente lo que muestran, y el público objetivo navega a menudo desde el móvil con
  conexiones limitadas. Resultado esperado: los listados piden únicamente los campos que
  necesitan, muestran exactamente lo mismo que antes y queda medida la reducción del tamaño de las
  respuestas.
  ```

## Iteración 8: Errores, rutas inválidas y estados vacíos

- **Valor entregado**: ningún fallo de la API ni ninguna URL inválida deja al usuario ante una
  pantalla en blanco o una lista vacía engañosa.
- **Definition of Done**:
  - Cada ruta tiene una pantalla de error y existe una página de "no encontrado".
  - El listado de familias muestra un error si la API falla.
  - Los listados sin resultados muestran un mensaje propio.
  - Una planta o familia inexistente muestra "no encontrado".
  - Ningún render lanza excepciones.
  - Tests de cada estado. CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: el destino de los errores en producción sigue sin definir; esta iteración los
  canaliza por un único punto, pero no los envía a ningún sitio.
- **Prompt para /speckit.specify**:
  ```
  Hoy, en agro-front, algunos fallos dejan al usuario sin explicación: si la API falla al cargar
  las familias se muestra una lista vacía como si no hubiera datos, una URL con un identificador
  inexistente o una excepción al pintar tumba la aplicación entera, no existe una página de "no
  encontrado" y los listados sin resultados no dicen nada. Por qué: la constitución exige que toda
  vista con datos asíncronos tenga estados de carga, error y vacío, y que ningún dato o parámetro
  inválido provoque una excepción en pantalla. Resultado esperado: cualquier error de la API se
  explica al usuario en castellano; una planta o familia inexistente, o una ruta desconocida,
  lleva a una pantalla de "no encontrado" con forma de volver; los listados vacíos muestran un
  mensaje claro (por ejemplo, que ningún resultado coincide con los filtros); y un error
  inesperado al pintar queda contenido en su sección sin tirar la aplicación. Los errores
  inesperados se registran a través de un único punto de observabilidad.
  ```

## Iteración 9: Toda la interfaz en castellano

- **Valor entregado**: desaparecen los textos en inglés y las traducciones duplicadas o
  incoherentes; todo texto visible sale del diccionario.
- **Definition of Done**:
  - Los meses aparecen en castellano.
  - No quedan literales de UI fuera del diccionario, tampoco en `aria-label`, `alt`, `title` ni
    `placeholder`.
  - Las etiquetas duplicadas de los datos rápidos se unifican con el diccionario ("Sol pleno"
    frente a "Pleno sol").
  - La regla de lint cubre también esos atributos.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: ampliar la regla puede sacar muchos avisos en los tests. Hay que limitarla a
  `src/`.
- **Prompt para /speckit.specify**:
  ```
  agro-front se dirige a todo el público hispanohablante y su interfaz debe estar íntegramente en
  castellano, pero hoy los meses del calendario y de los filtros aparecen en inglés, algunos
  textos de accesibilidad están en inglés, y la sección de datos rápidos de la ficha de planta usa
  sus propias etiquetas, que no coinciden con las de los filtros (por ejemplo, "Pleno sol" frente a
  "Sol pleno"). Además, la comprobación automática de textos sin traducir no mira los atributos
  de accesibilidad ni los textos alternativos. Por qué: la constitución exige que todo texto
  visible pase por el diccionario, para que la terminología sea coherente. Resultado esperado:
  ningún texto de la interfaz ni de sus atributos de accesibilidad aparece en otro idioma, cada
  concepto se nombra igual en todas las pantallas y el CI detecta cualquier texto visible o
  atributo accesible escrito fuera del diccionario.
  ```

## Iteración 10: Tokens de diseño

- **Valor entregado**: toda la aplicación adopta la paleta, la tipografía y el espaciado de
  `docs/design.md` sin cambiar la distribución de las pantallas.
- **Definition of Done**:
  - Todos los colores, fuentes, radios, sombras y espaciados salen de tokens definidos una sola
    vez.
  - No queda ningún literal de color fuera del archivo de tokens, y CI lo comprueba.
  - Newsreader y Manrope se cargan y se aplican según los estilos de `docs/design.md`.
  - El CSS inicial sigue por debajo de 20 KB gzip.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - Cargar las fuentes puede afectar al LCP y producir saltos de layout si no se gestiona.
  - Hay contraste que revisar en combinaciones no emparejadas.
- **Prompt para /speckit.specify**:
  ```
  La interfaz de agro-front usa grises sueltos, la fuente del sistema y valores de color escritos
  a mano en cada hoja de estilos, sin relación con la identidad visual definida en
  docs/design.md (paleta Material 3 "Botanical Precision", Newsreader para titulares y nombres
  científicos, Manrope para la interfaz, radios, espaciado en múltiplos de 8 px y sombras
  tintadas). Por qué: una identidad coherente da al catálogo la credibilidad de una referencia
  botánica, y centralizar los valores evita que cada pantalla se desvíe. Resultado esperado: todas
  las pantallas existentes usan exclusivamente la paleta, las tipografías, los radios, las sombras
  y el espaciado de docs/design.md, definidos una única vez; los nombres científicos se ven en
  cursiva con su estilo propio; ningún color queda escrito fuera de esa definición y el CI lo
  impide; la distribución de las pantallas no cambia y la carga de las fuentes no provoca saltos
  visibles del contenido.
  ```

## Iteración 11: Iconos en lugar de emojis

- **Valor entregado**: los emojis desaparecen de la interfaz y en su lugar hay iconos Material
  Symbols coherentes y accesibles.
- **Definition of Done**:
  - Todos los iconos se pintan con un único componente de icono.
  - No queda ningún emoji en `src/`, y CI lo comprueba.
  - Los iconos decorativos se ocultan a lectores de pantalla y los que tienen significado llevan
    nombre accesible.
  - Los identificadores de test ya no dependen de emojis.
  - El JS inicial sigue por debajo de 150 KB gzip.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - Elegir el paquete de iconos (SVG empaquetado) afecta al tamaño del bundle.
  - Algunos conceptos pueden no tener un icono equivalente obvio.
- **Prompt para /speckit.specify**:
  ```
  agro-front usa emojis como iconos en toda la interfaz (navegación, secciones de la ficha,
  filtros, insignias, errores), lo que da un aspecto poco profesional, se ve distinto en cada
  sistema operativo y no es accesible. La decisión de diseño (docs/design.md) es usar iconos
  Material Symbols Outlined. Por qué: el catálogo aspira a una estética de referencia botánica y
  los iconos deben verse igual en todos los dispositivos y ser comprensibles para lectores de
  pantalla. Resultado esperado: cada icono actual se sustituye por su equivalente de Material
  Symbols; no queda ningún emoji en la interfaz y el CI impide reintroducirlos; los iconos
  puramente decorativos no se anuncian a lectores de pantalla y los que transmiten significado
  tienen un nombre accesible en castellano; y el peso de la aplicación se mantiene dentro de su
  presupuesto.
  ```

## Iteración 12: Estructura de la aplicación

- **Estado (2026-11-17)**: hecha y superada (specs 016, 027 y 031). Rail lateral persistente en
  escritorio (con estado colapsado/expandido recordado y tooltips), barra inferior en móvil y
  componente unificado `CatalogLayout`.
- **Valor entregado**: la aplicación tiene la barra superior, la navegación y los márgenes de
  `docs/design.md` en todos los tamaños de pantalla.
- **Definition of Done**:
  - Barra superior fija de 64 px con marca y navegación, con la sección activa resaltada.
  - Contenido con los márgenes y gutters de cada breakpoint (< 768, 768–1199, ≥ 1200).
  - Sin scroll horizontal a 320 px.
  - Tests de la navegación activa. CI en verde.
- **Dependencias**: 10 (tokens).
- **Riesgos**: una barra fija puede tapar los anclajes y la cabecera sticky de la ficha de
  planta; hay que comprobarlo.
- **Prompt para /speckit.specify**:
  ```
  La estructura general de agro-front (cabecera, navegación y área de contenido) no sigue la
  distribución definida en docs/design.md: no hay una barra superior fija con la marca, la
  navegación no indica en qué sección está el usuario y los márgenes no se adaptan a móvil,
  tablet y escritorio. Por qué: la estructura común es lo primero que percibe el usuario y la base
  sobre la que se apoyan todas las pantallas del catálogo. Resultado esperado: en todas las
  pantallas hay una barra superior fija con la marca y los accesos a Plantas y Familias, con la
  sección activa claramente marcada; el contenido respeta los márgenes de cada tamaño de pantalla
  definidos en docs/design.md; y la aplicación se usa sin desplazamiento horizontal desde 320 px
  de ancho.
  ```

## Iteración 13: Catálogo de plantas con el nuevo diseño

- **Estado (2026-11-17)**: hecha (specs 013 y 031). Grid responsive adaptable, tarjetas de planta
  con imagen 4:3 diferida (`PlantCard`), barra lateral sticky en escritorio, drawer en móvil y
  paginación con pills.
- **Valor entregado**: el listado de plantas adopta la distribución de `docs/design.md`: filtros
  laterales, grid adaptable y tarjetas con imagen y taxonomía.
- **Definition of Done**:
  - En escritorio, la barra lateral de filtros es sticky de 320 px.
  - En tablet y móvil los filtros están en un panel desplegable.
  - El grid es de 3–4, 2–3 o 1 columnas según el breakpoint.
  - Las tarjetas tienen imagen 4:3 con carga diferida y dimensiones reservadas, nombre común y
    nombre científico en cursiva.
  - Los toggles, chips de mes y paginación tienen forma de pill.
  - CI en verde.
- **Dependencias**: 10 (tokens).
- **Riesgos**: cambiar el panel de filtros en móvil afecta a la accesibilidad (foco y Escape).
  Hay que mantener el comportamiento actual.
- **Prompt para /speckit.specify**:
  ```
  El listado de plantas de agro-front no sigue la distribución definida en docs/design.md: los
  filtros, el grid y las tarjetas no se adaptan a los tamaños de pantalla previstos y las tarjetas
  no destacan la imagen ni la taxonomía. Por qué: es la pantalla principal del catálogo y donde el
  usuario pasa más tiempo filtrando y comparando plantas. Resultado esperado: en escritorio los
  filtros quedan en una columna lateral fija mientras se recorre el listado; en tablet y móvil se
  abren desde un acceso visible y se cierran sin perder lo seleccionado; el número de tarjetas por
  fila se adapta a cada tamaño de pantalla; cada tarjeta muestra la imagen con proporción fija sin
  provocar saltos al cargar, el nombre común destacado y el nombre científico diferenciado en
  cursiva; y los controles de filtro, meses y paginación siguen el estilo de docs/design.md. Los
  filtros, el orden y la paginación conservan exactamente su comportamiento actual.
  ```

## Iteración 14: Ficha de planta con el nuevo diseño

- **Estado (2026-11-17)**: hecha y ampliada. Cabecera herbario con imagen de proporción fija
  (`PlantHero`), secciones jerarquizadas (`QuickFacts`, `PlantCultivation`, `PlantEcology`,
  `PlantNotes`, `PlantResources`, `PlantCalendar`), likes (specs 028/029) y exportación a PDF (spec 055).
- **Valor entregado**: la ficha de planta se lee como una ficha de herbario: cabecera con imagen
  y taxonomía, y secciones jerarquizadas según `docs/design.md`.
- **Definition of Done**:
  - Cabecera con imagen de proporción fija, nombre en Newsreader, nombre científico en cursiva y
    alias.
  - Secciones (calendario, datos rápidos, cultivo, ecología, notas y recursos) con la jerarquía
    tipográfica y las superficies de `docs/design.md`.
  - Calendario de meses legible en móvil.
  - Vídeos con carga diferida.
  - CI en verde.
- **Dependencias**: 4 (modelo de planta) y 10 (tokens).
- **Riesgos**: los vídeos embebidos y las imágenes grandes pueden empeorar el LCP de la ficha.
- **Prompt para /speckit.specify**:
  ```
  La ficha de planta de agro-front presenta mucha información agronómica (calendario de siembra,
  floración y cosecha, datos rápidos, cultivo, poda, propagación, ecología, notas y recursos) con
  una jerarquía visual plana que no sigue docs/design.md, lo que dificulta encontrar un dato
  concreto, sobre todo en el móvil. Por qué: la ficha es la referencia que el usuario consulta
  mientras trabaja en el huerto; debe poder escanearse de un vistazo. Resultado esperado: la ficha
  abre con una cabecera que muestra la imagen con proporción fija, el nombre común destacado, el
  nombre científico en cursiva y los alias; cada sección se distingue claramente con la jerarquía
  tipográfica y las superficies de docs/design.md; el calendario de meses se lee bien desde 320 px;
  y las imágenes y vídeos no retrasan la carga inicial ni provocan saltos del contenido. La
  información mostrada no cambia.
  ```

## Iteración 15: Familias con el nuevo diseño

- **Estado (2026-11-17)**: hecha. Listado de familias en grid responsive y ficha jerarquizada con
  `FamilyHero`, `FamilyInfo` y `FamilyPlants`.
- **Valor entregado**: el listado y la ficha de familias adoptan la distribución y los estilos de
  `docs/design.md`, en coherencia con el catálogo de plantas.
- **Definition of Done**:
  - El listado de familias es un grid adaptable de tarjetas con nombre común y nombre científico
    en cursiva.
  - La ficha tiene cabecera taxonómica (orden, nombre científico, especies, distribución, alias),
    secciones de descripción y destacados, y el bloque de plantas de la familia, con los tokens y
    breakpoints de `docs/design.md`.
  - CI en verde.
- **Dependencias**: 6 (comportamiento de familias) y 10 (tokens).
- **Riesgos**: bajo. Es la iteración visual más acotada.
- **Prompt para /speckit.specify**:
  ```
  Las pantallas de familias botánicas de agro-front (listado y ficha) no siguen la distribución
  ni los estilos definidos en docs/design.md y desentonan con el resto del catálogo. Por qué: las
  familias son la segunda vía de exploración del catálogo y deben transmitir la misma identidad de
  referencia botánica que las plantas. Resultado esperado: el listado de familias se presenta como
  un grid de tarjetas que se adapta a móvil, tablet y escritorio, cada una con el nombre común y el
  nombre científico diferenciado en cursiva; la ficha de familia presenta de forma jerarquizada su
  taxonomía (orden, nombre científico, número de especies, distribución y alias), su descripción,
  sus rasgos destacados y sus plantas, con los estilos de docs/design.md. La información mostrada
  y la navegación no cambian.
  ```

## Iteración 16: Accesibilidad base

- **Estado (2026-11-17)**: hecha (spec 039). Diálogos con `role="dialog"`, `aria-modal`, focus trap,
  cierre con Escape, navegación por teclado, soporte de lectores de pantalla y cumplimiento de
  contraste WCAG 2.2 AAA.
- **Valor entregado**: la aplicación se puede usar con teclado y lector de pantalla, y el CI
  detecta las regresiones de accesibilidad.
- **Definition of Done**:
  - El panel de filtros móvil se comporta como un diálogo: se anuncia como tal, atrapa el foco,
    se cierra con Escape y devuelve el foco al cerrarse.
  - Todos los controles tienen etiqueta accesible.
  - Las pestañas de recursos se manejan con flechas.
  - Las reglas de lint de accesibilidad están activas en CI.
  - Tests con consultas por rol. CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: activar las reglas de lint de accesibilidad puede destapar bastantes avisos en
  componentes existentes.
- **Prompt para /speckit.specify**:
  ```
  agro-front no es plenamente utilizable con teclado ni con lector de pantalla: el panel de
  filtros en el móvil no se comporta como un diálogo (no retiene el foco ni lo devuelve al
  cerrarse), algunos controles carecen de etiqueta accesible, las pestañas de recursos de la ficha
  de planta no se manejan como pestañas y nada en el CI detecta problemas de accesibilidad. Por
  qué: el catálogo es público y debe poder usarlo cualquier persona; la constitución exige
  diálogos accesibles, controles con nombre accesible y elementos interactivos semánticos.
  Resultado esperado: todo el catálogo se recorre y se usa solo con teclado; el panel de filtros
  móvil se anuncia como diálogo, mantiene el foco dentro mientras está abierto, se cierra con
  Escape y devuelve el foco al control que lo abrió; cada control tiene un nombre accesible en
  castellano; las pestañas de recursos se navegan con las flechas; y el CI falla ante nuevas
  infracciones de accesibilidad detectables estáticamente.
  ```

## Iteración 18: Lenguaje claro en los textos de la app

- **Estado (2026-11-17)**: hecha (spec 040). Guía de redacción en `docs/guia-redaccion.md`, glosario
  agronómico accesible en `src/i18n/glossary`, popovers accesibles y verificación automática en CI
  mediante `npm run check:readability` (INFLESZ ≥ 55).
- **Origen**: descartado inicialmente de la spec 039; abordado y completado de forma dedicada en
  la spec 040.
- **Valor entregado**: cualquier persona entiende etiquetas, ayudas, errores y descripciones a la
  primera, incluidas personas con dificultades cognitivas o de lectura.
- **Definition of Done**:
  - Guía de redacción en `docs/` (tono, frases cortas, voz activa, términos del glosario).
  - Los textos de interfaz del diccionario i18n se revisan contra la guía.
  - Los términos técnicos de agronomía se explican la primera vez que aparecen o tienen ayuda.
- **Dependencias**: ninguna (mejor después de la 039, que reescribe los mensajes de error).
- **Prompt para /speckit.specify**:
  ```
  Los textos de agro-front (etiquetas, ayudas, mensajes y descripciones) no siguen una guía de
  redacción y usan términos técnicos de agronomía sin explicarlos. Por qué: WCAG 3.1.5 (AAA) pide
  textos comprensibles sin un nivel de lectura avanzado, y la app la usan personas sin
  formación agronómica. Resultado esperado: una guía de redacción documentada y todos los textos
  del diccionario revisados con ella, con los términos técnicos explicados o con ayuda.
  ```

## Iteración 19: Regresión visual por captura en ambos temas

- **Origen**: descartado del alcance de la spec 039; esta solo vigila tokens y pares de color.
- **Valor entregado**: un cambio de estilos que rompe un componente en claro u oscuro se detecta
  en CI antes de llegar a producción.
- **Definition of Done**:
  - Capturas de referencia de los componentes del catálogo y de las pantallas principales, en
    ambos temas y en móvil y escritorio.
  - CI compara las capturas y falla ante diferencias no aprobadas.
- **Dependencias**: spec 039 cerrada (catálogo de componentes estable).
- **Riesgos**: falsos positivos por fuentes y antialiasing entre entornos; coste de tiempo de CI.
- **Prompt para /speckit.specify**:
  ```
  Nada en el CI de agro-front detecta que un cambio de estilos rompa visualmente un componente en
  el tema claro o en el oscuro: la verificación de la spec 039 solo comprueba tokens y pares de
  contraste. Por qué: con dos temas y un catálogo común, un cambio en un componente afecta a
  muchas pantallas. Resultado esperado: capturas de referencia de componentes y pantallas
  principales en ambos temas y tamaños, comparadas en CI, que fallan ante cambios no aprobados.
  ```

## Iteración 20: Fotografías adaptadas al tema oscuro

- **Origen**: descartado del alcance de la spec 039 por ser cosmético.
- **Valor entregado**: en el tema oscuro las fotos de plantas y anomalías no deslumbran.
- **Definition of Done**:
  - En el tema oscuro las fotos se atenúan ligeramente y recuperan su brillo al ampliarlas.
  - La atenuación no altera los colores que sirven para identificar una plaga o una planta.
- **Dependencias**: spec 039.
- **Prompt para /speckit.specify**:
  ```
  En el tema oscuro de agro-front las fotografías de plantas y anomalías se ven mucho más
  brillantes que el resto de la interfaz y deslumbran de noche. Por qué: el tema oscuro debe ser
  cómodo en penumbra. Resultado esperado: fotos ligeramente atenuadas en oscuro, con brillo
  completo al ampliarlas y sin alterar los colores útiles para identificar plantas o plagas.
  ```

## Iteración 21: Estructura de títulos y regiones de página

- **Origen**: descartado del alcance de la spec 039 por ser accesibilidad semántica, no visual.
  Complementa la iteración 16.
- **Valor entregado**: quien usa lector de pantalla salta directamente a la sección que busca.
- **Definition of Done**:
  - Cada página tiene un único título principal y una jerarquía de títulos sin saltos.
  - Las regiones de cabecera, navegación, contenido principal y pie están declaradas, y hay un
    enlace visible con el foco para saltar al contenido.
  - Test automático de la jerarquía de títulos en las pantallas principales.
- **Dependencias**: ninguna.
- **Prompt para /speckit.specify**:
  ```
  Las páginas de agro-front no garantizan una jerarquía de títulos coherente ni regiones de
  página declaradas, y no hay enlace para saltar al contenido. Por qué: las personas que usan
  lector de pantalla navegan por títulos y regiones (WCAG 1.3.1, 2.4.1, 2.4.6). Resultado
  esperado: un título principal por página, jerarquía sin saltos, regiones declaradas, enlace
  de salto visible con el foco y un test que lo verifique.
  ```

## Iteración 22: Cumplimiento legal en el registro y acceso a documentos legales

- **Origen**: preparación para producción. Antes de abrir el registro público, la aplicación debe
  formalizar la aceptación de las condiciones del servicio (Términos de Uso), cumplir con el
  deber de información por capas sobre protección de datos personales (Art. 13 RGPD y Art. 11
  LOPDGDD) y garantizar acceso permanente a los documentos legales (LSSI-CE Art. 10). Hoy se
  pueden crear cuentas sin validar la aceptación de los términos ni informar de la política de
  privacidad por tres vías: el formulario con contraseña de `Register.tsx` y los botones SSO de
  Google y GitHub, que crean la cuenta en el primer inicio de sesión tanto desde `Register.tsx`
  como desde `Login.tsx` (`contracts/openapi.yaml`, `/api/v1/auth/google` y
  `/api/v1/auth/github`). Además, no existe ninguna ruta en la app para consultar el aviso legal,
  la política de privacidad ni los términos de uso; los borradores existen en `docs/legal/`.
- **Valor entregado**: el alta de usuarios queda alineada con la normativa española y europea
  (RGPD, LOPDGDD y LSSI-CE) por cualquiera de las vías de alta: la persona acepta los Términos de
  Uso, declara
  tener al menos 14 años, recibe la información básica de privacidad en primera capa antes de enviar
  sus datos y puede consultar en cualquier momento los tres textos legales completos desde la app.
- **Definition of Done**:
  - En `Register.tsx`, el formulario con contraseña incluye un checkbox obligatorio, no premarcado,
    con el texto: «Declaro que tengo al menos 14 años, acepto los Términos de Uso y he leído la
    Política de Privacidad» (con enlaces directos a sus respectivas rutas que no pierdan los datos del
    formulario).
  - El envío del registro queda bloqueado mientras no esté marcado el checkbox, mostrando el mensaje
    de validación correspondiente conforme a los estándares de validación y accesibilidad existentes.
  - `Register.tsx` muestra un bloque resumen de información básica sobre protección de datos
    (primera capa exigida por Art. 11 LOPDGDD), visible antes de cualquiera de las vías de alta
    (formulario con contraseña y botones SSO), no solo dentro del formulario. Texto propuesto:
    «**Responsable:** [titular de mibancal]. **Finalidad:** gestionar tu cuenta y prestarte el
    servicio. **Legitimación:** ejecución de las condiciones de uso. **Destinatarios:** proveedores
    que alojan el servicio en la UE y envían los emails desde EE. UU., con garantías adecuadas; no
    se ceden datos a terceros salvo obligación legal. **Derechos:** acceso, rectificación,
    supresión y demás derechos en hola@mibancal.app. **Más información:** Política de
    Privacidad.» El nombre del titular debe ser el mismo que el de `docs/legal/`.
  - Los bloques SSO (Google y GitHub) de `Register.tsx` **y de `Login.tsx`** incluyen una leyenda
    legal contigua: «Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los
    Términos de Uso y confirmas haber leído la Política de Privacidad», con enlaces a ambas rutas.
  - Existen tres rutas públicas accesibles (`/legal`, `/privacidad`, `/terminos`) que renderizan
    los documentos de `docs/legal/` con tipografía, espaciado y contraste de `docs/design.md`,
    navegables con teclado y lectores de pantalla, y sin exceder el presupuesto de bundle. Los
    enlaces internos entre documentos (`./aviso-legal.md`, `./politica-privacidad.md`,
    `./terminos-de-uso.md`) se resuelven a esas rutas.
  - Enlaces permanentes a los tres documentos disponibles desde el pie de las pantallas de acceso
    (`authPages`) y desde la navegación/ajustes de la aplicación general.
  - La petición a la API de registro (`POST /api/v1/auth/register`) no altera su payload, respetando
    estrictamente el contrato OpenAPI (`additionalProperties: false`).
  - Tests unitarios y de integración para la validación del checkbox en el registro, la presencia
    del bloque de primera capa, la presencia de la leyenda SSO en `Register.tsx` y en `Login.tsx`
    y el renderizado de las tres rutas legales con sus enlaces internos resueltos.
  - CI en verde.
- **Dependencias**: ninguna técnica; debe completarse antes de abrir el registro a usuarios reales.
- **Riesgos**:
  - Los borradores de `docs/legal/` ya reflejan la infraestructura real (MongoDB Atlas y Railway en
    Países Bajos, Resend para el email, OpenStreetMap y Open-Meteo consultados desde el navegador),
    pero mantienen marcadores que solo puede completar el titular: nombre y apellidos, NIF/DNI,
    domicilio y fecha de publicación. Deben resolverse antes de publicar en producción.
  - Fuera del código, antes de abrir el registro: aceptar el acuerdo de tratamiento de datos (DPA)
    de MongoDB Atlas, Railway y Resend, y comprobar en dataprivacyframework.gov que siguen
    certificados en el Marco de Privacidad de Datos UE-EE. UU.
  - Con el payload de registro intacto, el backend no registra qué versión de los Términos aceptó
    cada usuario ni cuándo. Es aceptable para el lanzamiento (la fecha de alta y el historial de
    `docs/legal/` sirven de referencia), pero conviene planificar una iteración de backend que
    guarde `termsVersion` y `acceptedAt`.
  - Cualquier iteración que añada la integración meteorológica (Open-Meteo desde el backend) u
    otras categorías de datos debe actualizar antes `docs/legal/politica-privacidad.md`.
  - Vigilar que el renderizado de los textos legales no introduzca dependencias pesadas de markdown
    que violen el presupuesto de bundle de CI (`check:bundle`).
- **Prompt para /speckit.specify**:
  ```
  agro-front no formaliza la aceptación de los términos de servicio ni informa del tratamiento de
  datos personales al crear una cuenta, ni dispone de pantallas para consultar el aviso legal, la
  política de privacidad o los términos de uso, cuyos borradores están en docs/legal/. Las cuentas
  se crean por tres vías: el formulario con contraseña de Register y los botones de Google y
  GitHub, que crean la cuenta en el primer inicio de sesión tanto desde Register como desde Login.
  Por qué: antes de abrir el registro a usuarios reales, la normativa (RGPD Art. 13, LOPDGDD
  Art. 11 y LSSI-CE Art. 10) exige que la persona acepte las condiciones de uso, declare la edad
  mínima (14 años), reciba la información básica de privacidad en primera capa antes de facilitar
  sus datos y pueda consultar los textos legales completos en cualquier momento, sea cual sea la
  vía de alta. Resultado esperado: el formulario con contraseña incluye un checkbox sin marcar por
  defecto para declarar tener al menos 14 años, aceptar los Términos de Uso y reconocer la lectura
  de la Política de Privacidad, que bloquea el envío con su propio mensaje accesible, y cuyos
  enlaces abren los documentos sin perder los datos del formulario; Register muestra el bloque de
  primera capa (responsable, finalidad, legitimación, destinatarios, derechos y enlace a la
  política completa) visible tanto para el formulario como para SSO; los bloques SSO de Register y
  de Login muestran la leyenda «Al continuar con Google o GitHub, declaras tener al menos 14 años,
  aceptas los Términos de Uso y confirmas haber leído la Política de Privacidad»; existen tres
  rutas públicas (/legal, /privacidad, /terminos) que renderizan los documentos de docs/legal/ con
  los tokens de diseño y accesibilidad, resolviendo los enlaces internos entre documentos a esas
  rutas y sin dependencias que excedan check:bundle; y hay accesos permanentes a los tres
  documentos desde el pie de las pantallas de autenticación y desde la navegación/ajustes de la
  app. El payload de POST /api/v1/auth/register no cambia (contrato OpenAPI con
  additionalProperties: false).
  ```

## Iteración 23: Textos legales al día con los ajustes de la cuenta

- **Cómo se lanza**: con el texto «Textos legales al día» de «Siguientes features, listas para lanzar».
- **Origen**: los Términos de Uso (apartado 3) dicen «Puedes solicitar la eliminación de tu cuenta
  en cualquier momento escribiendo a hola@mibancal.app». Ya no hace falta escribir: los ajustes de
  la cuenta (`/settings`) tienen los botones «Borrar mi cuenta» y «Descargar mis datos».
- **Valor entregado**: quien lee los textos legales sabe que puede borrar su cuenta y descargar sus
  datos sin ayuda de nadie.
- **Definition of Done**:
  - `docs/legal/terminos-de-uso.md`, apartado 3: indica que la cuenta se borra desde los ajustes,
    con «Borrar mi cuenta», y que antes se puede descargar una copia con «Descargar mis datos».
  - `docs/legal/politica-privacidad.md`, apartado 7: los derechos de supresión y de portabilidad
    mencionan esos mismos botones. El correo se mantiene como vía para los demás derechos y para
    quien no pueda entrar en su cuenta.
  - Los nombres de los botones coinciden con los que muestra la app.
  - Se actualiza la fecha de «Última actualización» de los documentos modificados.
- **Dependencias**: ninguna.
- **Resultado**: publicada en la 1.4.0. Además de lo anterior, la política describe todos
  los datos, proveedores y plazos actuales, y un aviso en la aplicación informa del cambio.
- **Aviso con fecha de fin**: implementado, pendiente de publicar. `VITE_LEGAL_NOTICE_UNTIL` guarda el
  último día del aviso, y el cierre se recuerda por versión de los términos. Vale para cualquier cambio
  futuro; los pasos están en `docs/context.md` 8.6. Este aviso acaba el 12 de febrero de 2027.
- **Tarea futura, no avisar a las cuentas nuevas**: hoy también ven el aviso. La sesión no trae la fecha
  de alta, así que haría falta que `agro-back` la añadiera.

## Iteración 24: Catálogo de componentes completo

- **Estado (2026-12-31)**: pendiente, justo después de publicar la 1.5.0. Es una PR pequeña.
- **Valor entregado**: quien programa ve en `/dev/design-system` todas las piezas comunes que ya
  existen, y no crea otra casi igual.
- **Situación de partida**: la página solo existe en desarrollo y apenas ha cambiado desde el
  2026-11-01. Enseña el botón, los iconos y los avisos; falta casi todo `src/shared/components/`. Parte
  de los ejemplos es HTML copiado a mano, que no cambia cuando cambia el componente. Las parejas de
  colores de `scripts/designSystem/contrastPairs.ts` no se ven.
- **Definition of Done**:
  - La página usa los componentes reales de `src/shared/components/`, cada uno en los estados que
    tenga: normal, con error, bloqueado y guardando.
  - Las parejas de contraste se leen de `contrastPairs.ts` y muestran su contraste en el tema claro y en
    el oscuro.
  - Un test falla si un componente común no está en la página. Los que no tienen aspecto propio van en
    una lista de excepciones con su motivo.
  - La página sigue fuera de producción y no aumenta el JavaScript inicial.
  - CI en verde.
- **Dependencias**: ninguna.
- **Prompt para /speckit.specify**:
  ```
  La página de desarrollo /dev/design-system enseña muy pocos de los componentes comunes de la app, y algunos ejemplos son HTML copiado a mano. Por qué: sin un sitio donde verlos todos es fácil crear otro casi igual. Resultado esperado: la página muestra los componentes reales de src/shared/components/ en sus estados y todas las parejas de contrastPairs.ts con su contraste en claro y en oscuro, y un test falla cuando un componente común no aparece en ella. No llega a producción.
  ```

## Prueba (propuesta): Un boceto en Figma

- **Estado (2027-01-01)**: pendiente, para después de publicar la 1.5.0. No cambia la aplicación.
- **Valor entregado**: se sabe si Figma ayuda a mover y comentar un boceto antes de programarlo.
- **Alcance**: un solo boceto, con los colores, las letras y las piezas principales que necesite.
- **Decisión**: el código sigue mandando. `/dev/design-system` no se sustituye por Figma, porque enseña
  los componentes reales y sus tests pueden comprobarlo. La completa la iteración 24.
- **Antes de empezar**: confirmar en la página oficial de Figma los límites del plan gratuito (archivos,
  temas claro y oscuro, y uso del servidor MCP), que hasta ahora solo se han visto en blogs.
- **Al terminar**: decidir si se sigue usando para los bocetos o se descarta.
- **Dependencias**: ninguna.

## Futura Iteración (Bancales): Motor Espacial - Drag & Drop en el Bancal

- **Estado**: subsumida y estructurada en el roadmap del diseñador de bancales.

---

## Épicas y funcionalidades entregadas fuera del alcance inicial (Specs 017–042, 051, 055, 057–061)

A lo largo del desarrollo de la aplicación se han completado especificaciones que no formaban
parte del alcance original del catálogo, convirtiendo la aplicación en una plataforma agronómica
completa:

1. **Autenticación y Sesión Avanzada**:
   - Spec 017: Recuperación de contraseña (`ForgotPassword`).
   - Spec 018: Toggle de visibilidad de contraseña en formularios.
   - Spec 019: Ajustes de cuenta y perfil (`AccountSettings`).
   - Specs 020 y 021: Inicio de sesión social SSO con Google y GitHub, con gestión robusta de errores de callback.
   - Spec 042: Sincronización multi-pestaña del estado de sesión y token JWT.
2. **Administración y Edición del Catálogo**:
   - Specs 022 y 023: Roles de usuario (`admin` y `user`), ruta protegida `AdminRoute` e indicadores de rol.
   - Specs 024 y 025: Formularios de creación y edición de Plantas y Familias con validaciones completas e integridad referencial.
3. **Comunidad y Marcadores**:
   - Spec 026: Guardado de plantas favoritas (`/bookmarks`).
   - Specs 028 y 029: Contador público y botón de 'me gusta' en plantas (`PlantLikesButton`).
4. **Nuevos Catálogos Agronómicos**:
   - Specs 030 y 033: Catálogo completo de Anomalías (plagas, enfermedades y carencias) con filtros, carrusel y sección "confundido con".
   - Spec 034: Catálogo de Insumos del huerto (abonos, enmiendas, fitosanitarios).
   - Specs 035 y 036: Catálogo de Relaciones entre plantas (matriz de alelopatías y asociaciones benéficas).
5. **PWA y Soporte Offline**:
   - Spec 037: PWA completa con Service Worker (`vite-plugin-pwa`), avisos de actualización (`UpdatePrompt`), iconos maskable y pantalla `OfflinePage`.
6. **Tema Claro / Oscuro**:
   - Spec 038: Soporte global para alternar entre tema claro y tema oscuro con persistencia.
7. **Gestión de Ubicaciones y Huertos**:
   - Spec 041: CRUD de ubicaciones/parcelas del usuario con geocodificación y mapas interactivos Leaflet.
8. **Exportación de Ficha de Planta a PDF**:
   - Spec 055: Generación en cliente de fichas técnicas botánicas imprimibles con código QR y metadatos de cultivo.
9. **Clima y anomalías**:
   - Specs 057 y 058: Pestaña Clima en el layout de la ubicación (previsión, histórico y variables agronómicas).
   - Specs 059 y 060: Remedios enlazados a insumos, con propósito y fuentes, en la ficha y la edición de anomalías.
   - Spec 061: Anomalías y perfil térmico en la ficha y el formulario de planta.

---

# Roadmap del objetivo: Diseñador interactivo de bancales y motor espacial agronómico

> **Estado a 2026-11-17**: El diseñador interactivo está **completamente integrado y operativo** sobre
> **`/locations/:id/layout`** (`LocationLayoutPage`), habiendo quedado `/beds/:id` congelado.
>
> - **Features 043 a 050**: Todas entregadas e integradas (lienzo métrico, orientación, colisiones, brochas, asociaciones ecológicas y PDF).
> - **Features 052 a 054**: Editor y gestos táctiles para dispositivos móviles y tablets (long-press drag, selección por área táctil, barra de guardado móvil y dock de herramientas flotante).
> - **Feature 065**: Iteración 7 hecha: entrar en el plano cuesta 3 lecturas (cultivos, plantas y relaciones) más sus páginas en paralelo.
> - **Feature 066**: Iteración 6a hecha: retirar cultivos al terminar su ciclo con motivo y fecha.
> - **Feature 088**: colocar varios cultivos sin sitio con un trazo de la Brocha (PR 182), en `develop`, sin publicar.
> - **Feature 105**: el plano se bloquea mientras se guarda y conserva lo pendiente si falla la red, sin publicar.
> - **Pendiente**: 6b (aviso de rotación al sembrar) y 6c (comparador de temporadas). Conviene esperar a que haya histórico de retiradas guardado.
> - **Pendiente del backend**: 8 (alta múltiple de espacios de cultivo). Hay que pedir al back un alta atómica de varios espacios.
> - **Features 106 a 109**: barra lateral, teclas, nombres de los modos, etiquetas, colores y selección de un solo bancal (10), sin publicar.
> - **Feature 112**: mover y acercar el plano con el touchpad y la rueda (17), sin publicar.
> - **Pendiente**: 9 (barras del plano en ventanas pequeñas), para la 1.7.0, y 18 (rediseño del plano en el móvil), para la 1.6.0.

| It. | Título                                             | Estado    | Especificaciones / Evidencia                                                                                                                            |
| --- | -------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Lienzo métrico, cotas y cuadrículas                | Hecha     | Spec 043 (`043-garden-bed-visualizer`): lienzo SVG a escala real, cotas exteriores acotadas, cuadrículas SFG (30x30, 10 cm, 1 cm) y zoom/pan.           |
| 2   | Rosa de los vientos y orientación                  | Hecha     | Spec 044 (`044-bed-cardinal-orientation`): HUD de brújula interactivo (`CompassHud`), orientación magnética Norte y azimut en grados.                   |
| 3   | Emplazamiento de plantas y colisiones              | Hecha     | Specs 045, 046, 047 y 048: paleta de plantas, radios botánicos, motor euclidiano (`cropCollision`), brochas de siembra múltiple y modelo de tres modos. |
| 4   | Red espacial de relaciones ecológicas              | Hecha     | Spec 049 (`049-bed-crop-associations`): matriz botánica en memoria, líneas verdes/rojas en vivo, cero peticiones al arrastrar y modal de inspección.    |
| 5   | Exportación técnica del plano a PDF                | Hecha     | Spec 050 (`050-bed-pdf-export`): exportación vectorial imprimible con cotas, orientación Norte y leyenda técnica con especies y ejemplares.             |
| 6   | Rotación de cultivos (6a, 6b y 6c)                 | Parcial   | 6a hecha en la spec 066 (`066-crop-cycle-end-removal`): retirada con motivo y fecha. Pendientes 6b (aviso al sembrar) y 6c (comparador de temporadas).  |
| 7   | Plano con número fijo de peticiones                | Hecha     | Spec 065 (`065-layout-batched-requests`): 3 lecturas por lotes al entrar, caché por planta y `layoutRequestBudget.test.tsx` que vigila el presupuesto.  |
| 8   | Alta múltiple de espacios de cultivo               | Pendiente | Bloqueada por el backend: falta un alta atómica de varios espacios. Petición al back sin enviar.                                                        |
| 9   | Barras del plano en ventanas pequeñas              | Pendiente | Surge de la spec 087: con ratón y unos 400 px de ancho, las barras tapan casi todo el plano en el modo Cultivos.                                        |
| 10  | Teclas, modos, barra lateral y etiquetas del plano | Hecha     | Specs 106, 107, 108 y 109, sin publicar, para la 1.5.0.                                                                                                 |
| 11  | Números y leyenda de las plantas en el plano       | Propuesta | El PDF ya numera las especies; en el plano todas las plantas son círculos iguales.                                                                      |
| 12  | Plano bloqueado mientras se guarda                 | Hecha     | Spec 105: el plano no cambia mientras se guarda, y un fallo de red conserva lo pendiente sin duplicarlo. Sin publicar, para la 1.5.0.                   |
| 13  | Trasplante más directo                             | Hecha     | Spec 103: la vista va al destino, se elige el patrón y se puede confirmar con plantas pendientes. Para la 1.5.0.                                        |
| 14  | PDF completo y medidas del huerto                  | Pendiente | Al PDF le faltan el invernadero, los datos de cada bancal, las cotas generales y la agenda. Para la 1.7.0.                                              |
| 15  | Configuraciones de exportación guardadas           | Propuesta | Guardar con nombre lo que se marca al exportar. Necesita al back. Sin fecha.                                                                            |
| 16  | Deshacer el giro y las flechas de un bancal        | Propuesta | Girar un bancal suelto y moverlo con las flechas no se pueden deshacer. Pequeña, sin fecha.                                                             |
| 17  | Mover y acercar con el touchpad y la rueda         | Hecha     | Spec 112: la rueda sola mueve el plano; con Ctrl o ⌘, acerca hacia el puntero. Sin publicar, para la 1.5.0.                                             |
| 18  | Rediseño del plano en el móvil                     | En curso  | Elegir y colocar son dos pasos separados, con el plano a la vista. Sustituye a plegar la lista «Cultivos sin sitio». 1.6.0.                             |
| 19  | Colocar bancales desde el móvil                    | Hecha     | Botón «Sin colocar (N)» con la lista; el bancal cae en un hueco libre. Corrige la barra estirada a pantalla completa. Para la 1.5.0.                    |

## Objetivo final

Dotar a agro-front de un diseñador visual de bancales interactivo, accesible y de alta precisión métrica que permita a hortelanos y agricultores planificar la disposición de sus cultivos sobre el terreno real. El sistema traduce las dimensiones físicas del bancal (`width`, `height`, `depth`) a un lienzo vectorial enriquecido con capas de cuadrículas agrícolas (Square Foot Gardening de 30 cm, decímetros y centímetros), líneas de cota acotadas exteriores y una brújula o rosa de los vientos interactiva que refleje la orientación cardinal (azimut Norte) para optimizar la exposición solar de las especies.

Sobre este lienzo, un motor espacial en cliente evalúa en tiempo real el posicionamiento de las plantas mediante arrastre y soltado desde el catálogo. El motor vigila los radios de desarrollo botánico y los límites físicos del bancal para advertir colisiones por solapamiento excesivo (destacado en rojo), y calcula la distancia euclidiana entre especies vecinas para proyectar una red ecológica en vivo: líneas de conexión verdes para asociaciones simbióticas en rango de interacción biológica, rojas para incompatibilidades o efectos alelopáticos perjudiciales, y neutralidad visual para plantas sin interacción.

La solución se completa con herramientas profesionales de gestión sobre el terreno: la exportación del plano métrico a PDF vectorial imprimible con cotas y leyenda agronómica, y una vista dividida (split-view) estacional que permita comparar la temporada anterior frente a la actual para planificar rotaciones de cultivo eficaces y prevenir el agotamiento del suelo o la proliferación de plagas. Todo ello respetando estrictamente el contrato OpenAPI existente, el sistema de tokens de diseño y los principios de calidad de la constitución.

**Mapa de dependencias entre iteraciones**:

- Iteración 1 (Lienzo métrico y cuadrículas) es la base visual.
- Iteración 2 (Orientación y brújula) depende de la Iteración 1.
- Iteración 3 (Emplazamiento y motor de colisiones físicas) depende de la Iteración 1.
- Iteración 4 (Red espacial de relaciones ecológicas) depende de la Iteración 3.
- Iteración 5 (Exportación técnica a PDF) depende de la Iteración 1 (opcionalmente incluye capas de 2 y 3 si están presentes).
- Iteración 6 (Comparador de temporadas en pantalla dividida) depende de la Iteración 3.
- Iteración 7 (Plano con número fijo de peticiones) depende de la Iteración 4 y de los filtros `in` del backend.
- Iteración 8 (Alta múltiple de espacios de cultivo) depende de la spec 082 y de un alta atómica de varios espacios en el backend.

---

## Iteración 1: Lienzo métrico del bancal con cotas y cuadrículas agrícolas

- **Estado (2026-11-17)**: hecha (spec 043). Lienzo SVG a escala real, cotas exteriores acotadas
  (`BedDimensionLines`), capas de cuadrículas SFG (30x30, 10 cm, 1 cm) y controles de zoom/pan.
- **Valor entregado**: Permite a los usuarios visualizar las dimensiones físicas de sus bancales a escala métrica real, alternando capas de cuadrícula (SFG 30x30 cm, 10 cm, 15 cm) y leyendo cotas arquitectónicas proyectadas fuera del perímetro.
  **Definition of Done**:

- El componente del bancal renderiza las dimensiones exactas (`width` y `height` en cm) de forma escalable y responsive sin deformaciones de aspecto.
- Líneas de cota acotadas exteriores en el margen superior e izquierdo proyectan los centímetros totales con tipografía y flechas delimitadoras legibles.
- Tres capas de cuadrícula independientes (Square Foot Gardening 30 cm, decímetros 10 cm y cuadrícula fina de 1 cm) pueden activarse y desactivarse mediante controles accesibles.
- Controles de zoom y desplazamiento (pan) permiten examinar bancales de grandes dimensiones en cualquier dispositivo.
- Todos los textos visibles e indicaciones de cota están en castellano mediante `t()`, usan tokens de diseño y cumplen cobertura de tests unitarios (AAA).
  **Riesgos / dependencias**:
- Depende de los datos del bancal según `contracts/openapi.yaml` (`GET /api/v1/beds/{id}`).
- Riesgo de sobrecarga visual o de renderizado si las cuadrículas métricas finas se instanciaran como nodos DOM individuales; deben resolverse como patrones vectoriales repetitivos ligeros.
  **Prompt para /speckit.specify**:

```
En agro-front no existe ninguna representación gráfica de los bancales registrados por el usuario, mostrándose únicamente como registros alfanuméricos sin contexto espacial. Por qué: para planificar un huerto es imprescindible percibir visualmente el espacio físico disponible, entender las proporciones métricas reales del bancal y disponer de referencias modulares de siembra antes de decidir qué plantar. Qué necesitamos: una vista visual del bancal que dibuje a escala métrica precisa sus dimensiones (ancho y largo en centímetros), proyecte líneas de cota acotadas fuera de su perímetro indicando las medidas totales, y ofrezca selectores para superponer o alternar de forma independiente cuadrículas agrícolas estándar (Square Foot Gardening de 30x30 cm, decímetros y centímetros), contando con navegación fluida de zoom y desplazamiento adaptable a dispositivos móviles y escritorio.
```

---

## Iteración 2: Rosa de los vientos y orientación cardinal del bancal

- **Estado (2026-11-17)**: hecha (spec 044). Widget HUD interactivo (`CompassHud`), orientación magnética
  Norte, azimut en grados e indicadores cardinales accesibles.
- **Valor entregado**: Facilita orientar geográficamente el bancal respecto al Norte magnético mediante una brújula interactiva, permitiendo al hortelano anticipar la trayectoria solar y el asoleamiento de sus plantas.
  **Definition of Done**:

- Un widget interactivo de rosa de los vientos / brújula se visualiza en la vista del bancal, indicando los puntos cardinales (N, S, E, O) y el acimut en grados.
- El usuario puede ajustar y fijar la orientación geográfica del bancal mediante manipulación directa de la brújula o selección de rumbo cardinal.
- Indicadores cardinales sutiles en los bordes del bancal reflejan visualmente qué lados corresponden al Norte, Sur, Este y Oeste en todo momento.
- La orientación seleccionada se conserva durante la sesión y es operable íntegramente mediante teclado y lector de pantalla con etiquetas accesibles.
- Cobertura de tests unitarios estricta (AAA) para la lógica de rotación angular y cálculo de rumbos.
  **Riesgos / dependencias**:
- Depende de la Iteración 1 (lienzo visual del bancal).
- El contrato actual `Bed` en OpenAPI no incluye aún un campo de persistencia de acimut; la orientación debe gestionarse en el estado de visualización del cliente o vincularse a la ubicación geográfica (`latitude`, `longitude`) sin romper el contrato del backend.
  **Prompt para /speckit.specify**:

```
El visor de bancales no ofrece ninguna indicación sobre la orientación geográfica del bancal respecto a los puntos cardinales. Por qué: en agronomía y permacultura la orientación cardinal respecto al Norte es decisiva para la captación solar, la exposición a vientos dominantes y la correcta disposición de cultivos altos para no proyectar sombras perjudiciales sobre cultivos bajos. Qué necesitamos: incorporar una rosa de los vientos o brújula interactiva asociada al bancal que permita al usuario fijar e inspeccionar el rumbo y azimut del bancal, mostrando de forma visual e inequívoca qué lados del terreno corresponden al Norte, Sur, Este y Oeste, con controles accesibles por teclado y etiquetas descriptivas en castellano.
```

---

## Iteración 3: Emplazamiento de plantas y motor espacial de colisiones físicas

- **Estado (2026-11-17)**: hecha (specs 045, 046, 047 y 048). Paleta de cultivo, radios botánicos
  (`BedCropNode`), motor euclidiano (`cropCollision.ts`), brochas de siembra múltiple y rediseño de UX
  en 3 modos (Ver, Colocar, Sembrar).
- **Valor entregado**: Permite a los usuarios arrastrar y ubicar plantas del catálogo en el bancal, con un motor espacial que valida en tiempo real los radios botánicos y resalta en rojo las colisiones o desbordamientos del perímetro.
  **Definition of Done**:

- El usuario puede arrastrar una planta desde el catálogo o paleta lateral y soltarla en coordenadas específicas $(x, y)$ del bancal, o mover plantas ya sembradas.
- Cada instancia de planta renderiza su centro y su circunferencia de radio de espaciado agronómico según las características de la especie.
- Un motor espacial matemático en cliente calcula en tiempo real distancias euclidianas y alerta visualmente (circunferencia en rojo y aviso de proximidad) cuando dos plantas solapan excesivamente sus radios vitales o cuando una planta sobrepasa los bordes físicos del bancal.
- La acción de posicionar, mover o retirar persiste la instancia de cultivo a través de los endpoints oficiales (`/api/v1/plant-instances`) respetando `contracts/openapi.yaml`.
- Suite de tests unitarios de lógica pura (AAA) para el detector de colisiones y límites geométricos con cobertura ≥ 95 %.
  **Riesgos / dependencias**:
- Depende de la Iteración 1 (lienzo del bancal) y de la disponibilidad de la API de `plant-instances`.
- Riesgo de degradación de fluidez durante el arrastre; el cálculo geométrico debe ejecutarse en cliente en memoria sin peticiones de red en eventos de movimiento.
  **Prompt para /speckit.specify**:

```
Actualmente los usuarios no pueden ubicar plantas en el lienzo del bancal ni conocer si el espacio disponible es suficiente para el desarrollo radicular y aéreo de cada especie. Por qué: sembrar cultivos a una distancia inferior a su marco de plantación recomendado provoca competencia nociva por nutrientes, agua y luz, reduciendo drásticamente la productividad o asfixiando los cultivos. Qué necesitamos: permitir arrastrar plantas desde el catálogo lateral hacia el interior del bancal para registrarlas en coordenadas concretas en centímetros, calculando automáticamente su radio vital de ocupación y alertando de forma visual e inmediata (mediante halos o circunferencias rojas) cuando dos plantas colisionen por proximidad excesiva o cuando un cultivo quede fuera de los márgenes del bancal, persistiendo los cambios según el contrato de instancias de cultivo de la API.
```

---

## Iteración 4: Red espacial de relaciones ecológicas en tiempo real

- **Estado (2026-11-17)**: hecha (spec 049). Matriz botánica precargada en memoria (`botanicalRelationIndex.ts`),
  cálculo euclidiano en tiempo real (`cropAssociationGeometry.ts`), líneas verdes/rojas continuas y
  discontinuas, cero peticiones al arrastrar y modal de inspección (`CropAssociationInspectionModal`).
- **Valor entregado**: Proyecta sobre el bancal una red visual dinámica de compatibilidades botánicas, enlazando con líneas verdes las asociaciones beneficiosas en rango y con líneas rojas las incompatibilidades perjudiciales.
  **Definition of Done**:

- Al mover o ubicar una planta, el motor evalúa en caliente las relaciones ecológicas con las demás plantas presentes en el bancal utilizando la matriz botánica del catálogo (`/api/v1/plant-relations`).
- Si dos plantas poseen una relación benéfica y su distancia euclidiana está dentro de su radio de interacción biológica, se dibuja una línea verde continua de conexión entre ambas.
- Si la relación es perjudicial o alelopática y están dentro del rango de interferencia, se dibuja una línea roja discontinua de advertencia; las relaciones neutras o fuera de rango permanecen invisibles.
- Al interactuar con una línea o nodo se despliega información accesible del beneficio o perjuicio agronómico correspondiente.
- Cero peticiones de red durante el movimiento del cursor gracias a la precarga indexada de relaciones de las especies involucradas.
- Cobertura de tests exhaustiva (AAA) para el evaluador de proximidad ecológica.
  **Riesgos / dependencias**:
- Depende de la Iteración 3 (emplazamiento y coordenadas de plantas) y del catálogo de `plant-relations`.
- Complejidad en bancales densamente poblados; debe incluirse un control para alternar o filtrar la visibilidad de la red ecológica para no saturar la vista.
  **Prompt para /speckit.specify**:

```
Los hortelanos que diseñan la distribución de su bancal no reciben asistencia visual sobre cómo interactúan biológicamente las plantas que han colocado unas junto a otras en el espacio físico. Por qué: la asociación de cultivos es el pilar de la agricultura ecológica; juntar plantas compañeras potencia su crecimiento y repele plagas, mientras que ubicar plantas incompatibles a corta distancia frena su desarrollo por alelopatías o atracción de patógenos comunes. Qué necesitamos: un sistema que evalúe en tiempo real las distancias físicas entre todas las plantas situadas en el bancal y dibuje dinámicamente líneas de conexión que unan a las plantas vecinas (verdes para asociaciones simbióticas y rojas de advertencia para incompatibilidades perjudiciales) únicamente cuando la distancia entre ellas esté dentro del alcance biológico efectivo de la relación, manteniendo la interfaz despejada ante especies neutras o lejanas.
```

---

## Iteración 5: Exportación técnica del plano del bancal a PDF

- **Estado (2026-11-17)**: hecha (spec 050). Generación de PDF vectorial con `jspdf` del plano acotado
  con cotas, cuadrícula, orientación Norte y leyenda con tabla técnica de especies y ejemplares, tanto
  para el bancal individual como para la vista general de la ubicación.
- **Valor entregado**: Permite al usuario generar y descargar un documento PDF vectorial a escala con el plano acotado del bancal, su orientación cardinal y la lista de cultivos para llevar al huerto físico.
  **Definition of Done**:

- Un botón accesible de exportación genera un documento PDF descargable con maquetación limpia y nítida a cualquier resolución.
- El PDF incluye el dibujo a escala del bancal con sus líneas de cota totales, la cuadrícula activa seleccionada, la flecha/rosa de orientación Norte y la ubicación de cada planta.
- Se adjunta una leyenda técnica con el listado de especies presentes, número de ejemplares y dimensiones generales del bancal.
- La generación ocurre íntegramente en cliente de forma asíncrona sin bloquear la interfaz de usuario ni depender de servicios externos.
- Tests automatizados que validan la generación del documento y la inclusión de los metadatos requeridos.
  **Riesgos / dependencias**:
- Depende de la Iteración 1 (lienzo y cotas) y opcionalmente refleja los elementos de las Iteraciones 2 y 3.
- Cuidar el peso del bundle evitando librerías de generación masivas que vulneren los presupuestos de rendimiento (constitution Principle V).
  **Prompt para /speckit.specify**:

```
Los usuarios que planifican digitalmente su bancal no disponen de ningún mecanismo para trasladar fácilmente su diseño a la práctica cuando van a trabajar sobre la tierra. Por qué: en el huerto o parcela exterior el uso de teléfonos o pantallas puede ser incómodo o inviable por reflejos solares, suciedad o falta de cobertura, siendo necesario contar con una ficha técnica en papel o documento imprimible. Qué necesitamos: permitir al usuario exportar en un clic el diseño de su bancal a un documento PDF de alta fidelidad vectorial que reproduzca a escala el plano del bancal con sus cotas de dimensiones, su orientación respecto al Norte, la cuadrícula activa y la posición exacta de cada cultivo junto a una tabla resumen con las especies sembradas.
```

---

## Iteración 6: Rotación de cultivos

- **Estado (2026-12-06)**: parcial. 6a hecha (spec 066); 6b y 6c pendientes. Se parte en tres
  entregas (6a, 6b y 6c) que se hacen en ese orden. El 2026-12-06 se pidió al back lo que falta;
  ya ha respondido y el contrato ya lo recoge (`CropEndReason`, `GET /api/v1/plant-instances/history`; ver
  «Dependencias»).
- **Valor entregado**: al planificar una siembra, el usuario sabe qué familias botánicas ocuparon
  cada zona del bancal en las temporadas anteriores y la app le avisa si va a repetir familia en
  el mismo suelo, para no agotar nutrientes ni acumular plagas y enfermedades propias de esa
  familia.
- **Situación de partida** (código y contrato a 2026-12-06):
  - Eliminar un cultivo en el modo siembra envía `DELETE /api/v1/plant-instances/batch`. El
    servidor solo lo marca `instanceStatus: removed` con `removedAt`, pero
    `GET /api/v1/plant-instances` devuelve únicamente cultivos activos y el contrato no permite
    leer los retirados.
  - La eliminación no lleva motivo: no se distingue un fin de ciclo de un cultivo puesto por
    error.
  - Desde la spec 063 se puede marcar un cultivo como `harvested` o `dead`, pero si se marca y se
    elimina antes de guardar, la eliminación prevalece y el cultivo se retira con su último
    estado vivo. Para que conste el fin de ciclo hay que guardar entre los dos pasos.
  - Cada cultivo del plano ya conoce su familia y su género (`CropPlacementItem.familyId`,
    `genus`), y el motor de colisiones (`cropCollision`, `cropSpaceOccupancy.ts`) ya sabe si dos
    círculos se solapan.
- **Dependencias**: backend. Petición del 2026-12-06:
  - Retirar cultivos por lotes indicando el motivo del fin (`harvested`, `dead` o retirado por
    error, que no cuenta para la rotación) y la fecha del fin, en una sola operación atómica por
    bancal y con OCC.
  - Leer, paginado, el histórico de cultivos retirados de uno o varios bancales en un rango de
    fechas: planta, familia y género (o algo para resolverlos sin pedir cada planta), posición,
    radio, `sownAt`, fecha y motivo del fin y `growthStatus` final.
- **Respuestas del back (2026-12-06)**, ya en el contrato:
  - **Motivo obligatorio**: la retirada individual y la de lotes exigen motivo; un `DELETE` sin
    motivo responde 400. «Eliminar» ya envía `mistake` en cada item, así que eliminar desde el
    plano no depende de 6a.
  - **Sin restaurar**: una retirada guardada no se puede deshacer; restaurar irá en una entrega
    aparte, porque exige comprobar que el sitio sigue libre. Lo que hoy es eliminar por error pasa
    a ser una retirada con motivo `mistake` (retirado por error), que nunca cuenta para la rotación. Un
    motivo o una fecha equivocados se corrigen volviendo a colocar el cultivo como nuevo (con otro
    id).
  - **Fecha de fin solo al retirar**: es cuando el cultivo libera su sitio. Un cultivo `harvested`
    o `dead` que se queda en el bancal sigue sin fecha y sigue ocupando espacio. Las cosechas
    repetidas y la liberación de espacio por fecha quedan para más adelante.
  - **Conservación**: los retirados se guardan siempre. El cálculo de rotación previsto por el back
    mira 36 meses atrás.
  - **Histórico por estancias**: cada estancia de un cultivo en un bancal es una entrada del
    histórico de ese bancal. Si salió por un trasplante, aparece en el bancal de origen con motivo
    `transplanted`, la fecha del trasplante y **sin `position`** (al trasplantar no se guarda dónde
    estaba). Su estancia en el último bancal aparece al retirarlo. La estancia actual de un cultivo
    activo nunca sale. Los retirados con `mistake` no salen salvo que se pidan expresamente.
  - **Literal del motivo «retirado por error»**: `mistake` (acordado con el back el 2026-12-06).
    Los motivos del enum son `harvested`, `dead`, `transplanted` y `mistake`; un motivo desconocido
    se trata como «no disponible».
  - **Agregado por zona o familia**: lo hará el back en una iteración posterior; en esta solo da el
    histórico sin agregar, así que 6b calcula los avisos en el cliente.

### 6a: Retirar un cultivo al terminar su ciclo

- **Estado (2026-12-06)**: hecha (spec 066, `066-crop-cycle-end-removal`).
- **Definition of Done**:
  - Con uno o varios cultivos seleccionados en el modo siembra, la barra de selección ofrece
    «Retirar del bancal (fin de ciclo)», separada de «Eliminar», que queda para los errores. Pide
    el motivo (cosechado o muerto) y la fecha del fin (hoy por defecto, nunca anterior a la
    siembra).
  - La retirada entra en el borrador como el resto de cambios (contador, deshacer, rehacer,
    descartar) y se envía al guardar con la operación del back, en un lote por bancal. Libera el
    espacio en el plano.
  - «Eliminar» envía el motivo `mistake`, que el back exige (ya hecho junto a la spec 063).
  - Deshacer y descartar funcionan mientras la retirada no se ha guardado. Una vez guardada no se
    puede deshacer: el diálogo de confirmación lo dice y explica que, si el motivo o la fecha están
    mal, hay que volver a colocar el cultivo.
  - Los rechazos (412, 409 `concurrentModification`, 400) usan los avisos de guardado existentes.
  - Tests de borrador, historial, payload validado contra el contrato y flujo en la página. CI en
    verde.
- **Riesgos**:
  - El historial de deshacer del modo siembra no debe ofrecer deshacer retiradas ya guardadas
    (tras guardar, el historial ya se vacía hoy).
- **Prompt para /speckit.specify**:

```
En el plano de una ubicación, para sacar un cultivo que ha terminado su ciclo el usuario solo
puede eliminarlo, y la eliminación no dice por qué sale: no se distingue una lechuga cosechada de
un cultivo puesto por error. Además, si marca el cultivo como cosechado y lo elimina antes de
guardar, se pierde el estado cosechado. El backend permite ya retirar cultivos por lotes con el
motivo del fin (harvested, dead o mistake, retirado por error) y la fecha del fin (ver
contracts/openapi.yaml). Por qué: la rotación de cultivos necesita un histórico fiable de qué
ocupó cada zona y cuándo terminó; los cultivos quitados por error no deben contar. Resultado
esperado: con uno o varios cultivos seleccionados en el modo siembra, la barra de selección
ofrece «Retirar del bancal (fin de ciclo)», que pide el motivo y la fecha del fin (hoy por
defecto) y libera el espacio; «Eliminar» queda para los errores y envía el motivo mistake,
porque el servidor exige motivo en toda retirada. La retirada es un cambio pendiente más
del borrador: cuenta, se deshace, se rehace, se descarta y se envía al guardar en un lote por
bancal. Una vez guardada no se puede deshacer: el diálogo lo avisa y explica que, si el motivo o
la fecha están mal, hay que volver a colocar el cultivo como nuevo. Los rechazos del servidor
usan los avisos de guardado que ya existen.
```

### 6b: Aviso de rotación al sembrar

- **Definition of Done**:
  - El plano lee, en lote y con un número fijo de peticiones (como la iteración 7), el histórico
    de cultivos retirados por fin de ciclo de los bancales de la ubicación dentro de la ventana de
    rotación.
    Pide `pagination[limit]=500` (acordado con el back el 2026-12-06: una ubicación normal cabe en
    una petición) y solo pide más páginas, en paralelo, si `totalPages` es mayor que 1. El contrato
    lo admite con `CropHistoryPagination` (máximo 500).
  - Al sembrar (individual, brocha, duplicar o mover) una planta cuya familia ocupó esa zona
    dentro de la ventana, la previsualización lo marca y se anuncia con texto accesible, sin
    depender solo del color. Es un aviso: no impide sembrar.
  - Un cultivo vivo puede mostrar con qué cultivo retirado choca: planta, familia y fecha del fin.
  - Una capa del plano, activable desde el menú de capas, muestra de forma tenue las huellas de
    los cultivos retirados en la ventana (solo las entradas con `position`).
  - Cuando el back publique el histórico agregado por zona o familia, se valora sustituir el
    cálculo del cliente.
  - La detección es una función pura (solape de círculos más misma familia más dentro de la
    ventana) con tests primero. CI en verde.
- **Decisiones abiertas** (para `/speckit.clarify`):
  - Ventana de rotación: el back prevé 36 meses en su cálculo. ¿Usamos esos 36 meses fijos, un
    valor por familia o uno configurable?
  - Entradas sin `position` (estancias que terminaron en un trasplante): ¿avisan para todo el
    bancal («esta familia estuvo en este bancal») o se ignoran?
  - ¿Qué cuenta como misma zona: solape de los radios vitales o un margen extra?
  - ¿Solo familia o también género?
  - ¿Cuentan los cultivos muertos igual que los cosechados?
- **Prompt para /speckit.specify**:

```
Al sembrar en el plano de una ubicación, el usuario no sabe qué familias botánicas ocuparon antes
cada zona del bancal, así que puede repetir familia en el mismo suelo sin darse cuenta. El
backend ofrece ya el histórico de cultivos retirados de cada bancal, una entrada por estancia,
con su planta, familia, posición, radio, motivo y fecha del fin; las estancias que terminaron en
un trasplante llegan con motivo transplanted y sin posición, y los retirados con mistake no salen
(ver contracts/openapi.yaml). Por qué: repetir familia en el
mismo suelo agota los mismos nutrientes y acumula las plagas y enfermedades propias de esa
familia. Resultado esperado: el plano lee el histórico de la ubicación con un número fijo de
peticiones; al sembrar, duplicar o mover una planta cuya familia ocupó esa zona dentro de la
ventana de rotación, la previsualización lo marca y se anuncia con texto accesible, sin impedir
sembrar; una capa opcional muestra de forma tenue las huellas de los cultivos retirados. Los
cultivos quitados por error no cuentan.
```

### 6c: Comparador de temporadas

- **Definition of Done**:
  - Vista dividida: a un lado el bancal en una temporada anterior elegida (solo lectura, con los
    cultivos de esa temporada) y al otro el plano actual editable. El zoom y el desplazamiento se
    pueden sincronizar.
  - En pantallas estrechas se sustituye por pestañas de temporada accesibles, sin scroll
    horizontal a 320 px.
  - Reutiliza la lectura del histórico y la detección de 6b.
  - Tests de integración y de accesibilidad. CI en verde.
- **Dependencias**: 6b.
- **Riesgos**: dibujar dos lienzos a la vez puede costar en móvil; medirlo antes de decidir si
  se usa la vista dividida en tabletas.
- **Prompt para /speckit.specify**:

```
Al planificar una temporada, el usuario quiere ver el bancal de una temporada anterior junto al
plano actual para decidir dónde sembrar cada familia. El plano ya lee el histórico de cultivos
retirados y avisa al repetir familia en la misma zona. Resultado esperado: una vista dividida con
la temporada anterior elegida en solo lectura y el plano actual editable, con zoom y
desplazamiento sincronizables; en pantallas estrechas, pestañas de temporada accesibles. Los
avisos de rotación se ven en los dos lados.
```

## Iteración 7: Plano de ubicación con un número fijo de peticiones

- **Estado (2026-12-05)**: hecha (spec 065, `065-layout-batched-requests`). El contrato incluye
  `filter[appliesToPlantId][in]` en `GET /plant-relations` y `filter[id][in]` en `GET /plants` (de 1 a 100 ids, `FilterUuidBatchList`;
  más de 100 → 400), con paginación estable (todo orden termina en `id asc`).
  `filter[bedId][in]` en `GET /plant-instances` ya estaba.
- **Valor entregado**: entrar en el plano deja de agotar el límite de peticiones (300 cada 15 minutos
  por IP en el backend) y su coste ya no crece con el número de bancales ni de plantas.
- **Situación de partida** (código a 2026-12-04):
  - `useLocationBedCrops`: una petición de cultivos por bancal (más sus páginas) y un
    `GET /plants/{id}?include=family` por cada planta distinta.
  - `useBedCropAssociations`: un `GET /plant-relations?filter[appliesToPlantId][eq]` por cada planta
    distinta, siempre con los cuatro `include`, aunque el plano no los usa (los nombres vienen de
    los cultivos).
  - Con B bancales y P plantas distintas se hacen unas B + 2P peticiones al entrar: unas 60 con
    10 bancales y 25 plantas.
- **Definition of Done**:
  - Entrar en una ubicación con hasta 100 bancales y 100 plantas distintas hace como mucho una
    petición de cultivos, una de plantas y una de relaciones, más las páginas adicionales, que se
    piden en paralelo tras la primera. Los conjuntos mayores se trocean en grupos de 100 ids.
  - Plantas y relaciones se guardan en caché por planta. Añadir una planta nueva en modo siembra o
    abrir otra ubicación pide solo las que faltan, nunca todas otra vez. Arrastrar no hace ninguna
    petición.
  - La consulta de relaciones del plano no pide `include`. La ficha de planta y la página de
    relaciones siguen usando `eq` con sus `include` y una clave de caché distinta.
  - Los ids van ordenados en la URL, para que la misma combinación reutilice la caché.
  - Guardar la siembra refresca los cultivos de la ubicación sin volver a pedir plantas ni
    relaciones de las que ya están en caché.
  - Un test de integración (MSW) cuenta las peticiones al entrar en una ubicación de ejemplo y
    falla si se pasa del presupuesto. CI en verde.
- **Dependencias**: 4 y backend (filtros `in` descritos en el estado).
- **Riesgos**:
  - Con `in`, las relaciones no traen `appliesVia` ni `role`. Para guardarlas por planta, el front
    las reparte con el mismo emparejamiento por planta, género y familia que ya usa
    `buildBotanicalRelationIndex`. El género tiene que salir del mismo dato que usa el backend
    (`identity.genus`, que deriva del nombre científico).
  - Las claves de caché de cultivos por bancal (`plantInstanceKeys.byBed`) se invalidan desde
    otras vistas. Hay que decidir en `/speckit.plan` si conviven con la consulta por ubicación o
    se sustituyen.
  - Si el plano llega a pedir más de 100 relaciones, salen varias páginas. La paginación del
    backend tiene que ser estable para poder pedirlas en paralelo.
- **Prompt para /speckit.specify**:

```
Al abrir el plano de una ubicación, el front hace una petición de cultivos por cada bancal, una
ficha de planta por cada planta distinta y una petición de relaciones botánicas por cada planta
distinta (filter[appliesToPlantId][eq]). Con 10 bancales y 25 plantas son unas 60 peticiones solo
al entrar. El backend limita a 300 peticiones cada 15 minutos por IP, así que unas pocas visitas
agotan el cupo, y el coste crece con cada planta que se añade. El backend ya ofrece lecturas en
lote: filter[bedId][in] en GET /plant-instances, filter[id][in] en GET /plants y
filter[appliesToPlantId][in] en GET /plant-relations, con hasta 100 ids por petición; con in, las
relaciones no traen appliesVia ni role. Por qué: el plano tiene que poder usarse sin agotar el
límite, y su coste no debe depender del tamaño del huerto. Resultado esperado: entrar en una
ubicación con hasta 100 bancales y 100 plantas distintas cuesta como mucho una petición de
cultivos, una de plantas y una de relaciones, más las páginas adicionales que hagan falta, pedidas
en paralelo. Los conjuntos mayores se trocean en grupos de 100. Las plantas y relaciones ya
cargadas se reutilizan por planta: añadir una planta nueva en modo siembra o abrir otra ubicación
pide solo las que faltan, nunca todas otra vez, y arrastrar no pide nada. La consulta de
relaciones del plano no pide include, porque los nombres ya vienen de los cultivos; la ficha de
planta y la página de relaciones siguen igual. Guardar la siembra refresca los cultivos de la
ubicación sin volver a pedir plantas ni relaciones ya cargadas. Un test de integración cuenta las
peticiones al entrar en una ubicación de ejemplo y falla si se pasa del presupuesto.
```

## Iteración 8: Alta múltiple de espacios de cultivo

- **Estado (2026-12-18)**: pendiente, a la espera del backend. Es una propuesta del front surgida
  en la spec 082 (`082-layout-unified-add-menu`). La petición al back aún no se ha enviado.
- **Valor entregado**: crear 10 macetas iguales cuesta un solo envío del formulario, no 10.
- **Situación de partida** (código a 2026-12-18):
  - El panel de alta del plano (`GrowingSpaceCreateForm`) crea un solo bancal, maceta o semillero
    con `POST /api/v1/beds`. `CreateBedRequest` no admite posición: el espacio queda en la bandeja
    de «sin colocar».
  - `POST /api/v1/beds/{id}/copies` ya crea de 1 a 20 copias de forma atómica y las nombra
    «<nombre> N» con el N más bajo libre, pero exige `position` en cada copia. El front solo lo usa
    para duplicar un bancal ya colocado (`useBedDuplication` y `findCopyPlacements`).
  - Hacerlo solo en el front, con N altas en bucle, no es atómico: un fallo a mitad deja parte de
    los espacios creados. Además obliga a copiar en el cliente la regla de nombres del servidor y
    lanza N recargas del plano.
- **Petición al back**:
  - Crear de 1 a 20 espacios iguales en una sola operación atómica: o se crean todos o ninguno, y
    el plano no cambia.
  - Opción A (preferida por el front): `POST /api/v1/beds` acepta una lista de ids generados por
    el cliente, como `copies[].id`, y crea un espacio por id con los mismos datos.
  - Opción B: `position` opcional en `POST /api/v1/beds/{id}/copies`, para copiar un espacio sin
    colocar. El front haría un alta y luego las copias: son 2 peticiones y el alta deja de ser
    atómica.
  - Nombres con la misma regla que las copias: el primero lleva el nombre escrito y el resto
    «<nombre> N». Respuesta: los espacios creados en el orden de la petición, como `/copies`.
  - Pregunta abierta: si cada elemento puede llevar posición opcional, el front puede colocarlos
    solos en el plano con `findCopyPlacements` en vez de dejarlos en la bandeja.
- **Definition of Done**:
  - Los formularios de «Bancal», «Maceta o contenedor» y «Semillero» tienen un campo «Cantidad»
    de 1 a 20, con 1 al abrir. «Invernadero» queda fuera.
  - Con cantidad N, una sola petición crea los N espacios. Si falla, no se crea ninguno y el
    formulario conserva los datos y muestra el error.
  - El front no calcula los nombres: usa los que devuelve el servidor.
  - Tras el alta hay una sola recarga de bancales y plano.
  - Queda decidido en `/speckit.clarify` si los espacios van a la bandeja o se colocan solos.
  - Tests de contrato contra el esquema nuevo y CI en verde.
- **Dependencias**: spec 082 (panel de alta del plano) y backend.
- **Riesgos**:
  - Colocar 20 espacios a mano desde la bandeja sigue siendo pesado. Para colocarlos solos, la
    petición al back tiene que admitir posición por elemento.
  - Si el back elige la opción B, hay que diseñar el aviso de alta parcial («Se han creado 3 de
    10»).
- **Prompt para /speckit.specify**:

```
Quien cultiva suele tener varias macetas, semilleros o bancales iguales, pero el panel de alta del
plano de una ubicación crea uno cada vez: para 10 macetas hay que abrir y rellenar el formulario
10 veces. Por qué: es repetitivo y hace que se abandone el plano. Resultado esperado: los
formularios de «Bancal», «Maceta o contenedor» y «Semillero» tienen un campo «Cantidad» de 1 a
20, con 1 al abrir. Con cantidad N, un solo envío crea N espacios iguales en una única operación
atómica del backend: o se crean todos o ninguno. Si falla, el formulario conserva los datos y
explica el error. Los nombres los pone el servidor con la misma regla que al duplicar: el primero
con el nombre escrito y el resto «<nombre> N». Tras crear, el plano se recarga una sola vez y
los espacios aparecen donde decida la aclaración: en la bandeja de sin colocar o colocados solos
en el plano sin solaparse, como las copias al duplicar. El formulario de «Invernadero» no cambia.
```

## Iteración 9: Barras del plano en ventanas pequeñas

- **Estado (2026-12-24)**: pendiente. Surge en la spec 087, al mostrar las teclas en los botones.
- **Valor entregado**: se puede sembrar con ratón en una ventana estrecha sin ensancharla.
- **Situación de partida**: con ratón, cada botón con atajo muestra su tecla y las barras pasan a
  varias líneas. En el modo Cultivos a 400×800 px, las barras y los controles flotantes tapan casi
  todo el plano. A 320×640 px no se puede abrir la ayuda. A 560 px o más el plano se ve. En táctil
  no se muestran teclas y no hay cambio. Con el móvil en horizontal (844×390) y la herramienta
  Seleccionar, las barras tapan casi todos los botones de «Cultivos sin sitio». A 320×568 px, al colocar un
  trasplante, las barras tapan parte del bancal de destino.
- **Definition of Done**:
  - Entre 320 y 560 px con ratón, el plano se ve y se puede sembrar en los tres modos.
  - Todos los botones, también el de la ayuda, se pueden pulsar.
  - Queda decidido en `/speckit.clarify` si las teclas se siguen mostrando a esos anchos.
  - El diseño táctil no cambia y CI está en verde.
- **Dependencias**: spec 087.

## Iteración 10: Teclas, nombres de los modos, barra lateral y etiquetas del plano

- **Estado (2027-01-01)**: hecha, sin publicar. La barra lateral y la herramienta inicial son la spec 106;
  las teclas, los nombres y las etiquetas, la 107; los colores, la 108; la selección de un
  solo bancal, la 109. El propietario la quiere en la 1.5.0.
- **Valor entregado**: las acciones frecuentes del plano tienen tecla, el nombre de cada modo dice
  con qué se trabaja en él y las etiquetas se entienden de un vistazo.
- **Teclas** (hechas, spec 107):
  - En todos los modos: `+` y `−` para acercar y alejar, `L` para las capas, Mayús + F para la
    pantalla completa y `X` para «Exportar a PDF». Ctrl + P le quitaría la impresión al navegador.
  - En Ver y en Bancales: `A` para «Añadir».
  - En Bancales: `G` para el imán a la rejilla y `H` para «Alinear», el imán a los bancales.
  - F encaja la vista solo sin Mayús.
  - Sin tecla a propósito: «Descartar cambios», para no perder el trabajo por error.
  - Descartado por ahora: una tecla que quite los imanes mientras se mantiene pulsada, y las teclas de
    las pestañas Plano, Clima y Plagas y enfermedades.
  - Poder desactivar las teclas de una sola letra se decide con las del Diario, en
    [su iteración de atajos](#iteración-7-propuesta-atajos-de-teclado-en-el-diario).
- **Colores** (hechos, spec 108): el invernadero es azul celeste, con el nombre legible, y los bancales
  tienen un tono de tierra, en los dos temas. El bancal seleccionado sigue en verde, más vivo en el oscuro.
- **Selección de un solo bancal** (hecha, spec 109): las plantas seleccionadas son siempre del mismo bancal.
  Con Mayús, un clic o un recuadro en otro bancal empieza allí una selección nueva.
- **Plantas sueltas con el teclado** (pendiente, pequeño): reciben el foco, pero Intro y Espacio no las
  seleccionan. En los golpes del semillero sí funcionan.
- **Cultivos sin sitio en el móvil**: la lista tapa parte del bancal encuadrado. Plegarla al marcar se
  descartó el 2027-01-01. Lo resuelve el rediseño del plano en el móvil (iteración 18), en la 1.6.0.
- **Nombres** (hechos, spec 107): los modos son Ver, Bancales (antes «Colocar») y Cultivos (antes
  «Sembrar»). El imán «Bancales» se llama «Alinear» y «Guardar disposición», «Guardar cambios».
- **Encuadre al marcar** (hecho, spec 107): al empezar a marcar cultivos sin sitio, o al pasar a otro
  bancal, el plano encuadra ese bancal. Marcar más cultivos del mismo no mueve la vista.
- **Herramienta inicial** (hecha, spec 106): el modo de los cultivos empieza siempre en «Seleccionar»,
  también al volver a él, y al elegir una planta del catálogo se pasa sola a la brocha. Tocar un bancal
  con la brocha y sin planta da un aviso, no un error.
- **Otros avisos del plano** (pendiente): el de dos plantas que chocan o el de una planta fuera del bancal
  aún salen con el título «Error en la solicitud», y no son errores de ninguna solicitud.
- **Tecla según el sistema** (hecha, spec 107): en Mac los botones y la ayuda dicen «⌘ S»; en Windows y Linux,
  «Ctrl + S». Las dos teclas ya funcionan en todos.
- **Barra lateral de los cultivos** (hecha, spec 106): enseña solo lo que toca en cada momento, para no
  cambiar el origen en la tarjeta equivocada. En el móvil la disposición no cambia.
  - Sin planta elegida ni cultivos seleccionados: dos pestañas, «Catálogo» y «Sin sitio» con su número.
  - Con una planta elegida: solo «Colocar ajo», con el día, el origen y un botón
    «Cambiar planta».
  - Con cultivos seleccionados: solo «Datos del cultivo».
- **Etiquetas de las plantas** (hechas, spec 107): al señalar una planta sale un texto corto, en Ver y
  en Cultivos con «Seleccionar». Antes salía el texto del lector de pantalla.
- **Etiqueta de la selección** (hecha, spec 107): «N plantas seleccionadas» se quita del plano, en lugar
  de mantener su tamaño. El número queda en la barra. El recuadro rodea solo las plantas
  seleccionadas, en su bancal.
- **Definition of Done**:
  - Cada tecla nueva se define una sola vez, junto a las demás, y sale en su botón y en la ayuda.
    Ninguna choca con otra del mismo modo ni con una del navegador que se use a menudo.
  - Los modos tienen los nombres nuevos en los botones, la ayuda y los avisos.
  - La tarjeta de colocar y la de corregir nunca se ven a la vez, y al terminar se vuelve a la pestaña
    en la que se estaba.
  - Al pasar el ratón sale un texto corto. Si el cultivo está terminado, avisa de que sigue
    ocupando sitio: «Tomate · Cosechado, sigue ocupando sitio». El lector de pantalla conserva la
    descripción completa, con la posición.
  - Ningún texto de la selección tapa el plano, con ningún zoom.
  - CI en verde.
- **Dependencias**: spec 088.

## Iteración 11 (propuesta): Números y leyenda de las plantas en el plano

- **Estado (2026-12-30)**: pendiente, sin fecha. La pidió el propietario.
- **Valor entregado**: se sabe qué hay plantado con solo mirar el plano, sin pasar el ratón por cada
  círculo. En el móvil no hay ratón.
- **Hoy**: el PDF numera las plantas y lleva una leyenda. En la aplicación todas son círculos iguales y su
  nombre solo sale al señalarlas.
- **Definition of Done**:
  - Cada círculo lleva el número de su especie, y una leyenda dice qué planta es cada número y cuántas
    hay.
  - El mismo número significa la misma planta en todo el plano y en su PDF. Hoy el PDF empieza a contar en
    cada bancal (`consolidateBedSpecies`): el 1 puede ser tomate en uno y lechuga en otro.
  - Al elegir una planta en la leyenda se resaltan sus círculos.
  - Los números se leen en los dos temas y no se confunden con la marca de cosechado, muerto o previsto.
  - El lector de pantalla sigue diciendo el nombre, no el número.
  - CI en verde.
- **Por decidir en la especificación**:
  - Qué se ve con el zoom alejado, cuando el número no cabe en el círculo.
  - Dónde va la leyenda en el móvil, y si los números se pueden ocultar desde las capas.
  - Si dos variedades de la misma planta comparten número.
  - Qué pasa con los números al sembrar o quitar una especie: conviene que los demás no cambien.
- **Descartado por ahora**: un dibujo por planta, porque el catálogo es muy grande.
- **Dependencias**: la 10, que también cambia las etiquetas de las plantas.
- **Prompt para /speckit.specify**:
  ```
  En el plano todas las plantas son círculos iguales y hay que señalarlas una a una para saber qué son; en el móvil, ni eso. Resultado esperado: cada círculo lleva el número de su especie y una leyenda lo explica, con los mismos números en la aplicación y en el PDF. Al elegir una planta en la leyenda se resaltan sus círculos.
  ```

## Iteración 12: Plano bloqueado mientras se guarda

- **Estado (2027-01-01)**: hecha en la spec 105, sin publicar, para la 1.5.0.
- **Valor entregado**: con mala cobertura no se pierde nada de lo que se hace en el plano.
- **Antes**: si se colocaba una planta o se movía otra mientras el plano se guardaba, salía «Cambios
  guardados» y esos cambios desaparecían, porque al terminar se vaciaba todo lo pendiente.
- **Definition of Done**:
  - Mientras se guarda no se puede colocar, mover, borrar ni cambiar nada, y se ve que está guardando.
  - Se puede seguir mirando el plano: acercar, alejar y desplazarse.
  - Si el guardado falla, el plano se desbloquea con todos los cambios pendientes.
  - CI en verde.
- **Añadido en la spec 105**:
  - Si falla también la recarga, el plano sigue a la vista con «Reintentar».
  - Lo que llegó al servidor sin que llegara su respuesta deja de estar pendiente y no se duplica.
  - Si otra persona movió los bancales, se conservan los movimientos propios. Deshacer deja el bancal
    donde lo puso la otra persona.
  - Al salir durante el guardado, la app pregunta si se espera o se sale.
- **Descartado**: dejar trabajar mientras se guarda y conservar lo nuevo. Es más cómodo, pero mucho más
  código en la parte más delicada del plano.

## Iteración 13: Trasplante más directo

- **Estado (2026-12-31)**: hecha en la spec 103, para la 1.5.0. La pidió el propietario al trasplantar lechugas.
- **Valor entregado**: trasplantar es elegir bancal, pulsar un botón y colocar, sin buscar el bancal en el
  plano.
- **Antes**: tras elegir el destino había que buscarlo en el plano. Siempre se colocaba en una hilera. «Cómo
  trasplantar» quedaba al final del diálogo y no se veía.
- **Definition of Done**:
  - Al pulsar «Colocar en el plano», la vista va al bancal de destino y lo encaja en la pantalla.
  - Al colocar se elige entre individual, hilera, doble hilera y tresbolillo, con las mismas teclas y el
    mismo reparto que los cultivos sin sitio (`unplacedStrokeDistribution.ts`). En un semillero no se
    ofrecen.
  - El diálogo no pregunta «Cómo trasplantar». Tiene dos botones, siempre a la vista: «Colocar en el
    plano» (principal) y «Dejar sin colocar». Hacia otra ubicación solo sale el segundo.
  - El día ocupa una línea y el buscador va junto al título de la lista. En el móvil solo se desplaza la
    lista.
  - CI en verde.
- **Añadido en la spec 103**:
  - Si no caben todas las plantas, se confirman las colocadas. La app pregunta por las que faltan: dejarlas en
    su bancal de origen, llevarlas sin colocar o seguir colocando.
  - Los destinos de cada ubicación salen en tres grupos: «Bancales», «Semilleros» y «Macetas».
  - La vista vuelve a donde estaba al cancelar, y también si se dejan plantas en su bancal.
- **Pendiente, sin fecha**: si otra persona cambia una de las plantas mientras se colocan, el servidor
  rechaza el trasplante. Lo colocado sigue en pantalla, pero hay que cancelar y empezar de nuevo.

## Iteración 14: PDF completo y medidas del huerto

- **Estado (2026-12-31)**: pendiente, para la 1.7.0, con la iteración 11, que comparte los números de las
  plantas. La pidió el propietario con el PDF de su huerto.
- **Valor entregado**: el PDF sirve para medir y trabajar en el terreno, y se sabe cuánta superficie ocupa
  el huerto.
- **Hoy**: el plano general no dibuja los invernaderos ni las cotas. La hoja de un bancal solo lleva
  medidas y fecha. Los cultivos cosechados o muertos salen y se cuentan como los vivos. Los nombres de los
  bancales pequeños se pisan.
- **Definition of Done**:
  - El plano general lleva los invernaderos, las cotas de cada bancal, las cotas de todo lo colocado y una
    barra de escala. Los nombres y medidas que no caben van en una lista.
  - La hoja de un bancal dice además la profundidad, el tipo, el entorno y la orientación.
  - Los cultivos terminados se distinguen de los vivos y no se suman con ellos.
  - Se puede incluir la agenda de la ubicación: hoy y mañana, o los próximos 7 días, por bancal y con una
    casilla para tachar.
  - Se ven dos superficies, en el PDF y en la app: la cultivada (suma de los bancales) y la ocupada (el
    rectángulo que abarca todo lo colocado).
  - «Medidas del huerto» es un interruptor más en las capas del plano.
  - CI en verde.
- **Fuera de alcance**: las medidas del terreno. La app solo conoce lo colocado en la cuadrícula, y al
  propietario le basta.

## Iteración 15 (propuesta): Configuraciones de exportación guardadas

- **Estado (2026-12-31)**: propuesta, sin fecha. La pidió el propietario para más adelante.
- **Valor entregado**: exportar lo de siempre con dos clics.
- **Definition of Done**:
  - Lo marcado al exportar se guarda con un nombre, por ejemplo «Completo» o «Solo agenda».
  - Al exportar se elige una de la lista. Se pueden renombrar y borrar.
  - Son de la persona y salen en todos sus dispositivos.
- **Por decidir**: si se guarda también qué bancales van, porque cambian y son distintos en cada
  ubicación.
- **Dependencias**: la 14, y una petición a `agro-back` para guardar las configuraciones.

## Iteración 16 (propuesta): Deshacer el giro y las flechas de un bancal

- **Estado (2027-01-01)**: propuesta pequeña, sin fecha. Surge en la spec 105.
- **Valor entregado**: todo lo que se hace con un bancal se puede deshacer.
- **Hoy**: deshacer funciona al arrastrar un bancal, colocarlo o quitarlo del plano. Girar un bancal
  suelto y moverlo con las flechas quedan pendientes de guardar, pero sin paso de deshacer.
- **Definition of Done**:
  - Girar un bancal y moverlo con las flechas se deshacen y se rehacen.
  - CI en verde.
- **Por decidir**: si varias flechas seguidas sobre el mismo bancal son un solo paso.

## Iteración 17: Mover y acercar el plano con el touchpad y la rueda

- **Estado (2027-01-01)**: hecha en la spec 112, sin publicar, para la 1.5.0. Surge en la spec 105 como
  zoom con la rueda; el propietario pidió además mover el plano con dos dedos.
- **Valor entregado**: mirar cualquier zona del plano, de cerca o de lejos, sin hacer clic ni ir a los
  botones.
- **Definition of Done**:
  - Deslizar dos dedos en el touchpad mueve el plano. La rueda lo mueve arriba y abajo y, con Mayús, a los
    lados.
  - Pellizcar en el touchpad, o girar la rueda con Ctrl o ⌘, acerca y aleja hacia el puntero.
  - Funciona en los tres modos, también mientras se guarda. A mitad de un arrastre no hace nada.
  - CI en verde.
- **Decidido**: la rueda sola mueve y no acerca, porque el navegador no distingue bien la rueda del
  touchpad.

## Iteración 18: Rediseño del plano en el móvil

- **Estado (2027-01-01)**: en curso. La 1.6.0 lleva solo esta iteración; lo demás pasa a la 1.7.0.
  La pidió el propietario en lugar de plegar
  la lista «Cultivos sin sitio» al marcar.
- **Valor entregado**: en el móvil se ve el bancal mientras se coloca, sin listas ni barras encima.
- **Antes**: la lista «Cultivos sin sitio» y las barras tapaban más o menos la mitad del plano. Se elegía
  y se colocaba en la misma pantalla.
- **Definition of Done**:
  - **Ver**: el plano tiene una barra arriba y otra abajo. «Sin sitio N» es un botón.
  - **Elegir**: la lista sube desde abajo, con un botón que dice qué va a pasar: «Colocar 2 en B1».
  - **Colocar**: solo se ven el bancal encuadrado, los patrones, deshacer y «Cancelar».
  - **Terminar**: vuelven las dos barras. «Guardar» sale solo si hay cambios.
  - El catálogo y el trasplante siguen los mismos pasos.
  - En escritorio no cambia nada y CI está en verde.
- **Hecho (2027-01-01)**: el pellizco mantiene bajo los dedos el punto del plano y funciona también sobre
  los bancales. Falta probarlo en un móvil real. Las barras, las hojas, «⋯» y la pantalla de colocar
  cultivos sin sitio. También van abajo las acciones de la selección. El catálogo y el trasplante
  siguen los mismos pasos. Queda la ayuda «i» con el significado de los iconos.
- **Decidido (2027-01-01)**: al colocar, «Cancelar» pasa a «Listo» tras el primero y conserva lo puesto; el
  día y el origen se dicen antes de colocar; las acciones de los cultivos plantados van abajo; «Descartar»
  va en «⋯»; en horizontal, las barras van a los lados.
- **Dependencias**: la 10. La 9 trata las ventanas estrechas con ratón y va aparte.
- **Prompt para /speckit.specify**:
  ```
  En el móvil, la lista «Cultivos sin sitio» y las barras tapan la mitad del plano, y se elige y se coloca en la misma pantalla. Resultado esperado: elegir y colocar son dos pasos separados. Al mirar hay una barra arriba y otra abajo, con «Sin sitio N» como botón. Al elegir, la lista sube desde abajo con un botón «Colocar 2 en B1». Al colocar solo se ven el bancal encuadrado, los patrones, deshacer y «Cancelar». Al terminar vuelven las barras, y «Guardar» sale solo si hay cambios. El catálogo y el trasplante funcionan igual.
  ```

---

# Roadmap del objetivo: Protección y vigilancia del sitio

> **Estado a 2026-12-21**: nada hecho. El 2026-12-21 `ExaSearchBot` leyó unas 500 fichas del
> catálogo en tres horas, y se descubrió leyendo un log suelto. Ese mismo día el Aviso Legal pasó a
> publicar el catálogo bajo CC BY-NC 4.0 (apartado 4.2). Las propuestas del back que acompañan a
> estas son las iteraciones 45i, 45j y 45k de `agro-back`.

| It. | Título                                           | Estado    | Evidencia / estado actual                              |
| --- | ------------------------------------------------ | --------- | ------------------------------------------------------ |
| 1   | Licencia visible en las fichas del catálogo      | Propuesta | La licencia solo aparece en `/legal`.                  |
| 2   | Política de crawlers en `robots.txt`             | Propuesta | `robots.txt` de producción permite todo (`Caddyfile`). |
| 3   | Violaciones de CSP y errores inesperados al back | Propuesta | Depende de la iteración 45k de `agro-back`.            |
| 4   | Logs de acceso del front en Grafana              | Propuesta | Los logs JSON de Caddy solo se ven en Railway.         |

## Objetivo final

El titular sabe quién lee el sitio y cómo, y quien reutiliza el catálogo sabe en qué condiciones
puede hacerlo. Un crawler, un intento de inyectar scripts o un error en el navegador de un usuario
dejan rastro en Grafana, junto a los logs de la API.

**Fuera de alcance**: bloquear clientes desde la app (eso se hace en el borde de Cloudflare cuando
el proxy está activo) y los logs de Cloudflare, cuya exportación es de pago.

**Mapa de dependencias**: 3 → iteración 45k de `agro-back`. Las demás son independientes.

---

## Iteración 1: Licencia visible en las fichas del catálogo

- **Estado (2026-12-21)**: propuesta.
- **Valor entregado**: quien copia una ficha ve en la propia ficha que el contenido es CC BY-NC
  4.0 y cómo citarlo, sin tener que llegar al Aviso Legal. Eso hace la licencia más fácil de
  respetar y de reclamar.
- **Definition of Done**:
  - Las fichas de plantas, familias, anomalías e insumos muestran al pie una línea con la licencia,
    un enlace al texto de CC BY-NC 4.0 y otro al apartado 4.2 del Aviso Legal.
  - El HTML de esas páginas declara la licencia en un formato que leen las máquinas
    (`<link rel="license">` en la cabecera).
  - El texto pasa por i18n y por `check:readability`.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: una línea más en cada ficha. Va al pie para no competir con el contenido.

## Iteración 2: Política de crawlers en `robots.txt`

- **Estado (2026-12-21)**: propuesta. Pide una decisión del titular.
- **Valor entregado**: el sitio dice qué crawlers son bienvenidos. Los buscadores siguen
  indexando el catálogo, y los crawlers que lo recogen para entrenar modelos de IA comerciales,
  que la licencia no permite, quedan fuera de forma explícita.
- **Definition of Done**:
  - El titular decide la lista: qué crawlers de buscadores se permiten (Google, Bing,
    `ExaSearchBot`…) y qué crawlers de entrenamiento de IA se excluyen (`GPTBot`, `CCBot`,
    `Google-Extended`…).
  - El `robots.txt` de producción del `Caddyfile` lo refleja. El de los demás entornos sigue
    excluyendo todo.
  - `check:caddy-routes` y la prueba de entrega siguen en verde.
- **Dependencias**: ninguna.
- **Riesgos**: `robots.txt` es voluntario; solo lo respetan los crawlers que se portan bien. El
  resto se ve con la iteración 45i de `agro-back` y se bloquea en Cloudflare. Excluir un crawler
  de IA también puede quitar el sitio de las respuestas de ese asistente.

## Iteración 3: Violaciones de CSP y errores inesperados al back

- **Estado (2026-12-21)**: propuesta. Bloqueada hasta que el back publique su iteración 45k.
- **Valor entregado**: un script bloqueado por la Content Security Policy o un error inesperado
  en el navegador de un usuario llega a Grafana, en vez de quedarse en su consola.
- **Definition of Done**:
  - La CSP de producción del `Caddyfile` declara el destino de los informes (`Reporting-Endpoints`
    y `report-to`) en el endpoint del back.
  - `reportUnexpectedError` envía, además de escribir en consola, el mismo objeto saneado (`kind`,
    `route`, `status`, `error.name`, `error.message`) con `navigator.sendBeacon` o con un `fetch`
    con `keepalive`. Un fallo del envío no muestra nada al usuario ni se reintenta.
  - El `connect-src` de la CSP permite el destino.
  - CI en verde.
- **Dependencias**: iteración 45k de `agro-back`.
- **Riesgos**: las extensiones del navegador provocan muchas violaciones de CSP que no son
  ataques. La ruta de la página y la dirección del cliente son datos personales: hay que revisar
  la Política de Privacidad antes de publicarla.

## Iteración 4: Logs de acceso del front en Grafana

- **Estado (2026-12-21)**: propuesta.
- **Valor entregado**: se ven los crawlers que leen las páginas sin ejecutar JavaScript, que nunca
  llaman a la API y por eso no aparecen en sus logs.
- **Definition of Done**:
  - Los logs de acceso JSON de Caddy llegan a Loki con `service_name` propio y el entorno, sin la
    query string y con la dirección real del cliente (detrás de Cloudflare o sin él).
  - La spec decide el transporte (un recolector junto al contenedor o el exportador OTLP), según
    lo que permita Railway.
  - Un panel en la fila **Security** de `Agro · Logs` del back muestra las páginas más leídas por
    cliente y por user agent.
- **Dependencias**: ninguna en el código; el panel vive en `agro-back`.
- **Riesgos**: más volumen de logs en la cuota gratuita de Grafana Cloud: los recursos con hash
  (`/assets/*`) se excluyen del log.

---

# Roadmap del objetivo: Avisos de plagas y enfermedades según el clima

> **Estado a 2026-12-07**: el backend ha cerrado con su forma final dos contratos: la perspectiva
> de plagas y enfermedades de una ubicación (`GET /api/v1/locations/{id}/anomaly-outlook`) y los
> recordatorios (`/api/v1/reminders` y `/api/v1/reminders/{id}`), que ya se enlazan con las
> anomalías. Los cambios futuros serán aditivos. La copia `contracts/openapi.yaml` ya está al día.
> Las iteraciones 1 (spec 063), 2 (spec 067) y 3 (spec 068) están hechas: la perspectiva ya tiene
> tipos, servicio, hook, fixtures y la pestaña «Plagas y enfermedades», que pinta las ventanas de
> emergencia y los riesgos por el clima. Desde entonces también están hechas la 4 (spec 070) y la 6
> (spec 071).
> Este bloque se apoya en lo ya entregado: la pestaña Clima del layout (specs 057 y 058), los
> remedios enlazados y las fuentes de las anomalías (059 y 060) y las anomalías y el perfil térmico
> en la ficha de planta (061).

| It. | Título                                        | Estado    | Evidencia / estado actual                                                                                                       |
| --- | --------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cultivos cosechados y muertos                 | Hecha     | Spec 063 (`063-crop-growth-status`): estado de crecimiento editable en el plano, con `dead` y confirmación de estados finales.  |
| 2   | Perspectiva de la zona y ventanas de plagas   | Hecha     | Spec 067 (`067-pest-emergence-outlook`): pestaña «Plagas y enfermedades» con las ventanas de emergencia por vuelos y atención.  |
| 3   | Riesgo por el clima día a día                 | Hecha     | Spec 068 (`068-favourable-conditions-strip`): sección «Riesgos por el clima» con franja de días y condiciones de infección.     |
| 4   | Mis cultivos amenazados                       | Hecha     | Spec 070 (`070-threatened-crops-outlook`).                                                                                      |
| 5   | Fichas conectadas: plantas afectadas          | Parcial   | Remedios en la ficha (`include=remedies`) e insumo → anomalías hechos (059 y 060). Faltan `filter[anomaly]` y el 409 al borrar. |
| 6   | Agenda de recordatorios                       | Hecha     | Spec 071 (`071-care-reminders-agenda`). Desde la spec 084 se abre en el Diario (`/journal`), junto al cuaderno.                 |
| 7   | Del aviso a la acción: planificar tratamiento | Pendiente | Desbloqueada: la 4 y la 6 están hechas. El formulario de la agenda no envía `anomalySlug`.                                      |
| 8   | Avisos de atención en la app                  | Pendiente | Desbloqueada: el back ya resume todas las ubicaciones en `GET /api/v1/anomaly-alerts`.                                          |
| 9   | Avisos de atención en el plano                | Propuesta | Depende de la 4. No la pide el backend: es una propuesta del front.                                                             |

## Objetivo final

Cerrar el ciclo **clima → riesgo → acción → seguimiento**. Quien cultiva sabe en cada ubicación
qué plagas y enfermedades conviene vigilar ahora y en los próximos días según el clima de su
zona, a qué cultivos suyos afectan y qué remedios tiene. La app se lo avisa sin que tenga que ir a
buscarlo, le deja planificar el tratamiento en un paso, le indica si ya lo tiene planificado y le
muestra en su agenda los recordatorios suyos y los que cree la app. Todo de forma orientativa: la
aplicación no diagnostica ni promete que un cultivo esté a salvo.

**Reglas de presentación** (obligatorias en todas las iteraciones de este bloque):

- Todo es orientativo. Las fechas de plagas se presentan como «empieza a vigilar» y los tramos
  favorables como «condiciones favorables: inspecciona o protege». Nunca «infección», «riesgo de
  infección», «diagnóstico» ni «sin riesgo».
- Lo que llega con `approximate: true` se muestra como aproximado: una ventana de plaga en el
  hemisferio sur, un umbral concreto o unas condiciones que dependen de la hoja mojada.
- El front no recalcula el riesgo: solo ordena y colorea por `attention` (`now` > `soon` >
  `watch` > `none` > valor desconocido). No hay escala de gravedad. El color nunca es la única
  señal: siempre va con icono y texto, usa solo los tokens de `src/styles/tokens.css` y cumple el
  contraste de `check:contrast`.
- Compatibilidad hacia delante: un valor de enum desconocido se trata como «no disponible». No
  rompe la UI ni oculta la entrada o el recordatorio. Aplica a `attention`, `reason` y `warnings`
  de la perspectiva, y a `cause.kind`, `outlookEntry`, `deferral.reason` y `resolutionCode` de
  los recordatorios. Por prudencia, se aplica a todos los enums de ambas respuestas.
- Las fechas son `CalendarDate`. Se formatean sin pasar por `new Date('YYYY-MM-DD')`, que desplaza
  un día según la zona horaria. El «hoy» de la perspectiva es `asOf`, no el reloj del dispositivo.
- «Sin información todavía» (`cropsWithoutAnomalyList`) nunca se presenta como «sin riesgo».
- El front nunca envía `origin`, `cause`, `deferral` ni `resolutionCode` (400), ni `anomalySlug`
  en un `PATCH`.

**Fuera de alcance**: crear recordatorios automáticos por clima (los crea el backend; cuando
existan, aparecerán en la lista con `origin: system` sin cambiar el contrato, y la agenda ya los
sabrá pintar), las notificaciones push o por email (no están en el roadmap del backend) y
recalcular el riesgo en el cliente.

**Mapa de dependencias**:

- 1, 5 y 6 son independientes. Conviene cerrar la 1 pronto: los cultivos muertos salen de la
  perspectiva, «Mis cultivos» solo es fiable si el estado de cada cultivo está al día y
  `POST /reminders` rechaza con 409 un cultivo cosechado o muerto.
- 3 → 2 · 4 → 2 (se recomienda tras la 1 y la 3) · 7 → 4 y 6 · 8 → 4 (va antes que la 7)
  · 9 → 4.

---

## Iteración 1: Cultivos cosechados y muertos

- **Estado (2026-12-06)**: hecha (spec 063, `063-crop-growth-status`). El plano permite cambiar el
  estado de crecimiento, incluido `dead`, y los estados finales piden confirmación.
- **Valor entregado**: el hortelano registra que un cultivo se ha cosechado o ha muerto. Deja de
  contar como vivo en la perspectiva de plagas y en la red de asociaciones, el plano lo distingue
  de un vistazo, la app no ofrece trasplantarlo y no se le pueden planificar recordatorios.
- **Definition of Done**:
  - `CropGrowthStatus` incluye `dead` y `CropThermalProgressUnavailable.reason` incluye `dead`
    (un motivo desconocido se trata como no disponible). Las fixtures se validan contra el
    OpenAPI.
  - Al seleccionar un cultivo en el plano, la barra fija de acciones contextuales permite cambiar
    su estado de crecimiento. `harvested` y `dead` piden confirmación y explican que son estados
    finales.
  - Un cultivo cosechado o muerto se distingue en el plano con estilo y texto accesible (no solo
    color). No muestra líneas de asociación, no se ofrece trasplantarlo y, si llega un 409, se
    explica con un toast comprensible.
  - El cambio respeta el modelo de guardado del layout: borrador hasta «guardar cambios» o
    guardado inmediato, a decidir en `/speckit.clarify`. Pasa por `history.*` para que deshacer
    funcione, siempre que el backend admita revertir el estado (ver riesgos).
  - Tests AAA de la acción, de la confirmación y del estilo. CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - El contrato llama «terminales» a `harvested` y `dead`, pero no dice si
    `PATCH /api/v1/plant-instances/{id}` rechaza volver a `growing`. Eso decide si se puede
    deshacer.
  - No está claro si un cultivo muerto sigue ocupando espacio en el cálculo de colisiones de
    siembra del backend. El motor `cropCollision` del cliente debe seguir el mismo criterio.
- **Peticiones al back (2026-12-06, spec 063)**:
  - Registro de cosechas repetidas con fecha y cantidad, separado del estado de crecimiento:
    `harvested` solo marca la cosecha final.
  - Fecha en que un cultivo pasa a un estado terminado (`harvested` o `dead`).
  - Aviso: el back prevé, sin fecha, que los cultivos terminados dejen de ocupar espacio. Antes
    de desplegarlo cambiará el contrato; el front tendrá que ajustar `cropSpaceOccupancy.ts`.
- **Prompt para /speckit.specify**:
  ```
  En el plano de una ubicación de agro-front no se puede cambiar el estado de crecimiento de un
  cultivo: todo se siembra como «plantado» y se queda así, aunque el contrato admite sembrado,
  plantado, creciendo, cosechado y, desde ahora, muerto. El contrato considera finales los
  estados cosechado y muerto: el cultivo deja de contar como vivo, sale de la perspectiva de
  plagas y enfermedades y de la red de asociaciones, no se puede trasplantar y no admite
  recordatorios nuevos. El servidor nunca marca un cultivo como muerto por su cuenta. Por qué: si
  el usuario no puede registrar que un cultivo se ha cosechado o se ha secado, la app le avisará
  de plagas sobre plantas que ya no existen. Resultado esperado: al seleccionar un cultivo en el
  plano, el usuario puede cambiar su estado de crecimiento desde la barra de acciones; los
  estados finales piden confirmación y explican que son definitivos; los cultivos cosechados o
  muertos se distinguen visualmente y con texto accesible, no muestran asociaciones y no ofrecen
  trasplante; un rechazo del servidor se explica con un mensaje claro. Todo conforme a
  contracts/openapi.yaml.
  ```

## Iteración 2: Perspectiva de la zona y ventanas de plagas

- **Estado (2026-12-06)**: hecha (spec 067, `067-pest-emergence-outlook`). Diferencias con la
  Definition of Done de abajo:
  - El contrato cambió durante la iteración: cada `EmergenceWindow` trae `flights` (1–5 vuelos
    `EmergenceFlightOutlook` con `generation`, `state` y sus umbrales) en lugar de `thresholds`.
    La tarjeta destaca el vuelo en curso o el siguiente previsto y resume los demás.
  - Los tipos viven en `src/types/Location/AnomalyOutlook.ts`, no en `src/types/AnomalyOutlook/`.
    El hook es `useAnomalyOutlook(locationId, active)`, con `ANOMALY_OUTLOOK_QUERY_DEFAULTS`
    (10 minutos vigente, 1 hora en caché).
  - No se pinta un contenedor de acciones vacío: la iteración 7 añadirá un pie a la tarjeta sin
    reestructurarla.
- **Valor entregado**: dentro de su ubicación, el usuario ve qué plagas empiezan a aparecer según
  los grados-día acumulados en su zona, ordenadas por lo que urge vigilarlas, con su ficha y sus
  remedios a un clic.
- **Definition of Done**:
  - Tipos discriminados en `src/types/AnomalyOutlook/` fieles al contrato: `AnomalyOutlook`
    (`available` / `unavailable`), `EmergenceWindow`, `EmergenceThresholdOutlook`
    (`reached` / `expected`), `EmergenceProjection` (`forecast` / `typicalRange` con `latestAt` o
    `latestAfter` / `unavailable`), `FavourableConditionsEntry`, `OutlookCrop`, `OutlookRemedy` y
    `OutlookAttention`. Un único servicio arma la URL, con su test de URL exacta. Las fixtures
    `available` y `unavailable` se validan con `pure-openapi-assert`.
  - Un normalizador en la capa de servicio o hook convierte cualquier valor de enum desconocido
    en un valor «desconocido» tipado. Se prueba con valores inventados de `attention`, de cada
    `reason` y de `warnings`.
  - Un único hook y una única clave de React Query por ubicación, que reutilizarán las
    iteraciones 7, 8 y 9 sin volver a pedir los datos.
  - Nueva vista «Plagas y enfermedades» en `LocationViewTabs`, junto a Plano y Clima, dentro del
    mismo tablist accesible. Solo pide datos al abrirla. El estado de carga explica que la
    primera consulta de una zona puede tardar, y un error permite reintentar.
  - `unavailable` (`noSiteCoordinates` o un motivo desconocido) muestra un estado guía que invita
    a fijar la ubicación en el mapa, con enlace a la edición de la ubicación (mismo patrón que
    `WeatherMissingCoordinates`).
  - La cabecera muestra la fecha de los datos (`asOf`). En el hemisferio sur avisa de que las
    fechas son aproximadas.
  - Las ventanas de emergencia se ordenan por `attention` y luego por nombre. Cada tarjeta
    muestra: el nombre con enlace a `/anomalies/:slug` y el nombre científico; el nivel de
    atención con icono y texto; los grados-día acumulados; qué significa `started: false`; y cada
    umbral (inicio, pico, fin) como «alcanzado el…», «previsto el…», «entre… y…», «a partir del…»
    o «sin fecha» con su motivo en lenguaje claro. Lleva la marca «aproximada» si la ventana o el
    umbral lo son. Las entradas con atención `none` se pueden plegar.
  - Remedios de cada entrada en el orden recibido (preventivos primero), con su propósito y
    enlace a `/garden-inputs/:slug`.
  - La tarjeta tiene una zona de acciones, vacía hasta la iteración 7.
  - Textos con `t()` según `docs/guia-redaccion.md`. Un test impide «infección» y «diagnóstico» en
    los mensajes de la perspectiva. Sin scroll horizontal a 320 px, operable con teclado y lector
    de pantalla, y CI en verde.
- **Dependencias**: ninguna (se recomienda tras la 1).
- **Riesgos**:
  - Sin `ETag` y con la primera lectura lenta. Hace falta un `staleTime` razonable, no volver a
    pedir al cambiar de pestaña y no sondear.
  - Se listan todas las plagas con modelo, afecten o no al usuario, así que la lista puede ser
    larga. Por eso se ordena por atención y se puede plegar `none`.
  - Fechas desplazadas un día si se parsean como UTC.
- **Prompt para /speckit.specify**:
  ```
  El backend calcula para cada ubicación una perspectiva de plagas y enfermedades según el clima
  de la zona (GET /api/v1/locations/{id}/anomaly-outlook), pero agro-front no la muestra en
  ningún sitio. Para cada plaga con modelo de emergencia, la perspectiva indica los grados-día
  acumulados en la temporada y, para cada umbral (inicio, pico, fin), el día en que se alcanzó o
  cuándo se espera: un día concreto de la previsión, un rango según las temperaturas típicas de la
  zona o ninguna fecha con su motivo. Cada entrada trae además un nivel de atención calculado por
  el servidor (ahora, pronto, vigilar, nada) y sus remedios, con los preventivos primero. Si la
  ubicación no tiene coordenadas, la respuesta dice que no está disponible. Por qué: el usuario
  necesita saber cuándo empezar a vigilar cada plaga en su zona sin interpretar datos
  meteorológicos. Resultado esperado: dentro de la ubicación hay una vista «Plagas y
  enfermedades», junto a Plano y Clima, que muestra las ventanas de emergencia ordenadas por
  atención, con fechas en lenguaje claro presentadas como «empieza a vigilar», marcas de
  «aproximado» donde corresponda y enlaces a la ficha de cada plaga y a sus remedios. Mientras
  carga muestra un estado de espera (la primera consulta puede tardar). Si no hay coordenadas,
  invita a fijar la ubicación en el mapa. Un valor desconocido del servidor se trata como «no
  disponible» sin romper la pantalla. El front no recalcula el riesgo: solo ordena y colorea por
  el nivel de atención. Nunca habla de infección ni de diagnóstico.
  ```

## Iteración 3: Riesgo por el clima día a día

- **Estado (2026-12-07)**: hecha (spec 068, `068-favourable-conditions-strip`). Diferencias con la
  Definition of Done de abajo:
  - El contrato cambió antes de empezar: `weatherRisks` sustituye a `favourableConditions`. Cada
    entrada trae la temporada de riesgo (`inSeason` por día) y, si la ficha tiene criterios, el
    estado de cada día frente a ellos (`met`, `notMet`, `withoutWeather`) y sus
    `infectionEvents`. La redacción pasa a «condiciones de infección: inspecciona o protege»;
    «infección» solo aparece dentro de «condiciones de infección».
  - La franja no tiene scroll ni agrupa el pasado: los 23 días van en una fila con celdas de
    unos 10 px a 320 px (padding del panel y de las tarjetas a `--space-sm` por debajo de
    768 px). Es una lista con nombre y un texto oculto por día, sin paradas de teclado.
  - Hueco pendiente del backend: un día de temporada con temperatura media desconocida llega
    como `inSeason: false` y, sin criterios, no se distingue de uno fuera de temporada. La
    leyenda lo aclara («Fuera de temporada, o sin temperatura media conocida»).
- **Valor entregado**: el usuario ve qué enfermedades y plagas han tenido o tendrán condiciones
  favorables en los 7 días anteriores y los 16 siguientes, para inspeccionar o proteger a tiempo.
- **Definition of Done**:
  - Sección de condiciones favorables en la vista de la iteración 2, con la misma ordenación por
    `attention` y los mismos componentes compartidos de atención, remedios y enlaces. La tarjeta
    queda lista para el pie de acciones de la iteración 7, como las de emergencia.
  - Una franja de hasta 23 días por entrada, con cada día favorable, no favorable o sin datos.
    `asOf` se marca como hoy y se distingue lo ya ocurrido de la previsión. Accesible: no solo
    color, y con una alternativa en tabla o lista para lector de pantalla.
  - Los tramos se muestran con su momento («terminó», «en curso», «previsto»), su primer día, el
    día en que se cumplen los `consecutiveDays` requeridos y su último día. Un tramo que toca el
    borde de la franja indica que pudo empezar antes o seguir después.
  - `approximate: true` se marca como aproximado, con la explicación de que la hoja mojada es una
    estimación. Si hay `daysWithoutWeather`, se avisa, y si no se pudo obtener la previsión, se
    explica.
  - Redacción: «condiciones favorables: inspecciona o protege». CI en verde.
- **Dependencias**: 2.
- **Riesgos**: 23 celdas son mucho a 320 px. Hay que diseñar la franja para móvil (scroll interno
  accesible o agrupar el pasado).
- **Prompt para /speckit.specify**:
  ```
  La perspectiva de plagas y enfermedades de una ubicación incluye, para cada enfermedad o plaga
  con condiciones favorables definidas, los 7 días anteriores a hoy y hasta 16 de previsión. Cada
  día viene marcado como favorable, no favorable o sin datos, y la respuesta trae los tramos de
  días favorables seguidos lo bastante largos como para importar, cada uno ya terminado, en curso
  o previsto. agro-front no muestra nada de esto. Por qué: muchas enfermedades de hongos dependen
  de varios días seguidos de humedad y temperatura, y saberlo a tiempo permite revisar o proteger
  los cultivos antes de que aparezcan síntomas. Resultado esperado: en la vista «Plagas y
  enfermedades» de la ubicación, cada entrada muestra una franja de días legible y accesible,
  donde hoy queda marcado y se distingue el pasado de la previsión, y sus tramos favorables
  explicados como «condiciones favorables: inspecciona o protege», nunca como infección. Las
  estimaciones (por ejemplo, la hoja mojada) se marcan como aproximadas, y los días sin datos se
  avisan. Las entradas se ordenan por el nivel de atención que da el servidor.
  ```

## Iteración 4: Mis cultivos amenazados

- **Estado (2026-12-08)**: hecha (spec 070, `070-threatened-crops-outlook`).
- **Valor entregado**: el usuario pasa de «qué hay en mi zona» a «qué amenaza lo que tengo
  plantado», bancal a bancal, y sabe qué cultivos no tienen todavía información.
- **Definition of Done**:
  - Selector «Toda la zona» / «Mis cultivos» que filtra en el cliente, sin nueva petición. «Mis
    cultivos» son las entradas con `affectedCrops` no vacío; un `affectedCrops` vacío es un riesgo
    de la zona que no afecta a sus cultivos. Hay un filtro adicional por bancal (`bedId`), y la
    selección se conserva en la URL.
  - Cada entrada lista sus cultivos afectados agrupados por bancal: el nombre de la planta
    (resuelto desde `plantSlug`, o el slug si la planta está retirada), el nombre del bancal y la
    variedad si la hay. El aviso `greenhouse` se muestra con su explicación: «en invernadero, el
    clima exterior puede subestimar el riesgo». Un aviso desconocido se ignora sin romper la vista.
  - Sección «Sin información todavía» para `cropsWithoutAnomalyList`, con un texto explícito de
    que no significa «sin riesgo» y nunca con un estilo de «todo bien».
  - Se explica que los bancales de interior no tienen perspectiva. Si «Mis cultivos» queda
    vacío, el mensaje es neutro y no da a entender que los cultivos estén seguros.
  - Desde el plano, un bancal seleccionado ofrece «Ver plagas y enfermedades de este bancal», que
    abre la vista ya filtrada.
  - Los nombres se resuelven sin una petición por cultivo: se reutilizan los bancales y plantas
    que ya carga el layout. CI en verde.
- **Dependencias**: 2 (se recomienda tras la 1 y la 3, para cubrir las dos listas).
- **Riesgos**: el backend no lista en ningún sitio los cultivos cuya planta declara anomalías sin
  modelo meteorológico. Ni aparecen en `affectedCrops` ni en `cropsWithoutAnomalyList`, así que
  la UI no puede decir nada de ellos (duda abierta con back).
- **Prompt para /speckit.specify**:
  ```
  La perspectiva de plagas y enfermedades de una ubicación indica en cada entrada qué cultivos
  vivos del usuario amenaza (bancal, planta y avisos, como el de invernadero, donde el clima
  exterior puede subestimar el riesgo). También lista los cultivos cuya planta aún no tiene
  plagas ni enfermedades catalogadas. Hoy la vista solo muestra la zona entera. Por qué: al
  usuario le importa sobre todo lo que tiene plantado, y debe saber qué cultivos aún no tienen
  información sin confundirlo con que estén a salvo. Resultado esperado: un selector alterna
  entre «Toda la zona» y «Mis cultivos» sin volver a pedir datos, con un filtro por bancal que se
  conserva en la URL. Cada entrada muestra los cultivos afectados agrupados por bancal, con nombre
  de planta y avisos explicados. Una sección «Sin información todavía» lista los cultivos sin
  plagas catalogadas y deja claro que eso no significa sin riesgo. Desde un bancal del plano se
  puede abrir la vista filtrada por ese bancal. Los cultivos de bancales de interior no tienen
  perspectiva, y la vista lo explica.
  ```

## Iteración 5: Fichas conectadas: plantas afectadas por cada anomalía

- **Estado (2026-12-02)**: parcial. Hecho: la ficha de anomalía muestra los remedios resumidos
  (`include=remedies`, specs 059 y 060), la ficha de insumo lista las anomalías que trata
  (`filter[remedy]`) y la ficha de planta muestra sus anomalías (spec 061). Pendiente: filtrar
  plantas por anomalía y el nuevo 409 al borrar una anomalía que alguna planta usa.
- **Valor entregado**: desde una plaga o enfermedad se ve qué plantas del catálogo afecta, y el
  borrado editorial ya no puede dejar plantas apuntando a una anomalía retirada sin avisar.
- **Definition of Done**:
  - El filtro del listado de plantas admite `anomaly` (`eq` / `in`), con un test de URL exacta.
  - La ficha de anomalía tiene una sección «Plantas del catálogo afectadas», con
    `GET /api/v1/plants?filter[anomaly][eq]=<slug>`, sparse fieldsets, paginación, enlaces a cada
    ficha y un estado vacío. Su nombre la distingue de «Cultivos afectados», el texto libre de la
    propia ficha.
  - El catálogo de plantas acepta el filtro por anomalía desde la URL, con un chip visible para
    quitarlo.
  - Al borrar una anomalía (rol editor), un 409 muestra cuántas plantas la usan y enlaza al
    listado filtrado, en lugar de un error genérico.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: el filtro no comprueba el catálogo de anomalías. Una planta que todavía nombra una
  anomalía retirada aparece en el listado, y la ficha debe tolerarlo.
- **Prompt para /speckit.specify**:
  ```
  La API permite listar las plantas afectadas por una plaga, enfermedad o desorden
  (GET /api/v1/plants?filter[anomaly][eq]=<slug>), y ahora rechaza con 409 el borrado de una
  anomalía mientras alguna planta activa la nombre, indicando cuántas. agro-front no usa ninguna
  de las dos cosas: desde la ficha de una anomalía no se puede ver qué plantas afecta, y el
  rechazo del borrado aparecería como un error genérico. Por qué: conectar los catálogos ayuda a
  entender el alcance de una plaga, y el equipo editorial debe saber qué plantas corregir antes de
  retirar una anomalía. Resultado esperado: la ficha de anomalía muestra, paginadas, las plantas
  del catálogo que la nombran, distinguidas del texto libre de cultivos afectados de la propia
  ficha. El catálogo de plantas se puede filtrar por anomalía desde la URL. El intento de borrar
  una anomalía en uso explica cuántas plantas la usan y enlaza a ese listado filtrado.
  ```

## Iteración 6: Agenda de recordatorios

- **Estado (2026-12-09)**: hecha (spec 071, feature `071-care-reminders-agenda`). Tipos, contratos,
  servicios, hooks, vistas, normalizadores de valores desconocidos, diálogos accesibles (crear,
  editar, descartar, borrar) y ruta `/reminders` («Agenda» en navegación) implementados y cubiertos
  por tests unitarios, de contrato y de accesibilidad con cero violaciones de axe.
- **Valor entregado**: el usuario tiene una agenda con las tareas de cuidado de sus bancales y
  cultivos (riego, abonado, poda, tratamiento, rotación, cosecha y trasplante). Puede crearlas,
  completarlas, descartarlas, reabrirlas, moverlas y borrarlas. La agenda ya sabe pintar los
  recordatorios que creará la app, aunque hoy todavía no exista ninguno.
- **Definition of Done**:
  - Tipos en `src/types/Reminder/` fieles al contrato: `Reminder`, `CreateReminder`,
    `UpdateReminder`, `ReminderScope` (`bed` / `instance`), `ReminderType`, `ReminderStatus`,
    `ReminderOrigin`, `ReminderCause` (discriminado por `kind`: `anomalyRisk` con `outlookEntry`
    / `followUp` con `previousReminderId`), `ReminderDeferral` y `ReminderResolutionCode`.
  - Un servicio con listar, ver, crear, editar y borrar. `PATCH` y `DELETE` envían `If-Match` con
    la versión y tratan el 412 con el patrón de `PreconditionFailedError`. La lista arma
    `filter[status]`, `filter[type]`, `filter[bedId]`, `filter[plantInstanceId]`,
    `filter[anomaly][eq|in]`, `filter[scheduledDate][gte|lte]`, `sort[scheduledDate]` y la
    paginación, con tests de URL exacta. Las fixtures (de usuario y de sistema, con `cause`,
    `deferral` y `resolutionCode`) se validan con `pure-openapi-assert`.
  - Un normalizador convierte en «desconocido» cualquier valor no previsto de `cause.kind`,
    `outlookEntry`, `deferral.reason` y `resolutionCode`, con tests de valores inventados.
  - Nueva ruta de agenda en la navegación principal. Agrupa por día (vencidos, hoy, próximos) y
    filtra por estado, tipo, bancal y rango de fechas; los filtros se conservan en la URL.
  - Cada recordatorio muestra el tipo, el bancal y el cultivo, la fecha, las notas y el estado.
    Si lo creó la app (`origin: system`), lo indica y explica la causa: «por las condiciones de
    <anomalía>» (ventana de plaga o condiciones favorables) o «seguimiento de un recordatorio
    anterior», que puede haberse borrado. Con `deferral` muestra «movido por lluvia desde el…»; con
    `resolutionCode`, por qué lo cerró la app (acción registrada, cultivo recuperado, cultivo o
    bancal retirado, bancal vacío, riesgo pasado). Con `anomalySlug`, enlaza a la ficha de la
    anomalía y tolera que esté retirada. Un valor desconocido se muestra como «no disponible».
  - Formulario de crear y editar: ámbito bancal o cultivo; selector de bancal y, si es de cultivo,
    de sus cultivos vivos; tipo, fecha y notas. El `id` se genera en el cliente
    (`crypto.randomUUID`). Al editar, `type` se desactiva si el recordatorio es del sistema o
    tiene `anomalySlug` (el servidor responde 409), y la fecha, el tipo y las notas solo se editan
    mientras está pendiente.
  - Completar, descartar (con motivo opcional), reabrir y borrar (con confirmación). Los errores
    del contrato (404 bancal o cultivo inexistente, 400 cultivo de otro bancal, 409 cultivo
    cosechado o muerto, 412) se explican con mensajes comprensibles.
  - Textos con `t()`, sin scroll horizontal a 320 px, accesible con teclado y lector de pantalla.
    CI en verde.
- **Dependencias**: ninguna (se recomienda tras la 1, por el 409 de cultivos cosechados o
  muertos).
- **Riesgos**:
  - Un recordatorio solo trae `bedId` y `plantInstanceId`. Resolver los nombres sin una petición
    por fila exige reutilizar los bancales del usuario y sus cultivos; un bancal o cultivo
    retirado debe mostrarse sin romper la fila.
  - No hay filtro por ubicación. Para la agenda de una ubicación habría que usar
    `filter[bedId][in]` con sus bancales (máximo 200).
  - El «hoy» de la agenda es la fecha local del dispositivo, no UTC, y `scheduledDate` nunca se
    parsea con `new Date('YYYY-MM-DD')`.
- **Prompt para /speckit.specify**:
  ```
  El backend publica los recordatorios de cuidado del usuario (/api/v1/reminders): tareas de
  riego, abonado, poda, tratamiento, rotación, cosecha o trasplante de un bancal o de un cultivo,
  con un día previsto y un estado (pendiente, completado o descartado). agro-front no los usa en
  ningún sitio. Algunos recordatorios los creará en el futuro la propia app (por ejemplo, un
  tratamiento por el riesgo de una plaga según el clima): traen quién los creó, por qué, si se
  movieron por lluvia y por qué los cerró la app. Hoy todavía no existe ninguno, pero el contrato
  ya es definitivo. Por qué: el usuario necesita una agenda donde planificar y seguir el cuidado
  de sus cultivos, y que esté preparada para los avisos que generará la app. Resultado esperado:
  una agenda accesible desde la navegación, agrupada por día y filtrable por estado, tipo, bancal
  y fechas, donde el usuario crea, edita, completa, descarta, reabre y borra recordatorios. Los
  recordatorios creados por la app se distinguen y explican su causa, su aplazamiento por lluvia
  y su cierre automático. Un valor desconocido del servidor se muestra como «no disponible» sin
  romper la pantalla. Los errores de versión y de cultivos que ya no están vivos se explican con
  mensajes claros. Todo conforme a contracts/openapi.yaml.
  ```

## Iteración 7: Del aviso a la acción: planificar tratamiento

- **Estado (2026-12-28)**: pendiente y desbloqueada. Va justo después de la 8.
- **Valor entregado**: desde una plaga o enfermedad que amenaza sus cultivos, el usuario planifica
  el tratamiento en un paso, con las notas sacadas de los remedios, y ve si ya tiene uno
  planificado (suyo o creado por la app).
- **Definition of Done**:
  - En las tarjetas de las iteraciones 2 y 3 con `affectedCrops` no vacío, la zona de acciones
    ofrece «Planificar tratamiento». Abre el formulario de la iteración 6 con `type: treatment`
    fijo, `anomalySlug`, el bancal (`scope: bed`) o el cultivo (`scope: instance` con
    `plantInstanceId`), la fecha propuesta y unas notas editables con los remedios y su propósito
    (preventivos primero, recortadas a 1000 caracteres).
  - «Tratamiento ya planificado»: una sola petición por vista,
    `GET /api/v1/reminders?filter[anomaly][in]=<slugs>&filter[status][eq]=pending`, con los slugs
    de las entradas que afectan a sus cultivos (máximo 200 por petición). Se cruza por anomalía y
    por bancal o cultivo, incluye los recordatorios del sistema y muestra la fecha con un enlace a
    la agenda.
  - «Ya tratado»: la entrada dice también el día del último tratamiento anotado contra esa anomalía en ese
    bancal o cultivo, para no repetirlo. En clarify se decide si se lee del cuaderno o de los
    recordatorios completados, y cuántos días se muestra. No dice que el cultivo esté protegido.
  - Al crear o editar un recordatorio se invalidan las consultas de recordatorios para que la
    marca se actualice. No se vuelve a pedir la perspectiva.
  - Errores explicados: anomalía retirada (400), cultivo cosechado o muerto (409), bancal o
    cultivo retirado (404).
  - CI en verde.
- **Dependencias**: 4 y 6.
- **Riesgos**:
  - Por decidir en `/speckit.clarify`: si una anomalía afecta a varios cultivos del mismo bancal,
    ¿un recordatorio por bancal o uno por cultivo? No hay creación en lote: varios cultivos
    significan varios `POST`.
  - `anomalySlug` no se puede cambiar después de crear. Si el usuario se equivoca de anomalía,
    tiene que borrar el recordatorio y crear otro.
- **Prompt para /speckit.specify**:
  ```
  La perspectiva de plagas y enfermedades de una ubicación indica qué cultivos del usuario
  amenaza cada plaga o enfermedad y qué remedios tiene, y los recordatorios admiten enlazar un
  tratamiento a la anomalía que trata (anomalySlug). También se pueden buscar los recordatorios
  pendientes de una o varias anomalías, tanto del usuario como de la app. agro-front no conecta
  ambas cosas. Por qué: saber que una plaga amenaza tus cultivos solo es útil si puedes actuar a
  tiempo y no duplicar tratamientos ya planificados. Resultado esperado: en cada entrada que
  afecta a sus cultivos, el usuario puede planificar un tratamiento en un paso, con la anomalía,
  el bancal o cultivo y unas notas con los remedios ya rellenos; si ya hay un tratamiento
  pendiente para esa anomalía y ese bancal o cultivo, la entrada lo indica con su fecha y enlaza
  a la agenda. Los rechazos del servidor (anomalía retirada, cultivo que ya no está vivo) se
  explican con mensajes claros.
  ```

## Iteración 8: Avisos de atención en la app

- **Estado (2026-12-25)**: pendiente y desbloqueada. El back entregó `GET /api/v1/anomaly-alerts` el
  2026-12-03 (iteración 84s de `agro-back`): da, por ubicación, cuántas anomalías amenazan cultivos
  vivos `now` y `soon`, más los totales. Una ubicación sin datos llega como `unavailable` con su
  motivo. **Esto deja sin efecto lo que dicen abajo la DoD, los riesgos y el prompt sobre pedir la
  perspectiva ubicación por ubicación**: basta una petición. Hay que reescribirlos al
  especificarla.
- **Valor entregado**: el usuario se entera, sin entrar en cada ubicación, de que algo amenaza
  ahora o pronto a sus cultivos.
- **Definition of Done**:
  - Una insignia en la navegación y un banner en el inicio aparecen cuando alguna ubicación tiene
    entradas `now` o `soon` con `affectedCrops` no vacío. Indican cuántas ubicaciones y entradas
    y enlazan a la vista «Mis cultivos» de cada ubicación (iteración 4).
  - Las entradas con tratamiento ya planificado (iteración 7) se distinguen o no cuentan, a
    decidir en `/speckit.clarify`.
  - Solo se piden las ubicaciones con coordenadas, con el mismo hook y la misma caché de la
    iteración 2: abrir después la ubicación no repite la petición. Sin sondeo, sin repetir la
    petición al recuperar el foco y con concurrencia limitada.
  - Un error o la falta de conexión no muestra ningún aviso de error: simplemente no hay insignia.
  - Texto accesible (la insignia no es solo un número ni un color). CI en verde.
- **Dependencias**: 4. Desde el 2026-12-28 va antes que la 7, porque lo primero es que el aviso llegue.
- **Riesgos y decisión previa**:
  - No hay endpoint agregado: hay que pedir el panorama de cada ubicación del usuario, la lista
    de ubicaciones está paginada y la primera lectura de cada zona es lenta. Con muchas
    ubicaciones, el coste al arrancar la app puede ser alto.
  - Decidir antes de `/speckit.specify`: (a) pedirlas una a una, de forma diferida y con
    concurrencia limitada, o (b) proponer al backend un endpoint que resuma la atención de todas
    las ubicaciones. Recomendación: empezar con (a) y enviar (b) como propuesta, sin inventar su
    forma en el front.
- **Prompt para /speckit.specify**:
  ```
  La perspectiva de plagas y enfermedades se calcula por ubicación y marca cada entrada con un
  nivel de atención (ahora, pronto, vigilar, nada) y los cultivos del usuario a los que afecta.
  Hoy el usuario solo la ve si entra en cada ubicación. No existe un endpoint que junte todas las
  ubicaciones, así que hay que pedir la perspectiva de cada ubicación con coordenadas. Por qué:
  un aviso solo sirve si llega sin que el usuario tenga que ir a buscarlo. Resultado esperado:
  una insignia en la navegación y un banner en el inicio aparecen cuando alguna ubicación tiene
  plagas o enfermedades que requieren atención ahora o pronto sobre sus cultivos, con un texto
  accesible y un enlace a la vista de sus cultivos amenazados en cada ubicación. Los datos se
  piden sin bloquear la app, se reutilizan al abrir la ubicación y nunca generan un error
  visible; si no se pueden obtener, no hay aviso.
  ```

## Iteración 9: Avisos de atención en el plano (propuesta)

- **Estado (2026-12-02)**: propuesta del front, no pedida por el backend.
- **Valor entregado**: sin cambiar de pestaña, el usuario ve en el plano qué bancales y cultivos
  tienen algo que vigilar ahora o pronto.
- **Definition of Done**:
  - Una capa del plano que se puede activar y desactivar marca los cultivos y bancales con el
    nivel de atención más alto de sus entradas (solo `now` y `soon`), con icono y texto
    accesible.
  - Tocar o hacer clic en la marca abre un resumen con las entradas y un enlace a la vista
    filtrada (iteración 4).
  - La perspectiva no se recalcula ni se pide al abrir el plano. Se reutiliza si ya está en
    caché y, si no, se pide al activar la capa. No hay ninguna petición al arrastrar.
  - CI en verde.
- **Dependencias**: 4.
- **Riesgos**: se puede saturar el plano junto a las líneas de asociación, y la perspectiva es
  lenta en frío, por eso se pide solo bajo demanda.

---

# Roadmap del objetivo: Cuaderno de cultivo

> **Estado a 2026-12-25**: las iteraciones 1 (specs 083 y 084) y 4 (spec 089) están hechas, sin
> publicar. La copia de `contracts/openapi.yaml` es la de `agro-back` `5f6e6958`. En `agro-back` los
> endpoints están en `develop`, sin release todavía. No se publica antes que `agro-back` 2.2.0.
> Responde a la petición de la spec 063: registrar cosechas repetidas con fecha y cantidad.

| It. | Título                                        | Estado              | Evidencia / estado actual                                                           |
| --- | --------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------- |
| 1   | Anotar, consultar y borrar labores            | Hecha, sin publicar | Specs 083 y 084, en `develop`. Sale en la 1.3.0, después de publicar el back 2.2.0. |
| 2   | El cuaderno en el plano                       | Propuesta           | Depende de la 1. No la pide el backend: es una propuesta del front.                 |
| 3   | De la agenda al cuaderno                      | Pendiente           | Redefinida el 2026-12-28. Espera a las iteraciones 80b y 80c de `agro-back`.        |
| 4   | Nombres antiguos en el cuaderno               | Hecha, sin publicar | Spec 089. No se publica antes que `agro-back` 2.2.0.                                |
| 5   | Kilos y totales de cosecha                    | Pendiente           | Espera a la iteración 72e de `agro-back`.                                           |
| 6   | Recordatorios que se repiten                  | Pendiente           | Espera a la iteración 80d de `agro-back`.                                           |
| 7   | Atajos de teclado en el Diario                | Propuesta           | Pedida el 2026-12-29, sin fecha.                                                    |
| 8   | Las mismas opciones al anotar y al planificar | Hecha, sin publicar | Spec 099, en `develop`. Una labor puede llevar un cultivo entero.                   |
| 9   | Más tipos de labor y de recordatorio          | Hecha, sin publicar | Spec 102, en tres partes. No se publica antes que `agro-back` 2.4.0.                |
| 10  | Buscar labores por fechas                     | Hecha, sin publicar | Spec 098. Filtro por primer día, último día o ambos, reseteo de cursor y URL.       |

## Objetivo final

Quien cultiva deja constancia de lo que hace en el huerto (regar, abonar, podar, cosechar, tratar)
y puede consultarlo después por bancal, por cultivo o por tipo de labor. Anotar una labor cuesta
poco y el historial es fiable: cuenta lo que pasó y no cambia solo.

**Reglas del contrato** (obligatorias en todas las iteraciones de este bloque):

- Una entrada no se edita. Para corregirla, se borra y se vuelve a anotar. El borrado es definitivo
  y no lleva `If-Match`.
- Una cosecha no retira el cultivo ni cambia su estado, y un trasplante anotado no lo mueve.
- Anotar una labor puede completar su recordatorio y programar el siguiente riego. Lo hace el servidor,
  unos segundos después.
- Las cantidades son opcionales. Sin cantidad se muestra «sin cantidad», nunca 0, y un total de
  agua o de cosecha solo suma las entradas que la traen.
- `date` es una fecha de calendario: se propone el día local con `todayCalendarDate` y nunca se
  parsea con `new Date('YYYY-MM-DD')`.

**Fuera de alcance**: editar entradas, estadísticas de consumo de agua, fotos y
el análisis de suelo (iteración 73 de `agro-back`).

**Mapa de dependencias**: 2 → 1 · 3 → 8 y backend · 4 → 1 y backend 2.2.0 · 8 → backend ·
9 → 8 y backend · 10 → 1 y backend.

---

## Iteración 1: Anotar, consultar y borrar labores

- **Estado (2026-12-25)**: hecha y en `develop` (specs 083 y 084), sin publicar.
  La publicación espera a que `agro-back` despliegue los endpoints de
  `/api/v1/cultivation-log-entries` y `/api/v1/plant-instances/history` (2.2.0). El contrato ya
  documenta la regla de encaje entre anomalía y objetivo (FR-042), que coincide con la tabla de
  `anomalyTargetFit.ts`.
- **Valor entregado**: el usuario anota las labores de sus bancales y cultivos, también varias
  cosechas del mismo cultivo con su fecha y sus gramos, y consulta el historial.
- **Acceso (spec 084)**: el cuaderno se abre desde el Diario (`/journal`), junto a la agenda, en
  dos columnas desde 768 px o en la pestaña «Cuaderno» por debajo. `/cultivation-log` redirige
  al Diario conservando sus filtros.
- **Definition of Done**:
  - Tipos en `src/types/CultivationLog/` fieles al contrato, con la entrada y la petición
    discriminadas por `type`: `watering`, `fertilization`, `pruning`, `harvest`, `treatment`,
    `transplant` y `recovery`. Un `type` desconocido se muestra como «no disponible» sin romper
    la lista.
  - Un servicio con listar, anotar y borrar. La lista arma `filter[type]`, `filter[scope]`,
    `filter[bedId]`, `filter[plantInstanceId]`, `sort[date]`, `pagination[limit]` y
    `pagination[cursor]`, con tests de URL exacta. Las fixtures de los 7 tipos se validan contra
    el contrato.
  - Nueva ruta en la navegación principal. Las entradas se agrupan por día, de la más reciente a
    la más antigua, con «Cargar más» mientras llegue `nextCursor`. No se muestran totales, porque
    el servidor no los da. Los filtros por tipo, bancal y cultivo se conservan en la URL.
  - Cada entrada muestra la labor, el bancal, el cultivo o la especie, el día, los detalles y las
    notas. Las de un bancal borrado o un cultivo retirado se siguen viendo.
  - Formulario para anotar: ámbito bancal o cultivo, tipo, día (hoy por defecto, nunca futuro),
    notas (máximo 1000 caracteres) y los detalles de cada tipo:
    - Riego: litros, opcional.
    - Abonado: producto y método obligatorios; cantidad y concentración opcionales.
    - Poda: clase e intensidad opcionales. En un bancal admite una especie.
    - Cosecha: gramos, opcional. En un bancal la especie es obligatoria; en un cultivo no se envía.
    - Tratamiento: objetivo y producto obligatorios; cantidad, concentración y anomalía opcionales.
      La anomalía tiene que encajar con el objetivo: una plaga con `pest` y una enfermedad con
      `fungus` o `disease`.
    - Recuperación: anomalía obligatoria.
  - El producto es un insumo del catálogo o un nombre libre (máximo 120 caracteres), nunca los dos.
  - El formulario no ofrece el trasplante: el servidor solo lo acepta si coincide con un movimiento
    ya registrado del cultivo, y el front todavía no mueve cultivos entre bancales. Las entradas de
    trasplante sí se muestran.
  - Borrar pide confirmación y explica que es definitivo.
  - Los errores 400, 404 y 409 se explican con mensajes comprensibles y el formulario conserva los
    datos. El `id` se genera en el cliente y se reutiliza al reintentar, para no duplicar la labor.
  - El texto de «Tus datos» en Ajustes menciona el cuaderno, los lotes de semillas y los
    invernaderos, que también van en la copia.
  - Textos con `t()`, sin scroll horizontal a 320 px, accesible con teclado y lector de pantalla.
    CI en verde, con la ruta en carga diferida para no gastar el presupuesto de JS inicial.
- **Dependencias**: ninguna en el front. Se apoya en la agenda (spec 071): agrupación por día,
  «Cargar más» con `useInfiniteQuery` y resolución de nombres de bancales y cultivos.
- **Riesgos y decisiones para `/speckit.clarify`**:
  - Una entrada solo trae ids y slugs. Los nombres se resuelven con los bancales, las plantas, los
    insumos y las anomalías, sin una petición por fila. `useReminderGardenLookup` solo conoce los
    cultivos activos: falta decidir de dónde sale el nombre de uno retirado.
  - Un cultivo retirado admite labores de los días que estuvo en un bancal. Decidir si el selector
    los ofrece desde el principio.
  - El cursor solo vale para el sentido de orden con el que se pidió. Al cambiar el orden o los
    filtros, la lista empieza de nuevo.
  - Un reintento tras perder la respuesta puede recibir 409 porque la labor ya se guardó. Hay que
    comprobarlo con `GET /{id}` antes de mostrar un error.
- **Prompt para /speckit.specify**:
  ```
  El backend publica el cuaderno de cultivo (/api/v1/cultivation-log-entries): las labores que el
  usuario hizo un día en un bancal entero o en un cultivo (riego, abonado, poda, cosecha,
  tratamiento, trasplante y recuperación), con sus detalles y unas notas. agro-front no lo usa en
  ningún sitio. Por qué: hoy el usuario solo puede marcar la cosecha final de un cultivo; no puede
  apuntar que ha cosechado 800 g de judías tres veces, ni recordar cuándo abonó o qué producto usó.
  Resultado esperado: un cuaderno accesible desde la navegación, ordenado por día del más reciente
  al más antiguo y filtrable por tipo de labor, bancal y cultivo, donde el usuario anota labores de
  hoy o de días pasados y borra las equivocadas. Una entrada no se edita: se borra y se vuelve a
  anotar. Las cantidades son opcionales y su ausencia nunca se muestra como cero. Anotar una labor
  no cambia el cultivo ni los recordatorios, y la interfaz no da a entender lo contrario. El
  trasplante se muestra, pero no se puede anotar desde el formulario. Las labores de bancales
  borrados y cultivos retirados se siguen viendo. Los errores se explican con mensajes claros y sin
  perder lo escrito. Todo conforme a contracts/openapi.yaml.
  ```

## Iteración 2: El cuaderno en el plano

- **Estado (2026-12-20)**: propuesta del front, no pedida por el backend.
- **Valor entregado**: sin salir del plano, el usuario ve qué se ha hecho en un bancal o en un
  cultivo y anota una labor sobre lo que tiene seleccionado.
- **Definition of Done**:
  - Con un bancal o un único cultivo seleccionado, la barra de acciones ofrece «Anotar labor». Abre
    el formulario de la iteración 1 con el ámbito y el bancal o el cultivo ya rellenos.
  - Desde la misma selección se ven sus últimas labores y un enlace al cuaderno filtrado.
  - Las labores se piden al abrirlas, nunca al entrar en el plano: `layoutRequestBudget.test.tsx`
    no cambia.
  - Un cultivo o un bancal sin guardar no ofrece la acción. Anotar una labor no toca los cambios
    pendientes del plano ni su historial de deshacer.
  - Accesible con teclado y lector de pantalla, también en móvil. CI en verde.
- **Dependencias**: 1.
- **Riesgos**:
  - La barra de acciones tiene poco espacio en móvil.
  - Una entrada nombra un solo cultivo. Anotar la misma labor en varios cultivos serían varias
    peticiones no atómicas, así que la selección múltiple queda fuera.
- **Prompt para /speckit.specify**:
  ```
  El cuaderno de cultivo permite anotar y consultar las labores del huerto en su propia página,
  pero quien trabaja en el plano de una ubicación tiene que salir de él y volver a buscar el bancal
  o el cultivo. Por qué: el plano es donde el usuario reconoce cada planta, y anotar una labor
  tiene que costar segundos. Resultado esperado: al seleccionar un bancal o un único cultivo ya
  guardado, el usuario puede anotar una labor con el bancal o el cultivo ya rellenos, ver sus
  últimas labores y abrir el cuaderno filtrado. Las labores se piden solo al abrirlas, sin añadir
  peticiones a la entrada en el plano, y anotar no afecta a los cambios sin guardar ni a deshacer.
  Funciona igual en móvil y con teclado.
  ```

## Iteración 3: De la agenda al cuaderno

- **Estado (2026-12-28)**: pendiente. Redefinida ese día: antes solo se podía anotar una labor desde un recordatorio.
- **Valor entregado**: se dice una sola vez que la labor está hecha.
- **Definition of Done**:
  - «Completar» significa «lo he hecho»: siempre anota la labor. «Descartar» no anota nada.
  - Riego y poda se completan con un toque, con el día de hoy. Sale un aviso con «Deshacer» y «Añadir
    detalles» (día, litros, notas). También en los atrasados.
  - La cosecha pregunta los kilos, que son opcionales, y la especie si es de un bancal entero. Abonado y
    tratamiento preguntan el producto.
  - Un recordatorio de «trasplantar» lleva al plano, porque la labor la anota el propio trasplante.
  - La labor nombra lo mismo que el recordatorio: «Riego · 14 espinacas» es una sola entrada.
  - Reabrir borra la labor que se anotó sola y el siguiente recordatorio que creó. Si la labor tiene
    notas o cantidades, se avisa antes.
  - Al borrar una labor que completó un recordatorio, se pregunta si este vuelve a pendiente.
  - La agenda y el cuaderno se vuelven a pedir después de cada cambio, también cuando el servidor tarda
    unos segundos.
  - CI en verde.
- **Dependencias**: 8, y las iteraciones 80b y 80c de `agro-back`.
- **Riesgos**:
  - Anotar parte de un grupo sigue sin completar su recordatorio. Es la regla del back y se mantiene.
  - Al anotar una labor a mano, el cierre es asíncrono: el recordatorio puede seguir pendiente unos
    segundos.
  - Un tratamiento que nombra una anomalía solo se completa solo con una labor que nombre la misma.
  - Los recordatorios de `rotation` se cierran sin anotar nada, porque el cuaderno no tiene esa labor.
  - El texto de `anomalyRecovered` habla de un cultivo, pero la recuperación puede ser del bancal.
- **Prompt para /speckit.specify**:
  ```
  Al completar un recordatorio se anota siempre su labor en el cuaderno. Por qué: hoy hay que apuntar lo mismo dos veces, y completar un riego no programa el siguiente. Riego y poda, con un toque y opción de deshacer; cosecha pregunta kilos; abonado y tratamiento, el producto. Reabrir borra la labor que se anotó sola, y al borrar una labor se pregunta si su recordatorio vuelve a pendiente.
  ```

## Iteración 4: Nombres antiguos en el cuaderno

- **Estado (2026-12-25)**: hecha, sin publicar (spec 089).
- **Valor entregado**: una labor antigua sigue diciendo dónde se hizo, aunque el bancal ya no exista.
- **Situación de partida**: el cuaderno buscaba el nombre entre los bancales actuales. Si se borraba
  «Bancal norte», sus labores pasaban a decir «bancal no disponible». Cada entrada trae, opcionales,
  `bedName`, `locationId`, `locationName`, `originBedName` y `cropsSnapshot` (`plantInstanceId` y
  `plantId`), tal como eran al anotarla.
- **Definition of Done**:
  - Una labor de un bancal borrado muestra el nombre guardado, y un trasplante, el del bancal de
    origen.
  - Si no se encuentra el cultivo, `cropsSnapshot` sirve para decir al menos la especie.
  - Sin nombre guardado se mantiene «bancal no disponible».
  - Tipos y fixtures fieles al contrato. CI en verde.
- **Dependencias**: 1 y `agro-back` 2.2.0 publicado.
- **Decidido**: si el bancal existe pero se ha renombrado, la labor muestra los dos nombres:
  «Bancal norte (ahora «Bancal de tomates»)».

---

## Iteración 5: Kilos y totales de cosecha

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: se sabe cuánto da cada planta, bancal, especie y variedad.
- **Definition of Done**:
  - La cosecha se escribe en kilos o en gramos, y se muestra en la unidad que se lea mejor. Se guarda en
    gramos.
  - Por defecto se anota por bancal y especie. Desde una planta del plano se anota a esa planta (con la
    iteración 2).
  - Al anotarla hay una casilla «Ya no da más: retirar del bancal», siempre sin marcar. La app no la
    retira nunca sola: lechugas y espinacas se cortan varias veces.
  - Al abrir una planta o un bancal se ve su total.
  - Una pantalla de cosechas muestra los totales por año y especie, por variedad o sobre, y los kilos por
    metro cuadrado, y permite comparar con el año anterior.
  - Las cosechas sin peso se cuentan aparte, nunca como 0. Lo que no se sabe de qué variedad es se
    muestra como «sin especificar».
  - CI en verde.
- **Dependencias**: 1, 2 y la iteración 72e de `agro-back`.
- **Riesgos**:
  - Anotar y retirar son dos peticiones. Si falla la segunda, la cosecha queda anotada y se explica.
- **Prompt para /speckit.specify**:
  ```
  El cuaderno guarda los gramos de cada cosecha, pero no se ven totales y el campo es poco visible. Resultado esperado: anotar en kilos o gramos, por bancal y especie o por planta, y ver cuánto lleva cada planta, bancal, especie y variedad, por año y por metro cuadrado. La app nunca retira la planta por su cuenta.
  ```

## Iteración 6: Recordatorios que se repiten

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: abonar cada 15 días o podar cada año se planifica una vez.
- **Definition of Done**:
  - Al crear o editar un recordatorio se elige si se repite, cada cuántos días, semanas, meses o años.
  - La app propone la repetición con los datos de la ficha en riego y poda. Se puede cambiar o quitar. En
    abonado se elige a mano, porque el catálogo no tiene ese dato.
  - La tarjeta dice que se repite y cuándo toca el siguiente. Se puede parar.
  - CI en verde.
- **Dependencias**: 3 y la iteración 80d de `agro-back`.
- **Prompt para /speckit.specify**:
  ```
  Solo el riego programa el siguiente recordatorio. Resultado esperado: cualquier recordatorio se puede repetir cada cierto tiempo, con una propuesta de la app según la ficha de la planta en riego y poda, que se puede cambiar.
  ```

## Iteración 7 (propuesta): Atajos de teclado en el Diario

- **Estado (2026-12-29)**: pendiente, sin fecha. La pidió el propietario al probar el Diario con teclado.
- **Valor entregado**: anotar una labor o crear un recordatorio sin buscar el botón. Hoy se puede hacer
  todo con `Tab` y las flechas, pero ninguna tecla lleva directa a una acción ni se ve en pantalla.
- **Definition of Done**:
  - `1` y `2` llevan al Cuaderno y a la Agenda: cambian de pestaña, o ponen el foco en su columna cuando
    se ven las dos.
  - `L` abre «Anotar labor» y `C` abre «Nuevo recordatorio», la misma tecla que en el plano.
  - Con ratón, cada botón y cada pestaña muestran su tecla, como en el plano. En táctil no se muestran.
  - No hacen nada mientras se escribe, con un selector enfocado ni con un diálogo abierto.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**:
  - Una letra suelta puede chocar con el dictado por voz y con el lector de pantalla (WCAG 2.1.4). La
    especificación decide si se pueden desactivar, también los del plano.
- **Prompt para /speckit.specify**:
  ```
  El Diario se maneja con teclado, pero sin atajos, y nada en pantalla dice cómo cambiar de pestaña. Resultado esperado: una tecla para ir al Cuaderno, otra para la Agenda, otra para anotar una labor y otra para crear un recordatorio, visibles en sus botones como en el plano, y sin efecto mientras se escribe o hay un diálogo abierto.
  ```

## Iteración 8: Las mismas opciones al anotar y al planificar

- **Estado (2026-12-30)**: hecha, en `develop`, sin publicar (spec 099). La pidió el propietario al comparar los dos
  formularios.
- **Valor entregado**: quitar los chupones de todos los tomates se anota una vez, y se elige igual que al
  planificarlo.
- **Situación de partida**: «Nuevo recordatorio» pregunta «¿Para qué es?» y ofrece todo el bancal, un
  cultivo o una planta. «Anotar labor» pregunta «¿Dónde?» y ofrece todo el bancal o «Un cultivo», que en
  realidad es una sola planta. Un cultivo entero solo se puede anotar en poda y cosecha, con «Todo el
  bancal» y «Especie». En riego, abonado, tratamiento y recuperación hay que ir planta a planta.
- **Definition of Done**:
  - Los dos formularios hacen la misma pregunta, con las mismas tres opciones y el mismo significado:
    todo el bancal, un cultivo (todas sus plantas en ese bancal) y una planta.
  - Comparten el componente que elige bancal, cultivo y planta.
  - Una labor de un cultivo entero es una sola tarjeta, «Poda · Tomate · 14 plantas», y sale al filtrar
    por cualquiera de ellas.
  - Las labores anotadas antes se leen igual que hoy.
  - CI en verde.
- **A decidir en clarify**: si «Especie» sigue en las labores de todo el bancal, según lo que decida el
  back.
- **Dependencias**: 1 y la iteración 72d de `agro-back`, que se publica antes.
- **Prompt para /speckit.specify**:
  ```
  La agenda permite planificar para todo el bancal, un cultivo o una planta, pero el cuaderno solo anota todo el bancal o una planta, y a esta la llama «Un cultivo». Por qué: confunde, y tratar solo los tomates de un bancal obliga a anotarlos uno a uno. Resultado esperado: la misma pregunta y las mismas tres opciones en los dos formularios, y una sola labor para un cultivo entero.
  ```

## Iteración 9: Más tipos de labor y de recordatorio

- **Estado (2026-12-31)**: hecha, sin publicar (spec 102), en tres partes. La 72f de `agro-back` está en `develop`.
  - Parte 1, hecha: los tipos de labor nuevos en el Cuaderno y en la Agenda.
  - Parte 2, hecha: la pregunta «¿De dónde viene?» al colocar un cultivo y en sus datos, y el aviso al borrar
    un trasplante o un repicado de varias plantas.
  - Parte 3, hecha: retirar con «Sobraba (aclareo)» y su día, el origen en las copias y los cultivos previstos
    en el plano. El cosechado pasa a verde.
  - Ampliación (2027-01-01): hecha, sin publicar (spec 110), para la 1.5.0. Necesita antes la 2.4.0 de
    `agro-back`. Los plantones comprados salen en el cuaderno como «Trasplante desde vivero», con su vivero,
    su filtro y su aviso de borrado. El vivero se escribe al colocar y en los datos del cultivo. «Ya lo he
    plantado» anota los plantones previstos cuando llega su día y los puestos antes de esta versión. La
    política de privacidad explica quién ve el vivero.
- **Valor entregado**: se planifican y se anotan todas las tareas habituales del huerto.
- **Definition of Done**:
  - Se pueden planificar y anotar deshierbe, acolchado, entutorado y preparar la tierra. Esta última dice
    cómo se hizo: cavar, pasar el rotovátor o airear con horca, para quien no labra.
  - Aclareo, repicado y siembra se pueden planificar. En el cuaderno se anotan solos al quitar las plantas
    sobrantes, al moverlas o al crear el cultivo, para no escribirlos dos veces.
  - Cada tipo tiene su nombre, su icono y su filtro, los mismos en el Cuaderno y en la Agenda.
  - «Recuperación» se explica en el formulario: la planta o el bancal ha superado una plaga o enfermedad,
    y sus tratamientos pendientes se descartan.
  - Un tipo que la app no conoce no rompe la lista.
  - CI en verde.
- **Añadido en la spec 102**:
  - Al colocar un cultivo y en sus datos, una sola pregunta, «¿De dónde viene?», decide si se anota la siembra.
  - «Retirar» admite «Sobraba (aclareo)» con su día.
  - Los cultivos con día futuro se ven distintos en el plano. El estado «planificado» completo queda para la
    iteración 5 de [Vida de cada cultivo](#roadmap-del-objetivo-vida-de-cada-cultivo).
- **Más adelante**: proteger (manta térmica, malla) y revisar plagas.
- **Dependencias**: 8 y la iteración 72f de `agro-back`, que se publica antes.
- **Riesgos**: con tantos tipos, el desplegable se hace largo. La especificación decide si se agrupan.
- **Prompt para /speckit.specify**:
  ```
  Faltan tareas habituales del huerto: deshierbe, aclareo, repicado, siembra, acolchado, entutorado y preparar la tierra. Resultado esperado: se pueden planificar y anotar con los mismos nombres e iconos en la agenda y en el cuaderno, y lo que la app ya sabe (una siembra, un aclareo, un repicado) se anota solo. «Recuperación» explica qué significa.
  ```

## Iteración 10: Buscar labores por fechas

- **Estado (2026-12-29)**: hecha, sin publicar (spec 098). La pidió el propietario al usar el Diario.
- **Valor entregado**: «¿qué hice la semana pasada?» se responde sin recorrer toda la lista.
- **Definition of Done**:
  - El Cuaderno tiene «Desde» y «Hasta», como la Agenda y con el mismo componente.
  - Un atajo, «Últimos 7 días», rellena las dos fechas.
  - Las fechas van en la dirección, se combinan con los demás filtros y se quitan con «Quitar filtros».
  - Un rango al revés se explica y no se pide.
  - CI en verde.
- **Dependencias**: 1 y la iteración 72g de `agro-back`, que se publica antes. Filtrar solo en la app daría
  resultados incompletos, porque la lista se carga por tramos.
- **Prompt para /speckit.specify**:
  ```
  La agenda se filtra por fechas y el cuaderno no, así que para ver lo que se hizo la semana pasada hay que recorrer la lista. Resultado esperado: «Desde» y «Hasta» en el cuaderno, con un atajo para los últimos 7 días, combinables con los demás filtros.
  ```

---

# Roadmap del objetivo: Vida de cada cultivo

> **Estado a 2026-12-26**: iteración 1 hecha, sin publicar. El back lo tiene todo publicado desde la 2.1.0.

| It. | Título                     | Estado              | Evidencia / estado actual                                                                                              |
| --- | -------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | Fechas y datos del cultivo | Hecha, sin publicar | Spec 090. Se elige el día al sembrar y se corrigen día, plantón de vivero, lote, variedad y notas (`CropDetailsCard`). |
| 2   | Germinación                | Pendiente           | Solo existe el motivo de retirada «No germinó». Mejor con la 52c de `agro-back`.                                       |
| 3   | Progreso por temperatura   | Pendiente           | Sin `include=thermalProgress`. El perfil térmico solo se ve y se edita en la ficha de planta.                          |
| 4   | Historial de trasplantes   | Pendiente           | `transplants` está en el tipo, pero no se muestra.                                                                     |
| 5   | Cultivos planificados      | Propuesta           | Pedida el 2026-12-30. Necesita una iteración nueva en `agro-back`.                                                     |

## Objetivo final

Cada cultivo del plano cuenta su historia real: cuándo se sembró, de qué variedad es, cuándo brotó,
por qué bancales ha pasado y cuánto le falta para cosecharse.

**Mapa de dependencias**: 2 → 1 · 3 → 1 · 4 es independiente · 5 → iteración 9 del Cuaderno de cultivo.

---

## Iteración 1: Fechas y datos del cultivo

- **Estado (2026-12-26)**: hecha, sin publicar (spec 090). Se elige el día al sembrar y se corrigen
  el día, el lote, la variedad y las notas de uno o varios cultivos ya colocados. También se marcan
  como plantón de vivero.
- **Valor entregado**: quien sembró hace tres semanas puede decirlo, y anotar la variedad o una nota.
- **Situación de partida**: todo lo que se colocaba en el plano se guardaba como sembrado hoy y no se
  podía corregir. El tipo `UpdatePlantInstance` del front no tenía `sownAt`, `boughtSeedling` ni
  `seedLotId`, que el contrato sí admite, y ninguna pantalla editaba `variety` ni `notes`.
- **Definition of Done**:
  - Al sembrar se propone hoy, pero se puede elegir otro día.
  - En uno o varios cultivos guardados se corrigen el día de siembra, el lote, la variedad (máximo
    100 caracteres) y las notas (máximo 1000).
  - Un cultivo se puede marcar como plantón de vivero (`boughtSeedling`), con el día en que se plantó
    y si la fecha de siembra es estimada. Un plantón no admite lote de semillas.
  - Los rechazos por fechas se explican: la siembra no puede ser posterior al primer trasplante, al
    día en que se plantó ni al día en que brotó.
  - Los cambios siguen el guardado del plano (`PATCH /api/v1/plant-instances/batch`) y se deshacen
    igual que los demás. CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: la barra de acciones del plano tiene poco sitio en móvil. Hay que enseñar el recorrido
  antes de implementar y reutilizar las herramientas que ya existen.

## Iteración 2: Germinación

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: se sabe qué semillas brotaron y si un sobre merece la pena: «este lote germina
  al 80 %».
- **Definition of Done**:
  - Al tocar un golpe o un alveolo se anota cuántas semillas han brotado y qué día. Se puede repetir:
    dos el día 4 y otra el día 6.
  - Con varios golpes elegidos se puede decir «han brotado todas» de una vez.
  - El día se corrige o se borra, y nunca es anterior a la siembra.
  - La página de semillas muestra el porcentaje de cada lote, y el semillero, el suyo: sembradas,
    brotadas, no germinadas y pendientes.
  - Las semillas que superan los días de germinación de su ficha se señalan para decidir. No se dan por
    perdidas solas.
  - Una ayuda corta explica el cálculo: brotadas entre brotadas y no germinadas. Sin datos se dice, nunca
    se muestra 0 %.
  - Ninguna cifra se calcula restando las otras.
  - CI en verde.
- **Dependencias**: 1 y la iteración 52c de `agro-back`, que cuenta como brotadas las trasplantadas.
- **Riesgos**:
  - El porcentaje se pide lote a lote. Hay que decidir si va en la lista o solo al abrir el lote.
- **Prompt para /speckit.specify**:
  ```
  La app no deja anotar que una semilla ha brotado ni muestra el porcentaje de germinación. Resultado esperado: anotar por golpe cuántas brotan, varias veces y en días distintos, ver el porcentaje de cada sobre y de cada semillero con una explicación sencilla, y recibir un aviso de las que se retrasan.
  ```

## Iteración 3: Progreso por temperatura

- **Estado (2026-12-25)**: pendiente.
- **Valor entregado**: el cultivo dice cuánto lleva y cuándo llegará su siguiente etapa, según el
  tiempo que ha hecho de verdad en su ubicación.
- **Definition of Done**:
  - Al abrir un cultivo se pide `GET /api/v1/plant-instances/{id}?include=thermalProgress`, nunca al
    entrar en el plano: `layoutRequestBudget.test.tsx` no cambia.
  - Cada etapa muestra si está esperando al trasplante, contando (porcentaje y previsión) o
    alcanzada (día).
  - La previsión distingue la del pronóstico, el rango habitual y la que no se puede calcular.
  - Si no hay datos, se explica por qué: cosechado, muerto, planta sin perfil térmico, bancal de
    interior o ubicación sin coordenadas. Un motivo desconocido se trata como «no disponible».
  - Se avisa de que en invernadero o con plantones de vivero el cálculo se queda corto.
  - CI en verde.
- **Dependencias**: 1. Con una fecha de siembra falsa, el progreso también sería falso.
- **Riesgos**: solo tienen perfil térmico las plantas del catálogo que lo han recibido.

## Iteración 4: Historial de trasplantes

- **Estado (2026-12-25)**: pendiente.
- **Valor entregado**: se ve por qué bancales ha pasado un cultivo y qué día se movió.
- **Definition of Done**: al abrir un cultivo se listan sus traslados (`transplants`), del más antiguo
  al más reciente, con el día, el origen y el destino. Un bancal borrado no rompe la lista. CI en
  verde.
- **Dependencias**: ninguna. Conviene hacerla con la 3, porque comparten pantalla.

## Iteración 5: Cultivos planificados

- **Estado (2026-12-30)**: propuesta del propietario, sin fecha. Es una función de los dos repositorios.
- **Valor entregado**: la app distingue lo que se piensa sembrar de lo que ya está en la tierra.
- **Situación de partida**: un cultivo con día futuro se guarda como cualquier otro. Desde la
  iteración 9 del Cuaderno, el plano lo pinta en azul y dice «Prevista para el …», pero al llegar el día la app
  lo da por hecho.
- **Definition of Done**:
  - Un cultivo se guarda como planificado y no cuenta como plantado hasta que alguien lo confirma.
  - Hay una lista de cultivos previstos, con el día y el bancal.
  - Al llegar el día, la app pregunta «¿Lo has hecho?». Se puede confirmar, cambiar el día o descartar.
  - Confirmar una siembra la anota en el cuaderno con el día real.
  - CI en verde.
- **Propuesta (2027-01-01), sin fecha**: marcar en el plano los plantones por confirmar. Desde la spec 110, «Ya
  lo he plantado» solo se ve al seleccionarlos.
- **Dependencias**: la iteración 9 del Cuaderno de cultivo y una iteración nueva de `agro-back`, que guarda
  el estado y se publica antes.
- **Riesgos**: hay que decidir si un cultivo planificado ocupa sitio en el bancal y qué pasa con los
  cultivos que ya tienen día futuro.
- **Prompt para /speckit.specify**:
  ```
  Quien planea la temporada coloca en enero los guisantes de marzo, y la app los da por sembrados cuando llega el día aunque no se haya hecho. Resultado esperado: un cultivo planificado se distingue de uno real, hay una lista de previstos y, al llegar el día, la app pregunta «¿Lo has hecho?» para confirmar, cambiar el día o descartar. Al confirmar una siembra se anota en el cuaderno.
  ```

---

# Roadmap del objetivo: Semilleros y siembra por golpes

> **Estado a 2026-12-28**: pendiente. Requisitos acordados con el propietario ese día.

## Objetivo final

Sembrar en la app se parece a sembrar de verdad: por alveolos en una bandeja y por golpes en el bancal.

**Fuera de alcance**: la siembra en línea o a voleo (propuesta 52d de `agro-back`).

---

## Iteración 1: Bandejas de alveolos

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: un semillero de alveolos se crea y se siembra por alveolos.
- **Definition of Done**:
  - Al crear un semillero se elige entre «Bandeja de alveolos» y «Semillero libre». Los que ya existen son
    libres.
  - La bandeja se crea con un modelo habitual o con filas y columnas a medida. Las medidas en centímetros
    vienen propuestas y se pueden cambiar.
  - Con la planta, las semillas por alveolo, el lote y el día elegidos, se siembra tocando alveolos,
    una fila o una columna, arrastrando sobre varios o llenando los vacíos de toda la bandeja.
  - Cada alveolo muestra si está vacío, qué planta tiene y cuántas semillas.
  - La siembra se deshace como los demás cambios del plano.
  - Todo se puede hacer con teclado, y en el móvil arrastrar no mueve el plano sin querer.
  - CI en verde.
- **Dependencias**: la iteración 74b de `agro-back`.
- **Riesgos**:
  - En el plano, los alveolos son muy pequeños para el dedo. Hay que decidir si la bandeja se abre en una
    vista propia. Conviene enseñar el recorrido antes de implementar.
- **Prompt para /speckit.specify**:
  ```
  El formulario de semillero promete una bandeja de alveolos, pero crea un rectángulo vacío donde hay que pinchar cada posición. Resultado esperado: crear bandejas por modelo o por filas y columnas, y sembrarlas por alveolo, fila, columna, arrastrando o enteras. El semillero libre actual se mantiene.
  ```

## Iteración 2: Golpes en siembra directa

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: en un bancal se siembran varias semillas juntas y se aclaran después.
- **Definition of Done**:
  - Al sembrar en un bancal se elige cuántas semillas lleva cada golpe, con la propuesta de la ficha.
  - El golpe se ve como uno solo, con su número de semillas, y guarda la distancia con lo demás.
  - Se aclara semilla a semilla, con los motivos que ya existen.
  - El plano aplica la misma regla de distancias que el servidor.
  - CI en verde.
- **Dependencias**: la iteración 52b de `agro-back`.
- **Prompt para /speckit.specify**:
  ```
  En siembra directa se ponen varias semillas en un golpe y luego se aclara, pero el plano lo rechaza por la distancia entre plantas. Resultado esperado: sembrar por golpes en cualquier bancal. Las semillas de un golpe no chocan entre sí, y el golpe guarda la distancia normal con las demás plantas.
  ```

---

# Roadmap del objetivo: Compartir ubicaciones

> **Estado a 2026-12-29**: implementada en `develop`, visible y sin publicar. El back lo publicó en la 2.2.0
> (iteración 94). Falta lo que dice «Antes de publicar en producción».

- **Valor entregado**: dos personas cuidan el mismo huerto, cada una con su cuenta.
- **Definition of Done**:
  - Página `/invitations`, a la que enlaza el correo de invitación. Hoy da «página no encontrada».
    Lista las invitaciones recibidas y permite aceptarlas o rechazarlas.
  - La persona dueña invita por correo, ve los correos invitados con su caducidad (7 días), los
    retira, ve quién puede editar y le quita el acceso. Quien edita puede salir de la ubicación.
  - La respuesta al invitar no revela si el correo tiene cuenta: se muestra el aviso del servidor con
    el mismo sentido.
  - Las ubicaciones compartidas se distinguen y dicen de quién son (`permission` y `ownerUsername`).
    Sin `permission`, se entiende que es propia.
  - A quien edita no se le ofrece borrar la ubicación, cambiar los lotes de semillas de la persona
    dueña ni ver su porcentaje de germinación (403).
  - Al sembrar en una ubicación compartida se eligen los lotes de la persona dueña
    (`filter[locationId][eq]` en `/api/v1/seed-lots`).
  - Mover un bancal o trasplantar entre huertos de distinto dueño (`409` con `differentOwner`) se
    explica. Hoy el trasplante diría «Un cultivo ya está cosechado o muerto», que es falso.
  - Límites explicados: 10 editores por ubicación y 10 peticiones de invitación al día (429).
  - `deleted-account-holder` se traduce si se llega a mostrar quién creó o cambió algo.
  - La descripción de «Descargar mis datos» menciona las invitaciones y los accesos.
- **Trabajo en huertos compartidos** (feature 095, implementada): quien edita ve y anota labores, planifica
  recordatorios y consulta las plagas de la ubicación compartida. El Diario marca lo compartido, dice quién
  hizo cada cosa y filtra por huertos propios o compartidos.
- **Después, como función propia**: [Avisos de atención en la app](#iteración-8-avisos-de-atención-en-la-app).
  El aviso general de plagas no forma parte de esta entrega.
- **Dependencias**: `agro-back` 2.2.0 publicado. El trabajo en huertos compartidos necesita su iteración 94b,
  que ya está en su `develop` y sale con la 2.4.0.

### Antes de publicar en producción

`develop` pasa entero a producción en cada release. Retiene toda release de `develop`: ninguna release puede salir hasta que se cumplan todas:

1. `agro-back` 2.4.0 está en producción. El back se publica primero: la app necesita sus datos, y la versión de la app que está hoy en producción funciona con la 2.4.0. Esa versión muestra las labores de entrega como «Labor no disponible».
2. La política de privacidad deja de decir que quien edita no ve el cuaderno ni los recordatorios. Hecho.
3. La política de privacidad explica qué pasa con las labores y los recordatorios hechos en huertos de otras personas. Hecho (2027-01-01).
4. «Descargar mis datos» menciona las labores y los recordatorios hechos en huertos de otras personas. Hecho (2027-01-01).
5. El usuario ha terminado la validación manual de esta entrega.

**Anuncio (decidido el 2027-01-01)**: compartir se anuncia con la 2.4.0 de `agro-back` y la 1.5.0. Antes de publicar, la fecha de la política (1 de enero de 2027) se ajusta si la publicación pasa a otro día.

**Propuesta para `agro-back`, sin fecha**: quien crea su cuenta después de que le inviten no ve esa invitación y hay que repetirla. Al activar la cuenta, debería ver las que sigan vigentes.

### Después de la spec 095 (2026-12-30)

- **Recordatorios que siguen a las plantas trasplantadas** (feature 100, implementada, sin publicar): un `403`
  al completar, descartar, editar o reabrir un recordatorio tiene un texto propio, distinto del de borrar.
- **Aceptar las entregas** (feature 100, implementada, sin publicar): el cuaderno muestra las anotaciones de tipo
  `handover`, la ficha del cultivo dice cuándo llegó y el histórico admite el motivo de fin `handed_over`. Solo la
  persona dueña del huerto puede borrar una anotación de entrega, aunque la hiciera quien edita.
- **Pantallas para entregar bancales y plantas**: aparcadas. Compartir se puede anunciar sin ellas.

### Ver al momento lo que hace la otra persona (propuesta, 2026-12-29)

Hoy hay que recargar para ver lo que otra persona anota o cambia en el huerto compartido.

1. **Al volver a la pestaña** (sin esperar al back): el diario vuelve a pedir la agenda y el cuaderno
   visibles. Hoy `queryClient.ts` tiene `refetchOnWindowFocus: false` para toda la aplicación; se
   activa solo en esas consultas.
2. **Al momento** (espera a la iteración 94g de `agro-back`, sin fecha): el servidor avisa de qué
   huerto ha cambiado y el front vuelve a pedir esos datos. Si se corta la conexión, reconecta y pide
   todo una vez.
   - En el plano con cambios sin guardar no se sustituye nada: se avisa de que hay una versión nueva.
   - Un formulario abierto no pierde lo escrito.

---

# Roadmap del objetivo: Portada y visitantes

> **Estado a 2026-12-28**: pendiente. Requisitos hablados con el propietario ese día. Las cuentas son
> secundarias por ahora, y no se buscan usuarios hasta refinar la app.

| It. | Título                                  | Estado    | Cuándo                               |
| --- | --------------------------------------- | --------- | ------------------------------------ |
| 1   | Portada con sesión                      | Pendiente | Después de los avisos en la app.     |
| 2   | Vídeos tutoriales                       | Pendiente | Después de mejorar la interfaz.      |
| 3   | Portada pública                         | Pendiente | Después de los vídeos y de lo legal. |
| 4   | Páginas que se encuentran               | Pendiente | Después de la 3.                     |
| 5   | Vista previa de los enlaces             | Pendiente | Para la 1.7.0.                       |
| 6   | Compartir una ficha y contador de likes | Hecha     | Spec 104. Para la 1.5.0.             |

## Objetivo final

Quien ya cultiva ve al entrar qué pide hoy su huerto. Quien llega de fuera entiende en segundos qué hace
MiBancal, empezando por su mejor función: avisar de plagas y enfermedades a tiempo de prevenirlas.

**Situación de partida**: la portada es casi un aviso legal, igual con sesión que sin ella. En Search
Console, el 2026-12-28, había 989 páginas indexadas y 411 sin indexar, con 610 impresiones, 2 clics y una
posición media de 33,5 en los primeros días. Google lee las fichas aunque se pinten con JavaScript.

**Mapa de dependencias**: 1 → Avisos de plagas 8 · 3 → 2 · 4 → 3. La 5 y la 6 no dependen de ninguna.

**Cambio pequeño que puede ir ya**: el título de la portada solo dice «MiBancal», y Google la muestra al
buscar bancos. Debe decir qué es, por ejemplo «MiBancal: huerto, siembra y plagas».

---

## Iteración 1: Portada con sesión

- **Estado (2026-12-28)**: pendiente.
- **Valor entregado**: al abrir la app se ve qué pide hoy el huerto.
- **Definition of Done**:
  - Muestra, en este orden, los avisos de plagas y enfermedades, los recordatorios de hoy y los atrasados,
    y el acceso directo a los bancales.
  - Desde ella se completa un recordatorio y se planifica un tratamiento sin buscar la pantalla.
  - Sin avisos ni tareas, lo dice y no deja un hueco. Sin bancales, invita a crear el primero.
  - Si una parte falla, las demás se ven.
  - CI en verde.
- **Dependencias**: iteraciones 7 y 8 de «Avisos de plagas».
- **Prompt para /speckit.specify**:
  ```
  La portada es igual con sesión que sin ella y no dice nada del huerto. Resultado esperado: con sesión, la portada muestra los avisos de plagas y enfermedades, las tareas de hoy y atrasadas y el acceso a los bancales, y permite actuar desde ahí.
  ```

## Iteración 2: Vídeos tutoriales

- **Estado (2026-12-28)**: pendiente. Los graba el propietario cuando la interfaz esté mejorada, porque cada
  cambio de pantalla los deja viejos.
- **Valor entregado**: se aprende a usar la app viendo cómo se hace.
- **Definition of Done**:
  - Vídeos cortos, uno por tarea: crear un bancal, sembrar una bandeja, entender un aviso y planificar el
    tratamiento.
  - Uno de menos de un minuto para la portada, del aviso de plaga al tratamiento.
  - Cada uno se abre también desde la ayuda de su pantalla, tiene subtítulos y no carga nada del proveedor
    hasta que se pulsa.
  - CI en verde.
- **Dependencias**: la mejora de la interfaz.
- **Prompt para /speckit.specify**:
  ```
  La app no explica cómo se usa. Resultado esperado: vídeos cortos por tarea, con subtítulos, en la ayuda de cada pantalla y en la portada, que no cargan nada del proveedor hasta que se pulsan.
  ```

## Iteración 3: Portada pública

- **Estado (2026-12-28)**: pendiente.
- **Valor entregado**: quien llega entiende qué hace MiBancal y lo prueba sin cuenta.
- **Definition of Done**:
  - Lo primero es la predicción de plagas y enfermedades, con el vídeo y un ejemplo marcado como tal. La
    real necesita cuenta y ubicación.
  - Buscador de plantas y acceso al catálogo sin cuenta, y lo que se siembra este mes.
  - Crear una cuenta se ofrece, pero en segundo plano.
  - Las notas actuales sobre imágenes, vídeos y descargo pasan al aviso legal.
  - Mantiene las reglas de «Avisos de plagas»: todo es orientativo y no se promete un diagnóstico.
  - CI en verde.
- **Dependencias**: 2, los textos legales y el acuerdo de datos con Grafana Labs.
- **Prompt para /speckit.specify**:
  ```
  La portada parece un aviso legal y no explica qué es MiBancal. Resultado esperado: una portada pública que enseña primero los avisos de plagas y enfermedades, con un vídeo y un ejemplo, y que deja buscar plantas y ver qué se siembra este mes sin cuenta.
  ```

## Iteración 4: Páginas que se encuentran

- **Estado (2026-12-28)**: pendiente. Antes de especificarla se vuelve a mirar Search Console, también el
  motivo de las páginas sin indexar.
- **Valor entregado**: quien busca una duda del huerto encuentra la respuesta en MiBancal.
- **Definition of Done**:
  - Páginas públicas de qué sembrar cada mes y de qué plantar junto a cada cultivo, con los datos del
    catálogo.
  - Una ficha que no existe responde 404. Hoy responde 200.
  - Datos estructurados donde ayuden, como las migas de pan.
  - CI en verde.
- **Dependencias**: 3.
- **Riesgos**: los meses de siembra son del hemisferio norte, y la página tiene que decirlo.
- **Prompt para /speckit.specify**:
  ```
  Las fichas están en Google, pero salen lejos y no responden a preguntas del huerto. Resultado esperado: páginas de qué sembrar cada mes y qué plantar junto a cada cultivo, y un 404 real para las fichas que no existen.
  ```

## Iteración 5: Vista previa de los enlaces

- **Estado (2026-12-31)**: pendiente, para la 1.7.0. La pidió el propietario al compartir por WhatsApp.
- **Valor entregado**: quien recibe el enlace ve qué ficha es antes de abrirlo.
- **Situación de partida**: Caddy sirve el mismo `index.html` para todas las fichas, así que el mensaje
  enseña el texto general de la app. El build ya lee el catálogo para el mapa del sitio
  (`scripts/sitemap/`).
- **Definition of Done**:
  - Al compartir una planta, una familia, una plaga o un insumo se ven su nombre y su foto. Sin foto, se
    ve la imagen general.
  - CI en verde.
- **Dependencias**: ninguna.
- **Riesgos**: una foto o un nombre cambiados no se ven en la vista previa hasta el siguiente despliegue.
- **Prompt para /speckit.specify**:
  ```
  Al compartir una ficha por WhatsApp se ve el texto general de MiBancal, porque el servidor envía el mismo index.html para todas. Resultado esperado: la vista previa del enlace muestra el nombre y la foto de esa planta, familia, plaga o insumo. El build ya lee el catálogo para el mapa del sitio.
  ```

## Iteración 6: Compartir una ficha y contador de likes

- **Estado (2026-12-31)**: hecha en la spec 104, para la 1.5.0. La pidió el propietario al usar el catálogo.
- **Valor entregado**: una ficha se manda con una pulsación, y el número de likes es el correcto sin recargar.
- **Definition of Done**:
  - «Compartir» está en las fichas de planta, familia, plaga e insumo, con sesión y sin ella. Abre el menú
    del sistema. Si no existe, copia el enlace y lo avisa.
  - En la ficha de planta va en la fila del like, y cada botón ocupa solo su contenido.
  - Al dar o quitar like, el número cambia al momento en la ficha y en el catálogo.
  - CI en verde.
- **Dependencias**: ninguna.

---

# Roadmap del objetivo: Elaborados

> **Estado a 2026-12-28**: pendiente. Requisitos acordados con el propietario ese día.

## Objetivo final

Quien cultiva encuentra qué hacer con lo que recoge: conservas, mermeladas, licores, oleatos,
sazonadores o verdura seca.

**Reglas de este bloque**:

- No se mezclan con los insumos del huerto, que tienen dosis y forma de aplicación.
- Un uso tradicional se cuenta solo como tal, con su fuente y un aviso. La app nunca dice que algo cura o
  alivia.
- Las precauciones y la toxicidad de las plantas se ven siempre, sin tener que desplegar nada.

**Fuera de alcance**: recetas publicadas por los usuarios y el blog.

---

## Iteración 1: Catálogo de elaborados

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: se consultan recetas y se llega a ellas desde cada planta.
- **Definition of Done**:
  - Listado con búsqueda y filtros por tipo y por planta, y ficha con ingredientes, pasos, tiempos,
    conservación, duración, precauciones y fuentes.
  - Los ingredientes enlazan la planta y dicen qué parte se usa. La ficha de la planta muestra «Qué
    puedes hacer con ella».
  - Las fichas tienen título, descripción y dirección propias, y entran en el mapa del sitio.
  - CI en verde.
- **Dependencias**: la iteración 96 de `agro-back`.
- **Prompt para /speckit.specify**:
  ```
  La app no dice qué hacer con lo que se cosecha. Resultado esperado: un catálogo público de elaborados con su receta, conservación, precauciones y fuentes, enlazado en los dos sentidos con las plantas.
  ```

## Iteración 2: Editar elaborados

- **Estado (2026-12-28)**: pendiente. Requisitos acordados con el propietario ese día.
- **Valor entregado**: el catálogo lo mantiene quien sabe de recetas.
- **Definition of Done**:
  - Quien tiene el rol de editor de elaborados crea, edita, publica y borra recetas, y no ve la edición de
    plantas ni de anomalías.
  - Los borradores se distinguen y solo los ve quien edita. El propietario revisa así sus primeras
    recetas.
  - La página de administración concede y retira el rol.
  - CI en verde.
- **Dependencias**: 1 y las iteraciones 95 y 96b de `agro-back`.
- **Prompt para /speckit.specify**:
  ```
  Las recetas necesitan su propio rol de edición, separado del de plantas y anomalías. Resultado esperado: formulario de elaborados con borradores y publicación, y gestión del rol en administración.
  ```

## Iteración 3 (propuesta): Mis tandas

- **Estado (2026-12-28)**: propuesta sin fecha, para una segunda fase.
- **Valor entregado**: se sabe qué botes hay, cuándo se hicieron y cuándo caducan.
- **Definition of Done**:
  - Se anota una tanda de un elaborado con su día, número de botes, notas y caducidad propuesta.
  - CI en verde.
- **Dependencias**: 1 y la iteración 97 de `agro-back`.
- **Prompt para /speckit.specify**:
  ```
  Después de hacer conservas nadie recuerda cuántos botes quedan ni cuándo caducan. Resultado esperado: anotar tandas propias de un elaborado, con botes y caducidad.
  ```
