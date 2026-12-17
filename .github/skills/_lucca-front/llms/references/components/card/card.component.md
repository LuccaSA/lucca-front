# card — Code & Implementation

**Sommaire**

- Angular
  - Basic
  - Wrapper
- HTML/CSS
  - Basic
  - Button disabled
  - Button
  - Drag and drop
  - Disabled
  - Illustration
  - Size
  - Action
  - Grid
  - Plain
  - Wrapper
  - Card

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-card2-angular-basic--docs)

## Angular

### Basic

```js
import { LOCALE_ID } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { CARD_HEADING_LEVEL, CARD_SIZE, CardActionDirective, CardComponent } from '@lucca-front/ng/card';
```

```html
<lu-card headingLevel="3" size="M">
	<a href="#" luCardAction>Title</a>
	Card content
</lu-card>
```

### Wrapper

```js
import { CdkDrag, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { LOCALE_ID } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { CARD_HEADING_LEVEL, CARD_SIZE, CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';
import { ReorderDirective, ReorderEvent, ReorderItemLabelDirective } from '@lucca-front/ng/reorder';
```

```html
<lu-card-wrapper>
	<lu-card>
		<a href="#" luCardAction>Title</a>
		Card content
	</lu-card>
	<lu-card>
		<a href="#" luCardAction>Title 2</a>
		Card content
	</lu-card>
	<lu-card>
		<a href="#" luCardAction>Title 3</a>
		Card content
	</lu-card>
</lu-card-wrapper>
```

## HTML/CSS

### Basic

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2">
	<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Button disabled

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2">
	<h3 class="card2-heading"><button type="button" class="card2-heading-action" disabled>Title</button></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Button

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2">
	<h3 class="card2-heading"><button type="button" class="card2-heading-action">Title</button></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Drag and drop

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/button';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2Wrapper">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<div class="card2-handle">
				<button
					type="button"
					class="button mod-ghost mod-S mod-onlyIcon"
					aria-expanded="false"
					aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight Alt+Home Alt+PageUp Alt+End Alt+PageDown"
				>
					<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
					<span class="pr-u-mask">Déplacer « Title »</span>
				</button>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2 cdk-drag-preview" role="listitem">
			<div class="card2-handle">
				<button
					type="button"
					class="button mod-ghost mod-S mod-onlyIcon"
					aria-expanded="false"
					aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight Alt+Home Alt+PageUp Alt+End Alt+PageDown"
				>
					<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
					<span class="pr-u-mask">Déplacer « Title 2 »</span>
				</button>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title 2</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2 cdk-drag-placeholder" role="listitem">
			<div class="card2-handle">
				<button
					type="button"
					class="button mod-ghost mod-S mod-onlyIcon"
					aria-expanded="false"
					aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight Alt+Home Alt+PageUp Alt+End Alt+PageDown"
				>
					<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
					<span class="pr-u-mask">Déplacer « Title 3 »</span>
				</button>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title 3</a></h3>
			<div class="card2-content">Card content</div>
		</div>
	</div>
</div>
```

### Disabled

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2">
	<h3 class="card2-heading"><a class="card2-heading-action">Title</a></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Illustration

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/bubbleIcon';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2">
	<div class="card2-illustration">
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
				<span aria-hidden="true" class="lucca-icon icon-app"></span>
			</span>
		</span>
	</div>
	<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Size

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2 mod-S">
	<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
	<div class="card2-content">Card content</div>
</div>
```

### Action

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/button';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2Wrapper">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
	</div>
	<button type="button" class="button">Button</button>
</div>
```

### Grid

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/bubbleIcon';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2Wrapper mod-grid">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<div class="card2-illustration">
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
						<span aria-hidden="true" class="lucca-icon icon-app"></span>
					</span>
				</span>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<div class="card2-illustration">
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
						<span aria-hidden="true" class="lucca-icon icon-app"></span>
					</span>
				</span>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<div class="card2-illustration">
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
						<span aria-hidden="true" class="lucca-icon icon-app"></span>
					</span>
				</span>
			</div>
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
	</div>
</div>
```

### Plain

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2Wrapper mod-plain">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
	</div>
</div>
```

### Wrapper

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/card2';
```

```html
<div class="card2Wrapper">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
		<div class="card2" role="listitem">
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">Title</a></h3>
			<div class="card2-content">Card content</div>
		</div>
	</div>
</div>
```

### Card

```css
@forward '@lucca-front/scss/src/components/card';
@forward '@lucca-front/scss/src/components/table';
```

```html
<div class="card">
	<table class="table mod-card">
		<thead class="table-head">
			<tr class="table-head-row">
				<th class="table-head-row-cell">Table head</th>
				<th class="table-head-row-cell">Table head</th>
			</tr>
		</thead>
		<tbody class="table-body">
			<tr class="table-body-row">
				<td class="table-body-row-cell">Table cell</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
			<tr class="table-body-row">
				<td class="table-body-row-cell">Table cell</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
			<tr class="table-body-row">
				<td class="table-body-row-cell">Table cell</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
		</tbody>
	</table>
</div>
<div class="card">
	<table class="table mod-card mod-clickable">
		<tbody class="table-body">
			<tr class="table-body-row">
				<td class="table-body-row-cell">
					<a href="#" class="table-body-row-cell-action">Table cell</a>
				</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
			<tr class="table-body-row">
				<td class="table-body-row-cell">
					<a href="#" class="table-body-row-cell-action">Table cell</a>
				</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
			<tr class="table-body-row">
				<td class="table-body-row-cell">
					<a href="#" class="table-body-row-cell-action">Table cell</a>
				</td>
				<td class="table-body-row-cell">Table cell</td>
			</tr>
		</tbody>
	</table>
</div>
```
