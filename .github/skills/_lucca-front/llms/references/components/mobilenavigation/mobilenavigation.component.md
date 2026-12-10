# mobilenavigation — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-navigation-mobilenavigation-angular-basic--docs)

## Angular

### Basic

```js
import { MobileNavigationComponent, MobileNavigationItemComponent, MobileNavigationLinkComponent } from '@lucca/prisme/mobile-navigation';
```

```html
<lu-mobile-navigation label="Nom application">
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart" active>Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart">Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart" counter="2">Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<button type="button" luMobileNavigationLink icon="menuBurger">More</button>
	</lu-mobile-navigation-item>
</lu-mobile-navigation>
```

## HTML/CSS

### Navigation basic

```css
@forward '@lucca-front/scss/src/components/mobileNavigation';
```

```html
<nav class="mobileNavigation">
	<ul class="mobileNavigation-list">
		<li class="mobileNavigation-list-item">
			<a href="#" class="mobileNavigation-list-item-link" aria-current="page">
				<span aria-hidden="true" class="lucca-icon icon-heart"></span>
				Label
			</a>
		</li>
		<li class="mobileNavigation-list-item">
			<a href="#" class="mobileNavigation-list-item-link">
				<span aria-hidden="true" class="lucca-icon icon-heart"></span>
				Label
			</a>
		</li>
		<li class="mobileNavigation-list-item">
			<a href="#" class="mobileNavigation-list-item-link">
				<span aria-hidden="true" class="lucca-icon icon-heart"></span>
				Label
				<span class="mobileNavigation-list-item-link-counter numericBadge mod-XS">2</span>
			</a>
		</li>
		<li class="mobileNavigation-list-item">
			<a href="#" class="mobileNavigation-list-item-link">
				<span aria-hidden="true" class="lucca-icon icon-heart"></span>
				Label
			</a>
		</li>
	</ul>
</nav>
```
