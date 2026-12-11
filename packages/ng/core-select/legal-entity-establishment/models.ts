/**
 * A legal entity, as the API returns it. Selecting it is a rule: it covers the establishments it
 * holds today and those created later, which is why it is published as the legal entity itself and
 * never expanded into its establishments.
 *
 * The object is kept whole, every field the API sent included: only the fields the select reads are
 * typed here.
 */
export interface LuLegalEntityOption {
	id: string;
	legalName: string;
}

/**
 * An establishment, as the API returns it, kept whole the same way. Selecting it covers only itself,
 * so the selection is a fixed list. `legalEntity` is the reference to the legal entity holding it.
 */
export interface LuEstablishmentOption {
	id: string;
	name: string;
	legalEntity: { id: string };
}

/** The two levels live in the same list, so an option is one or the other. */
export type LuLegalEntityEstablishmentOption = LuLegalEntityOption | LuEstablishmentOption;

/**
 * Tells the two levels apart. An establishment always carries the reference to its legal entity, and
 * a legal entity never does: the shape the API returns is enough, no marker is added to it.
 */
export function luIsEstablishmentOption(option: LuLegalEntityEstablishmentOption): option is LuEstablishmentOption {
	return 'legalEntity' in option;
}

export function luIsLegalEntityOption(option: LuLegalEntityEstablishmentOption): option is LuLegalEntityOption {
	return !luIsEstablishmentOption(option);
}

/** The label of an option: the API names a legal entity `legalName`, an establishment `name`. */
export function luLegalEntityEstablishmentLabel(option: LuLegalEntityEstablishmentOption): string {
	return luIsEstablishmentOption(option) ? option.name : option.legalName;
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
		legalEntities: options.filter(luIsLegalEntityOption),
		establishments: options.filter(luIsEstablishmentOption),
	};
}

export function luLegalEntityEstablishmentOptions(selection: LuLegalEntityEstablishmentSelection | null | undefined): LuLegalEntityEstablishmentOption[] {
	// Establishments first, then the rules: a frozen list reads before what covers everything.
	return [...(selection?.establishments ?? []), ...(selection?.legalEntities ?? [])];
}
