/**
 * A legal entity row. Selecting it is a rule: it covers the establishments it holds today and those
 * created later, which is why it is published as the legal entity itself and never expanded into its
 * establishments.
 *
 * `id` is a string: the API identifies a legal entity with an opaque string, which this field
 * carries unchanged.
 */
export interface LuLegalEntityOption {
	kind: 'legalEntity';
	id: string;
	name: string;
}

/** An establishment row. Selecting it covers only itself, so the selection is a fixed list. */
export interface LuEstablishmentOption {
	kind: 'establishment';
	id: string;
	name: string;
	legalEntityId: string;
}

/**
 * The two levels live in the same list, so an option is one or the other. `kind` is what tells them
 * apart everywhere the two would otherwise collide — the option key first of all, since a legal entity
 * and an establishment can share an id.
 */
export type LuLegalEntityEstablishmentOption = LuLegalEntityOption | LuEstablishmentOption;

export function luLegalEntityOption(legalEntity: { id: string; name: string }): LuLegalEntityOption {
	return { kind: 'legalEntity', id: legalEntity.id, name: legalEntity.name };
}

export function luEstablishmentOption(establishment: { id: string; name: string; legalEntityId: string }): LuEstablishmentOption {
	return { kind: 'establishment', id: establishment.id, name: establishment.name, legalEntityId: establishment.legalEntityId };
}

/**
 * The published value. The two levels are kept apart rather than mixed in one array, because a
 * consumer almost always does something different with them: legal entities are rules to apply, while
 * establishments are a fixed list.
 */
export interface LuLegalEntityEstablishmentSelection {
	legalEntities: LuLegalEntityOption[];
	establishments: LuEstablishmentOption[];
}

export function luLegalEntityEstablishmentSelection(options: readonly LuLegalEntityEstablishmentOption[]): LuLegalEntityEstablishmentSelection {
	return {
		legalEntities: options.filter((option): option is LuLegalEntityOption => option.kind === 'legalEntity'),
		establishments: options.filter((option): option is LuEstablishmentOption => option.kind === 'establishment'),
	};
}

export function luLegalEntityEstablishmentOptions(selection: LuLegalEntityEstablishmentSelection | null | undefined): LuLegalEntityEstablishmentOption[] {
	// Establishments first, then the rules: a frozen list reads before what covers everything.
	return [...(selection?.establishments ?? []), ...(selection?.legalEntities ?? [])];
}
