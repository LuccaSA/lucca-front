/**
 * Decorative palettes used for the initials, in the same order as the avatar styles.
 * Their colors are embedded in the avatar styles, even when the app does not load the palette.
 */
const USER_PICTURE_PALETTES = [
	'kiwi',
	'cucumber',
	'mint',
	'lagoon',
	'blueberry',
	'lavender',
	'dragonfruit',
	'raspberry',
	'watermelon',
	'coral',
	'cacao',
	'pumpkin',
	'pineapple',
	'lime',
	'grape',
	'glacier',
] as const;

export type UserPicturePalette = (typeof USER_PICTURE_PALETTES)[number];

/**
 * Picks the decorative palette of a user from their full name, so a user always gets the same color.
 */
export function ɵgetUserPicturePalette(fullName: string): UserPicturePalette {
	const charSum = fullName.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
	return USER_PICTURE_PALETTES[charSum % USER_PICTURE_PALETTES.length];
}
