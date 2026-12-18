# chipsfield — Code & Implementation

**Sommaire**

- Angular
  - Field
- HTML/CSS
  - Field

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-chipsfield-angular--docs)

## Angular

### Field

```js
import { JsonPipe } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { CHIPS_INPUT_TYPE, ChipsInputComponent, luTextfieldTranslations } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
import { KbdComponent } from '@lucca-front/ng/kbd';
```

```html
<ng-template #help>
	@if (type === "email") {
		<span>
			Appuyez sur
			<lu-kbd keys="Enter" />
			,
			<lu-kbd keys="," />
			,
			<lu-kbd keys=";" />
			ou
			<lu-kbd keys=" " />
			pour valider chaque adresse.
		</span>
	} @else {
		<span>
			Appuyez sur
			<lu-kbd keys="Enter" />
			pour valider chaque valeur.
		</span>
	}
</ng-template>
<lu-form-field [inlineMessage]="inlineMessage || help">
	<lu-chips-input
		[(ngModel)]="model.example"
		[required]="required"
		[disabled]="disabled"
		[isChipValid]="isChipValid"
		[unkillableValues]="unkillableValues"
		hasClearer
		type="email"
	/>
</lu-form-field>
<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>
```

```html
<ng-template #help>
	@if (type === "email") {
		<span>
			Appuyez sur
			<lu-kbd keys="Enter" />
			,
			<lu-kbd keys="," />
			,
			<lu-kbd keys=";" />
			ou
			<lu-kbd keys=" " />
			pour valider chaque adresse.
		</span>
	} @else {
		<span>
			Appuyez sur
			<lu-kbd keys="Enter" />
			pour valider chaque valeur.
		</span>
	}
</ng-template>
<lu-form-field [inlineMessage]="inlineMessage || help">
	<lu-chips-input
		[(ngModel)]="model.example"
		[required]="required"
		[disabled]="disabled"
		[isChipValid]="isChipValid"
		[unkillableValues]="unkillableValues"
		hasClearer
	/>
</lu-form-field>
<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>
```

## HTML/CSS

### Field

```css
@forward '@lucca-front/scss/src/components/chipsField';
@forward '@lucca-front/scss/src/components/chip';
@forward '@lucca-front/scss/src/components/clear';
@forward '@lucca-front/scss/src/components/formLabel';
@forward '@lucca-front/scss/src/components/inlineMessage';
@forward '@lucca-front/scss/src/components/kbd';
```

```html
<div class="form-field">
	<label class="formLabel" id="IDlabel" for="ID">Destinataires</label>
	<div class="chipsField">
		<div class="chipsField-content">
			<ul class="chipsField-list" role="list" aria-labelledby="IDlabel">
				<li class="chipsField-listItem">
					<span class="chipsField-chip chip">
						<span class="chip-content pr-u-ellipsis">marie.dupont@example.com</span>
						<button type="button" class="chip-kill">
							<span class="pr-u-mask">Supprimer marie.dupont@example.com</span>
						</button>
					</span>
				</li>
				<li class="chipsField-listItem">
					<span class="chipsField-chip chip palette-critical">
						<span aria-hidden="true" class="lucca-icon icon-signError"></span>
						<span class="pr-u-mask">Erreur</span>
						<span class="chip-content pr-u-ellipsis">paul.martin@example</span>
						<button type="button" class="chip-kill">
							<span class="pr-u-mask">Supprimer paul.martin@example, format invalide</span>
						</button>
					</span>
				</li>
				<li class="chipsField-listItem">
					<span class="chipsField-chip chip"><span class="chip-content pr-u-ellipsis">contact@example.com</span></span>
				</li>
			</ul>
			<input
				type="text"
				id="ID"
				class="chipsField-input"
				autocomplete="off"
				aria-labelledby="IDlabel"
				aria-describedby="IDmessage"
				aria-invalid="false"
			/>
		</div>
		<button type="button" class="chipsField-clear clear"><span class="pr-u-mask">Vider ce champ</span></button>
	</div>
	<div class="inlineMessage" id="IDmessage">
		<span aria-hidden="true" class="lucca-icon inlineMessage-statusIcon"></span>
		<p class="inlineMessage-content">
			Appuyez sur
			<span class="kbdWrapper">
				<kbd class="kbd">
					<span aria-hidden="true" class="lucca-icon icon-arrowEnter mod-XXS"></span>
					<span class="pr-u-mask">Entrée</span>
				</kbd>
			</span>
			,
			<span class="kbdWrapper"><kbd class="kbd">,</kbd></span>
			,
			<span class="kbdWrapper"><kbd class="kbd">;</kbd></span>
			ou
			<span class="kbdWrapper"><kbd class="kbd">Espace</kbd></span>
			pour valider chaque adresse.
		</p>
	</div>
</div>
```
