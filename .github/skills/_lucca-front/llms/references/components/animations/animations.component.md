# animations — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-toolbox-animations-css--docs)

## Angular

### Basic

```js
import { ButtonComponent } from '@lucca-front/ng/button';
```

```html
<div class="demo"></div>
```

```html
<button type="button" luButton (click)="visible = !visible">Afficher / masquer</button>
@if (visible) {
	<div class="demo pr-u-marginBlockStart200" [animate.enter]="enterClass" [animate.leave]="leaveClass"></div>
}
```
