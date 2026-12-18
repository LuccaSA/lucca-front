import { Meta, StoryObj } from '@storybook/angular-vite';

interface ChipsFieldBasicStory {
	S: boolean;
	invalid: boolean;
	disabled: boolean;
}

export default {
	title: 'Documentation/Forms/Fields/ChipsField/HTML&CSS',
	argTypes: {
		S: { description: 'Taille S (`mod-S` sur `.form-field`).' },
		invalid: { description: 'État en erreur (`aria-invalid="true"` sur le champ de saisie).' },
		disabled: { description: 'État désactivé (`disabled` sur le champ de saisie).' },
	},
} as Meta;

function chip(value: string, { critical = false, unkillable = false, disabled = false } = {}): string {
	const kill = unkillable ? '' : `<button type="button" class="chip-kill"><span class="pr-u-mask">Supprimer ${value}${critical ? ', format invalide' : ''}</span></button>`;
	const icon = critical ? `<span aria-hidden="true" class="lucca-icon icon-signError"></span><span class="pr-u-mask">Erreur</span>` : '';
	return `<li class="chipsField-listItem"><span class="chipsField-chip chip${critical ? ' palette-critical' : ''}${disabled ? ' is-disabled' : ''}">${icon}<span class="chip-content pr-u-ellipsis">${value}</span>${kill}</span></li>`;
}

function getTemplate({ S, invalid, disabled }: ChipsFieldBasicStory): string {
	const chips = disabled
		? [chip('marie.dupont@example.com', { disabled: true }), chip('contact@example.com', { disabled: true })]
		: [chip('marie.dupont@example.com'), chip('paul.martin@example', { critical: true }), chip('contact@example.com', { unkillable: true })];
	return `<div class="form-field${S ? ' mod-S' : ''}">
	<label class="formLabel" id="IDlabel" for="ID">Destinataires</label>
	<div class="chipsField">
		<div class="chipsField-content">
			<ul class="chipsField-list" role="list" aria-labelledby="IDlabel">
				${chips.join('\n\t\t\t\t')}
			</ul>
			<input type="text" id="ID" class="chipsField-input" autocomplete="off" aria-labelledby="IDlabel" aria-describedby="IDmessage" aria-invalid="${invalid}"${disabled ? ' disabled' : ''} />
		</div>
		${disabled ? '' : '<button type="button" class="chipsField-clear clear"><span class="pr-u-mask">Vider ce champ</span></button>'}
	</div>
	<div class="inlineMessage${invalid ? ' is-error' : ''}" id="IDmessage">
		<span aria-hidden="true" class="lucca-icon inlineMessage-statusIcon"></span>
		<p class="inlineMessage-content">Appuyez sur <span class="kbdWrapper"><kbd class="kbd"><span aria-hidden="true" class="lucca-icon icon-arrowEnter mod-XXS"></span><span class="pr-u-mask">Entrée</span></kbd></span>, <span class="kbdWrapper"><kbd class="kbd">,</kbd></span>, <span class="kbdWrapper"><kbd class="kbd">;</kbd></span> ou <span class="kbdWrapper"><kbd class="kbd">Espace</kbd></span> pour valider chaque adresse.</p>
	</div>
</div>`;
}

const Template = (args: ChipsFieldBasicStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Basic: StoryObj<ChipsFieldBasicStory> = {
	args: { S: false, invalid: false, disabled: false },
	render: Template,
};
