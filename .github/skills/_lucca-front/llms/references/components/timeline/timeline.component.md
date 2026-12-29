# timeline — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-listings-timeline-angular-basic--docs)

## Angular

### Basic

```js
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
```

```html
<lu-timeline>
	<lu-timeline-step label="Step 1" />
	<lu-timeline-step label="Step 2" />
	<lu-timeline-step label="Step 3" />
</lu-timeline>
```

## HTML/CSS

### Basic

```css
@forward '@lucca-front/scss/src/components/timeline';
@forward '@lucca-front/scss/src/components/timeline2';
```

```html
<div class="timeline2">
	<div class="timeline2-step">Step 1</div>
	<div class="timeline2-step">Step 2</div>
	<div class="timeline2-step">Step 3</div>
</div>
```
