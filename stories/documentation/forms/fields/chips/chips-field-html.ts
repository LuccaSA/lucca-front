// Shared by the HTML&CSS stories of the ChipsField. Not a story file: every export of a story file would become a story.
import { ArgTypes } from '@storybook/angular-vite';

export interface ChipsFieldHtmlStory {
	S: boolean;
	invalid: boolean;
	disabled: boolean;
}

export const chipsFieldHtmlArgTypes: Partial<ArgTypes<ChipsFieldHtmlStory>> = {
	S: { description: 'Taille S (`mod-S` sur `.form-field`).' },
	invalid: { description: 'État en erreur (`aria-invalid="true"` sur le champ de saisie).' },
	disabled: { description: 'État désactivé (`disabled` sur le champ de saisie).' },
};

export interface ChipsFieldHtmlChip {
	value: string;
	critical?: boolean;
	unkillable?: boolean;
}

export const kbdEnter = '<span class="kbdWrapper"><kbd class="kbd"><span aria-hidden="true" class="lucca-icon icon-arrowEnter mod-XXS"></span><span class="pr-u-mask">Entrée</span></kbd></span>';

export function kbd(key: string): string {
	return `<span class="kbdWrapper"><kbd class="kbd">${key}</kbd></span>`;
}

function chip({ value, critical = false, unkillable = false }: ChipsFieldHtmlChip, disabled: boolean): string {
	const kill = unkillable || disabled ? '' : `<button type="button" class="chip-kill"><span class="pr-u-mask">Supprimer ${value}${critical ? ', format invalide' : ''}</span></button>`;
	const icon = critical && !disabled ? `<span aria-hidden="true" class="lucca-icon icon-signError"></span><span class="pr-u-mask">Erreur</span>` : '';
	return `<li class="chipsField-listItem"><span class="chipsField-chip chip${critical && !disabled ? ' palette-critical' : ''}${disabled ? ' is-disabled' : ''}">${icon}<span class="chip-content pr-u-ellipsis">${value}</span>${kill}</span></li>`;
}

export function chipsFieldHtml({ S, invalid, disabled }: ChipsFieldHtmlStory, { label, chips, help }: { label: string; chips: ChipsFieldHtmlChip[]; help: string }): string {
	return `<div class="form-field${S ? ' mod-S' : ''}">
	<label class="formLabel" id="IDlabel" for="ID">${label}</label>
	<div class="chipsField">
		<div class="chipsField-content">
			<ul class="chipsField-list" role="list" aria-labelledby="IDlabel">
				${chips.map((item) => chip(item, disabled)).join('\n\t\t\t\t')}
			</ul>
			<input type="text" id="ID" class="chipsField-input" autocomplete="off" aria-labelledby="IDlabel" aria-describedby="IDmessage" aria-invalid="${invalid}"${disabled ? ' disabled' : ''} />
		</div>
		${disabled ? '' : '<button type="button" class="chipsField-clear clear"><span class="pr-u-mask">Vider ce champ</span></button>'}
	</div>
	<div class="inlineMessage${invalid ? ' is-error' : ''}" id="IDmessage">
		<span aria-hidden="true" class="lucca-icon inlineMessage-statusIcon"></span>
		<p class="inlineMessage-content">${help}</p>
	</div>
</div>`;
}
