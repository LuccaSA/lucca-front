import { ChangeDetectionStrategy, Component } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { luFadeAnimationFactory } from '@lucca-front/ng/animations';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'story-fade-animation',
	template: `<div class="grid">
		<div class="grid-column ng-demo-block" style="--grid-colspan: 3">
			<h3 class="pr-u-margin0">
				Fade
				<button class="button mod-S" (click)="fading = !fading">{{ fading ? 'Show' : 'Hide' }}</button>
			</h3>
			@if (!fading) {
				<div class="animated-block" [@fadeAnimation]>Fade</div>
			}
		</div>
	</div>`,
	styleUrl: './animations.scss',
	animations: [luFadeAnimationFactory()],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FadeAnimationStory {
	fading = false;
}

export default {
	title: 'Documentation/Toolbox/Animations/Fade',
	component: FadeAnimationStory,
	decorators: [applicationConfig({ providers: [provideAnimations()] })],
	parameters: {
		docs: {
			description: {
				component:
					'⚠️ Déprécié : `@lucca-front/ng/animations` repose sur `@angular/animations`, déprécié par Angular, et sera supprimé en 23.0. Utiliser `animate.enter="pr-u-animatedFadeIn"` et `animate.leave="pr-u-animatedFadeOut"`.',
			},
		},
	},
} as Meta;

const template = (args: FadeAnimationStory) => ({
	props: args,
});

export const Fade: StoryObj<FadeAnimationStory> = {
	args: {},
	render: template,
};

const code = `
/* 1. Appeler provideAnimations */
import { provideAnimations } from '@angular/platform-browser/animations';

@NgModule({
	providers: [provideAnimations()]
})
class AppModule {}

/* 2. Utiliser luFadeAnimationFactory() */
@Component({
	selector: 'story-fade-animation',
	template: \`
		<div class="grid">
			<div class="grid-column ng-demo-block" style="--grid-colspan: 3">
				<h3 class="pr-u-margin0">
					Fade
					<button class="button mod-S" (click)="fading = !fading">{{ fading ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!fading) {
					<div class="animated-block" [@fadeAnimation]>Fade</div>
				}
			</div>
		</div>\`,
	styleUrl: './animations.scss',
	animations: [luFadeAnimationFactory()],
})
class FadeAnimationStory {
	fading = false;
}`;

Fade.parameters = {
	docs: {
		source: {
			language: 'ts',
			type: 'code',
			code,
		},
	},
};
