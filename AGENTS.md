# agro-front: contexto para agentes

## Exploración de código: CodeGraph primero

Este repo está indexado con CodeGraph (`.codegraph/`). Antes de usar `grep`, `find`, `Read`,
`cat` o cualquier otra herramienta para localizar o entender código, **MUST** consultarse
CodeGraph:

- Herramienta MCP `codegraph_explore` (si aparece como diferida, cargarla con la búsqueda de
  herramientas).
- Si el MCP no está disponible: `codegraph explore "<símbolos o pregunta>"` en la shell.

Solo se recurre a `grep`/`Read` cuando CodeGraph no cubre lo que se busca (por ejemplo,
documentos Markdown, YAML o archivos no indexados) o su respuesta es insuficiente.

## Comprobaciones con salida corta

- Los scripts se ejecutan con `npm run check:quiet`, sin lanzar un subagente solo para eso. Sin
  argumentos ejecuta todas las comprobaciones de cierre: `check`, `test:coverage`, `build` y
  `check:bundle`. Con argumentos, solo los scripts nombrados:
  `npm run check:quiet -- lint "test <archivo>"`.
- Enseña una línea por script, los primeros errores si falla y las líneas de `stderr` de los tests.
  El log completo queda en la ruta que indica: se busca en él con `grep`, no se lee entero.
- Durante el trabajo se ejecutan los tests afectados. Las comprobaciones completas, una vez, al
  cerrar. Pueden tardar más de 10 minutos: se lanzan en segundo plano.

## Límites para agentes que no son Claude

Estas reglas valen para Gemini CLI, Antigravity y cualquier otro agente que no sea Claude.
Prevalecen sobre el resto de este archivo y sobre los skills.

- **Solo se trabaja en una tarea de `specs/handoff.md`.** Sin ese archivo, o con todas sus tareas
  hechas, no se cambia nada: se responden preguntas y se para. No se escriben specs, planes ni
  tareas.
- **Solo se tocan los archivos que nombra la tarea.** Si hace falta otro, la tarea no encaja con el
  código o queda una decisión abierta, se para, se apunta en «Dudas y bloqueos» de
  `specs/handoff.md` y se espera. No se decide por el usuario.
- **Los tests comprueban los resultados que enumera la tarea.** Nunca se cambia, borra o debilita
  una aserción existente para que pase, ni se da a una fixture un campo o un valor que el contrato
  no tenga. Si un resultado de la tarea parece equivocado, se para y se apunta.
- **No se tocan** `docs/`, `contracts/`, `package.json`, versiones, changelog, CI ni estas reglas,
  salvo que la tarea nombre ese archivo.
- **No se sale de la rama de la tarea.** Nunca se fusiona, se abre o aprueba una pull request, se
  hace push a `develop` o `main`, ni se publica una versión. La rama espera la revisión de Claude.
- **Solo se afirma lo comprobado.** En `specs/handoff.md` se escribe el comando y su resultado, y
  también lo que no se ha ejecutado.

Antes de quedarse sin cuota, Claude escribe `specs/handoff.md` a partir de
`specs/handoff-template.md`. Al volver, revisa cada rama contra el código y el contrato, no contra
el informe, antes de fusionar nada.

## Documentos de referencia

- `.specify/memory/constitution.md`: principios y quality gates (prevalece sobre todo lo demás).
- `docs/context.md`: estado real del sistema.
- `docs/design.md`: diseño.
- `contracts/openapi.yaml`: contrato de la API (no se edita a mano).

## Convenciones de commits y Commitlint

Este repositorio valida commits estrictamente con Conventional Commits mediante Commitlint
(`commitlint.config.cjs`) tanto en local (Husky `commit-msg`) como en CI (`commitlint-github-action`).

- **Formato**: `<tipo>(<scope>): <asunto en imperativo, minúsculas, inglés>`
- **Tipos permitidos**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- **Límites de longitud**:
  - Cabecera (`header-max-length`): máximo **100** caracteres.
  - Líneas de cuerpo (`body-max-line-length`): máximo **100** caracteres por línea.
  - Líneas de pie (`footer-max-line-length`): máximo **100** caracteres por línea.
- **Regla estricta para el cuerpo de commits**:
  - Si el commit contiene cuerpo explicativo, **MUST** envolverse (wrap) a máximo 72–80 caracteres por línea.
  - **MUST NOT** enviarse párrafos largos continuos en una sola línea mediante `git commit -m`.
- **Validación previa obligatoria**:
  - Los entornos de ejecución de agentes CLI frecuentemente anulan `core.hooksPath`, por lo que el hook local de git puede no ejecutarse automáticamente.
  - El agente **MUST** validar siempre el mensaje completo antes de proponer o ejecutar un commit:
    ```bash
    cat << 'EOF' | npx commitlint
    <mensaje propuesto>
    EOF
    ```
