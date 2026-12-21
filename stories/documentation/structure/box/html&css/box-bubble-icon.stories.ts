import { Meta, StoryObj } from '@storybook/angular-vite';

interface BubbleIconStory {}

export default {
	title: 'Documentation/Structure/Box/HTML&CSS/Bubble icon',
	argTypes: {},
} as Meta;

function getTemplate(args: BubbleIconStory): string {
	return `<div class="box">
	<div class="box-header">
		<span class="bubbleIcon mod-left">
			<svg class="bubbleIcon-bubble" xmlns="http://www.w3.org/2000/svg" fill="none" width="40" height="40" viewBox="0 0 40 40">
				<path
					class="bubbleIcon-bubble-pathInline"
					d="M8.02234 5.62248C18.6681.122 39.722-6.44995 39.9931 13.4051c.146 10.9657-1.8566 32.8782-21.3314 24.8746C-1.892 29.8346-5.51213 12.491 8.02234 5.62248"
				/>
				<path
					class="bubbleIcon-bubble-pathBlock"
					d="M2.25264 16.3895C8.11117 6.4042 21.9332-9.59108 32.4637 7.57789c5.8129 9.48391 15.5505 29.55471-4.5465 32.07901C6.70786 42.3228-5.2602 28.9757 2.25264 16.3895"
				/>
			</svg>
			<span class="bubbleIcon-icon">
				<span aria-hidden="true" class="lucca-icon icon-fileCopy"></span>
			</span>
		</span>
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>`;
}

const Template = (args: BubbleIconStory) => ({
	props: args,
	template: getTemplate(args),
});

export const BubbleIcon: StoryObj<BubbleIconStory> = {
	args: {},
	render: Template,
};
