import { describe, expect, it } from 'vitest';

import { LAYOUT_SHORTCUTS } from '../../src/components/beds/layout/shortcuts/layoutShortcuts';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  SHORTCUT_GROUPS,
  type LayoutShortcutId
} from '../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../src/i18n/core/t';
import { layoutShortcutsMessages } from '../../src/i18n/messages/layoutShortcuts';

const NAMES: Readonly<Record<LayoutShortcutId, string>> = {
  [IDS.readMode]: 'Modo Ver',
  [IDS.positionMode]: 'Modo Bancales',
  [IDS.plantsMode]: 'Modo Cultivos',
  [IDS.zoomIn]: 'Acercar',
  [IDS.zoomOut]: 'Alejar',
  [IDS.fitToView]: 'Encajar en la vista',
  [IDS.layers]: 'Capas',
  [IDS.fullscreen]: 'Pantalla completa',
  [IDS.addElement]: 'Añadir, en Ver y en Bancales',
  [IDS.exportPdf]: 'Exportar a PDF',
  [IDS.gridSnap]: 'Ajustar a la rejilla',
  [IDS.neighborSnap]: 'Alinear con los bancales vecinos',
  [IDS.save]: 'Guardar',
  [IDS.undo]: 'Deshacer',
  [IDS.redo]: 'Rehacer',
  [IDS.escape]: 'Cancelar o limpiar, paso a paso',
  [IDS.readAnomalies]: 'Ver plagas y enfermedades',
  [IDS.rotateBed]: 'Rotar 90 grados',
  [IDS.unplaceBed]: 'Devolver a sin colocar',
  [IDS.editBed]: 'Editar',
  [IDS.duplicateBed]: 'Duplicar bancal',
  [IDS.bedAnomalies]: 'Ver plagas y enfermedades',
  [IDS.deleteBed]: 'Eliminar',
  [IDS.editGreenhouse]: 'Editar',
  [IDS.rotateGreenhouse]: 'Girar 90 grados',
  [IDS.unplaceGreenhouse]: 'Sacar del plano',
  [IDS.deleteGreenhouse]: 'Borrar',
  [IDS.moveFocusedBed]: 'Mover el bancal',
  [IDS.turnBack]: 'Girar 1 grado a la izquierda',
  [IDS.turnForward]: 'Girar 1 grado a la derecha',
  [IDS.rotateFocusedGreenhouse]: 'Girar 90 grados el invernadero',
  [IDS.selectTool]: 'Seleccionar',
  [IDS.brushTool]: 'Brocha con el último patrón',
  [IDS.createReminder]: 'Crear recordatorio',
  [IDS.transplantCrops]: 'Trasplantar',
  [IDS.retireCrops]: 'Retirar del bancal',
  [IDS.duplicateCrops]: 'Duplicar',
  [IDS.deleteCrops]: 'Eliminar',
  [IDS.individualBrush]: 'Brocha con el patrón individual',
  [IDS.individualPattern]: 'Patrón individual',
  [IDS.singleRowPattern]: 'Hilera simple',
  [IDS.doubleRowPattern]: 'Doble hilera',
  [IDS.staggeredPattern]: 'Tresbolillo'
};

describe('layout shortcut messages', () => {
  it('names every shortcut', () => {
    const names = Object.fromEntries(
      LAYOUT_SHORTCUTS.map(({ id, labelKey }) => [id, t(labelKey)])
    );

    expect(names).toEqual(NAMES);
  });

  it('names every group of the help', () => {
    const { groups } = layoutShortcutsMessages.layout_shortcuts;

    expect(
      Object.values(SHORTCUT_GROUPS).map((group) => groups[group])
    ).toEqual([
      'Todo el plano',
      'Ver',
      'Bancales',
      'Bancales, con un bancal seleccionado',
      'Bancales, con un invernadero seleccionado',
      'Bancales, con el foco en un elemento',
      'Cultivos',
      'Seleccionar',
      'Brocha'
    ]);
  });
});
