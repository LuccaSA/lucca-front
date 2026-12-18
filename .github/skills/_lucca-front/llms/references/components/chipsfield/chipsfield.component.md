# chipsfield — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-chipsfield-angular--docs)

## Angular

### Field

```js
import { JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { CHIPS_INPUT_TYPE, ChipsInputComponent, ChipsInputType, luTextfieldTranslations } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
```

```html
<lu-form-field>
	<lu-chips-input
		[(ngModel)]="model.example"
		[required]="required"
		[disabled]="disabled"
		[isChipValid]="isChipValid"
		[unkillableValues]="unkillableValues"
		type="email"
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
```

```html
<div class="form-field">
	<label class="formLabel" id="IDlabel" for="ID">Destinataires</label>
	<div class="chipsField">
		<div class="chipsField-content">
			<ul class="chipsField-list" role="list">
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
							<span class="pr-u-mask">Supprimer paul.martin@example</span>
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
		<button type="button" class="chipsField-clear clear"><span class="pr-u-mask">Effacer</span></button>
	</div>
	<div class="inlineMessage" id="IDmessage">
		<span aria-hidden="true" class="lucca-icon inlineMessage-statusIcon"></span>
		<p class="inlineMessage-content">
			Appuyez sur Entrée, virgule, point-virgule ou espace pour valider chaque adresse.
		</p>
	</div>
</div>
```
