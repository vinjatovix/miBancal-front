import type {
  PlantRelation,
  RelationSourceScope,
  RelationTargetScope
} from '../../../../types/Plants/PlantRelation';

export interface ScopeMatchSubject {
  readonly plantId: string;
  readonly genus?: string;
  readonly familyId?: string;
}

function matchesDefined(
  subjectValue: string | undefined,
  scopeValue: string | undefined
): boolean {
  return subjectValue !== undefined && subjectValue === scopeValue;
}

export function scopeMatchesPlant(
  scope: RelationSourceScope | RelationTargetScope,
  subject: ScopeMatchSubject
): boolean {
  switch (scope.scope) {
    case 'plant':
      return scope.value === subject.plantId;
    case 'genus':
      return matchesDefined(subject.genus, scope.value);
    case 'family':
      return matchesDefined(subject.familyId, scope.value);
    case 'all':
      return true;
    default:
      return false;
  }
}

export function relationAppliesToPlant(
  relation: PlantRelation,
  subject: ScopeMatchSubject
): boolean {
  return (
    scopeMatchesPlant(relation.source, subject) ||
    scopeMatchesPlant(relation.target, subject)
  );
}
