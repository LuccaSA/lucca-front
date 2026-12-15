/**
 * Decorative palettes used for the initials. Each palette is far from the next one in color,
 * so names one letter apart, like Adam and Adan, do not get similar colors.
 * Their colors are embedded in the avatar styles, even when the app does not load the palette.
 */
const USER_PICTURE_PALETTES = [
	'kiwi',
	'blueberry',
	'coral',
	'mint',
	'grape',
	'pumpkin',
	'cucumber',
	'raspberry',
	'pineapple',
	'glacier',
	'watermelon',
	'lime',
	'lavender',
	'cacao',
	'lagoon',
	'dragonfruit',
] as const;

export type UserPicturePalette = (typeof USER_PICTURE_PALETTES)[number];

/**
 * Picks the decorative palette of a user from their full name, so a user always gets the same color.
 */
export function ɵgetUserPicturePalette(fullName: string): UserPicturePalette {
	const charSum = fullName.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
	return USER_PICTURE_PALETTES[charSum % USER_PICTURE_PALETTES.length];
}
