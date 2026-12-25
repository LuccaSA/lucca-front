import { addons } from 'storybook/manager-api';

// POC — not meant to be merged as is: the addons panel is hidden by default for presentations (toggle with A)
addons.setConfig({
	showPanel: false,
});
