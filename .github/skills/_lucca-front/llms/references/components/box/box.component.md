# box — Code & Implementation

**Sommaire**

- Angular
  - Box basic
  - Box-disclosure basic
- HTML/CSS
  - Arrow
  - Basic
  - Bubble icon
  - Killable
  - Size s
  - Themes
  - Toggle
  - Disclosure basic
  - Disclosure themes

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-box-angular-basic--docs)

## Angular

Mots-clés : boîte, conteneur, encadré

### Box basic

Component selector : `lu-box`

Component selector : `lu-box-disclosure`

```js
import { BoxComponent } from '@lucca-front/ng/box';
import { BoxDisclosureComponent } from '@lucca-front/ng/box';
```

```html
<lu-box heading="Title" subheading="Subheading" headingLevel="3">Custom content</lu-box>
```

### Box-disclosure basic

```js
import { BOX_THEME, BoxDisclosureComponent } from '@lucca-front/ng/box';
import { StatusBadgeComponent } from '@lucca-front/ng/status-badge';
```

```html
<lu-box-disclosure heading="Title" subheading="Subheading" [metadata]="metadata" (openChange)="onOpenChange($event)">
	Custom content
</lu-box-disclosure>
```

```html
<lu-box-disclosure
	heading="Title"
	subheading="Subheading"
	[metadata]="customMetadata"
	(openChange)="onOpenChange($event)"
>
	Custom content
</lu-box-disclosure>
<ng-template #customMetadata>
	<lu-status-badge label="Status" palette="success" />
</ng-template>
```

## HTML/CSS

### Arrow

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/formLabel';
@forward '@lucca-front/scss/src/components/radioField';
```

```html
<fieldset class="form-fieldset mod-inline">
	<legend class="formLabel pr-u-mask">
		Label
		<sup class="formLabel-required" aria-hidden="true">*</sup>
	</legend>
	<div class="form-field mod-withArrow">
		<label class="formLabel" for="IDradioA">Label A</label>
		<span class="radioField">
			<input type="radio" class="radioField-input" id="IDradioA" name="radioName2" checked />
			<span class="radioField-icon" aria-hidden="true">
				<span class="radioField-icon-check"></span>
			</span>
		</span>
		<div class="form-field-arrow mod-neutral"></div>
	</div>
	<div class="form-field mod-withArrow">
		<label class="formLabel" for="IDradioB">Label B</label>
		<span class="radioField">
			<input type="radio" class="radioField-input" id="IDradioB" name="radioName2" />
			<span class="radioField-icon" aria-hidden="true">
				<span class="radioField-icon-check"></span>
			</span>
		</span>
		<div class="form-field-arrow mod-neutral"></div>
	</div>
</fieldset>
<div class="box mod-withArrow mod-neutral">Custom content</div>
```

### Basic

Classe CSS : `.box`

```css
@forward '@lucca-front/scss/src/components/box';
```

```html
<div class="box">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>
```

### Bubble icon

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/bubbleIcon';
```

```html
<div class="box">
	<div class="box-header">
		<span class="bubbleIcon mod-left">
			<svg
				class="bubbleIcon-bubble"
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				width="40"
				height="40"
				viewBox="0 0 40 40"
			>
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
</div>
```

### Killable

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/button';
```

```html
<div class="box">
	<div class="box-close">
		<button type="button" class="button mod-onlyIcon mod-ghost">
			<span aria-hidden="true" class="lucca-icon icon-signClose"></span>
			<span class="pr-u-mask">Close</span>
		</button>
	</div>
	Custom content
</div>
```

### Size s

```css
@forward '@lucca-front/scss/src/components/box';
```

```html
<div class="box mod-S">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>
```

### Themes

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/ornament';
```

```html
<div class="box">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>
<div class="box mod-neutral">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>
<div class="box mod-sunken">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
</div>
<div class="box">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
	<div class="box-illustrations">
		<div class="ornament">
			<div
				class="ornament-back"
				aria-hidden="true"
				[innerHtml]="'https://cdn.lucca.fr/transverse/prisme/visuals/ornament/bubbles/1.svg' | luSafeExternalSvg"
			></div>
			<img
				alt=""
				class="ornament-front"
				src="https://cdn.lucca.fr/transverse/prisme/visuals/ornament/generic/piggy-bank.svg"
			/>
		</div>
	</div>
</div>
<div class="box mod-fancyLight">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
	<div class="box-illustrations">
		<div class="ornament">
			<div
				class="ornament-back"
				aria-hidden="true"
				[innerHtml]="'https://cdn.lucca.fr/transverse/prisme/visuals/ornament/bubbles/1.svg' | luSafeExternalSvg"
			></div>
			<img
				alt=""
				class="ornament-front"
				src="https://cdn.lucca.fr/transverse/prisme/visuals/ornament/generic/piggy-bank.svg"
			/>
		</div>
	</div>
</div>
<div class="box mod-fancyDark">
	<div class="box-header">
		<div class="box-header-text">
			<div class="box-header-text-heading" role="heading" aria-level="2">Title</div>
			<p class="box-header-text-subheading">Subheading</p>
		</div>
	</div>
	<div class="box-slot">Custom content</div>
	<div class="box-illustrations">
		<div class="ornament">
			<div
				class="ornament-back"
				aria-hidden="true"
				[innerHtml]="'https://cdn.lucca.fr/transverse/prisme/visuals/ornament/bubbles/1.svg' | luSafeExternalSvg"
			></div>
			<img
				alt=""
				class="ornament-front"
				src="https://cdn.lucca.fr/transverse/prisme/visuals/ornament/generic/piggy-bank.svg"
			/>
		</div>
	</div>
</div>
```

### Toggle

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/switch';
```

```html
<div class="switch">
	<input class="switch-input" type="checkbox" id="boxSwitch" checked disabled />
	<label class="switch-label" for="boxSwitch">Switch</label>
</div>
<div class="box mod-toggle">Custom content</div>
```

### Disclosure basic

Classe CSS : `.boxDisclosure`

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/boxDisclosure';
```

```html
<details class="boxDisclosure">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
```

### Disclosure themes

Classe CSS : `.boxDisclosure`

```css
@forward '@lucca-front/scss/src/components/box';
@forward '@lucca-front/scss/src/components/boxDisclosure';
```

```html
<details class="boxDisclosure">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-neutral">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-sunken">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-fancyLight">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-fancyDark">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
```
