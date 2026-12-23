import { ChangeDetectionStrategy, Component } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { luSlideAnimationFactory } from '@lucca-front/ng/animations';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'story-slide-animation',
	template: `
		<div class="grid mod-auto">
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Left <button class="button mod-S" (click)="slidingLeft = !slidingLeft">{{ slidingLeft ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingLeft) {
					<div class="animated-block" [@slideAnimation]="'left'">Slide from left</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Right
					<button class="button mod-S" (click)="slidingRight = !slidingRight">{{ slidingRight ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingRight) {
					<div class="animated-block" [@slideAnimation]="'right'">Slide from right</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Top
					<button class="button mod-S" (click)="slidingTop = !slidingTop">{{ slidingTop ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingTop) {
					<div class="animated-block" [@slideAnimation]="'top'">Slide from top</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Bottom
					<button class="button mod-S" (click)="slidingBottom = !slidingBottom">{{ slidingBottom ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingBottom) {
					<div class="animated-block" [@slideAnimation]="'bottom'">Slide from bottom</div>
				}
			</div>
		</div>
	`,
	styleUrl: './animations.scss',
	animations: [luSlideAnimationFactory()],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SlideAnimationStory {
	slidingLeft = false;
	slidingRight = false;
	slidingTop = false;
	slidingBottom = false;
}

export default {
	title: 'Documentation/Toolbox/Animations/Slide',
	component: SlideAnimationStory,
	decorators: [applicationConfig({ providers: [provideAnimations()] })],
	parameters: {
		docs: {
			description: {
				component:
					'⚠️ Déprécié : `@lucca-front/ng/animations` repose sur `@angular/animations`, déprécié par Angular, et sera supprimé en 23.0. Utiliser `animate.enter="pr-u-animatedSlideIn<Direction>"` et `animate.leave="pr-u-animatedSlideOut<Direction>"` (`Top`, `Right`, `Bottom`, `Left`, ce dernier si aucune direction n’est donnée). `--commons-animations-translate` règle la distance.',
			},
		},
	},
} as Meta;

const template = (args: SlideAnimationStory) => ({
	props: args,
});

export const Slide: StoryObj<SlideAnimationStory> = {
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

/* 2. Utiliser luSlideAnimationFactory() */
@Component({
	selector: 'story-slide-animation',
	template: \`
		<div class="grid">
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Left <button class="button mod-S" (click)="slidingLeft = !slidingLeft">{{ slidingLeft ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingLeft) {
					<div class="animated-block" [@slideAnimation]="'left'">Slide from left</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Right
					<button class="button mod-S" (click)="slidingRight = !slidingRight">{{ slidingRight ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingRight) {
					<div class="animated-block" [@slideAnimation]="'right'">Slide from right</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Top
					<button class="button mod-S" (click)="slidingTop = !slidingTop">{{ slidingTop ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingTop) {
					<div class="animated-block" [@slideAnimation]="'top'">Slide from top</div>
				}
			</div>
			<div class="grid-column ng-demo-block">
				<h3 class="pr-u-margin0">
					Bottom
					<button class="button mod-S" (click)="slidingBottom = !slidingBottom">{{ slidingBottom ? 'Show' : 'Hide' }}</button>
				</h3>
				@if (!slidingBottom) {
					<div class="animated-block" [@slideAnimation]="'bottom'">Slide from bottom</div>
				}
			</div>
		</div>
	\`,
	styleUrl: './animations.scss',
	animations: [luSlideAnimationFactory()],
})
class SlideAnimationStory {
	slidingLeft = false;
	slidingRight = false;
	slidingTop = false;
	slidingBottom = false;
}`;

Slide.parameters = {
	docs: {
		source: {
			language: 'ts',
			type: 'code',
			code,
		},
	},
};
