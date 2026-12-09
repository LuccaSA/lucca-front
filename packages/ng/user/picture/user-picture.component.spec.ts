import { render } from '@testing-library/angular';
import { LuUserPictureComponent } from './user-picture.component';
import { ɵgetUserPicturePalette } from './user-picture.palette';

describe(LuUserPictureComponent.name, () => {
	const user = { firstName: 'Marie', lastName: 'Martin' };

	const renderPicture = (template: string, componentProperties: Record<string, unknown> = { user }) => render(template, { imports: [LuUserPictureComponent], componentProperties });

	it('should pick the same decorative palette for the same name', () => {
		expect(ɵgetUserPicturePalette('Marie Martin')).toBe('glacier');
		expect(ɵgetUserPicturePalette('Marie Martin')).toBe(ɵgetUserPicturePalette('Marie Martin'));
	});

	it('should pick different palettes for names one letter apart', () => {
		expect(ɵgetUserPicturePalette('Adam Martin')).toBe('lagoon');
		expect(ɵgetUserPicturePalette('Adan Martin')).toBe('dragonfruit');
	});

	it('should color the initials with the palette of the user', async () => {
		const { container } = await renderPicture('<lu-user-picture [user]="user" />');

		const picture = container.querySelector('.avatar-picture');
		expect(picture).toHaveClass('palette-glacier');
		expect(picture).not.toHaveAttribute('style');
	});

	it('should not color the AI avatar', async () => {
		const { container } = await renderPicture('<lu-user-picture [user]="user" AI />');

		expect(container.querySelector('.avatar-picture')?.className).toBe('avatar-picture');
	});

	it('should color the initials when the picture fails to load', async () => {
		const { container, fixture } = await renderPicture('<lu-user-picture [user]="user" />', {
			user: { ...user, picture: { href: 'broken.jpg' } },
		});

		container.querySelector('img')?.dispatchEvent(new Event('error'));
		fixture.detectChanges();

		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('.avatar-picture')).toHaveClass('palette-glacier');
	});
});
