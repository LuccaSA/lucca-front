# ResourceCard → Card en HTML pur

Correspondance des classes et des variables CSS, pour migrer le HTML qui n'utilise pas les composants Angular et pour réécrire les surcharges SCSS.

## Structure

Avant :

```html
<div class="resourceCardWrapper mod-grid">
	<section class="resourceCard">
		<div class="resourceCard-layout">
			<div class="resourceCard-layout-before">
				<div class="resourceCard-layout-before-illustration">…</div>
			</div>
			<header class="resourceCard-layout-header">
				<h3 class="resourceCard-layout-header-title">
					<a href="#" class="resourceCard-layout-header-title-action">Titre</a>
				</h3>
			</header>
			<div class="resourceCard-layout-content">Contenu</div>
		</div>
	</section>
</div>
```

Après :

```html
<div class="card2Wrapper mod-grid">
	<div class="card2Wrapper-list" role="list">
		<div class="card2" role="listitem">
			<div class="card2-illustration">…</div>
			<h3 class="card2-heading">
				<a href="#" class="card2-heading-action">Titre</a>
			</h3>
			<div class="card2-content">Contenu</div>
		</div>
	</div>
</div>
```

- Card n'a pas de niveau `layout`, `before` ni `header` : l'illustration, le titre et le contenu sont des enfants directs de `.card2`, dans cet ordre.
- Dans un wrapper, les cartes sont dans une `div.card2Wrapper-list` avec `role="list"`, et chaque carte porte `role="listitem"`.
- Le niveau du titre ne change pas (`h3` reste `h3`). Une classe typographique sur le titre (`pr-u-h3`…) est retirée : `.card2-heading` porte la sienne.
- Une carte sans illustration n'a pas de `.card2-illustration`. Une carte sans contenu garde une `.card2-content` vide ou n'en a pas.

## Classes

| ResourceCard | Card |
|---|---|
| `.resourceCardWrapper` | `.card2Wrapper`, avec une `.card2Wrapper-list` (`role="list"`) autour des cartes |
| `.resourceCardWrapper.mod-grid` | `.card2Wrapper.mod-grid` |
| `.resourceCardWrapper.mod-S` | `.card2Wrapper.mod-S` |
| `.resourceCard` | `.card2` (`role="listitem"` dans un wrapper) |
| `.resourceCard.mod-S` | `.card2.mod-S` |
| `.resourceCard-layout` | — (retirée, ses enfants remontent dans `.card2`) |
| `.resourceCard-layout-before` | — (retirée) |
| `.resourceCard-layout-before-illustration` | `.card2-illustration` |
| `.resourceCard-layout-header` | — (retirée) |
| `.resourceCard-layout-header-title` | `.card2-heading` |
| `.resourceCard-layout-header-title-action` | `.card2-heading-action` |
| `.resourceCard-layout-content` | `.card2-content` |

## Cartes laissées telles quelles

Comme dans le schematic, une carte reste en ResourceCard (et son wrapper avec elle) si elle a :

| Dans le HTML | Raison |
|---|---|
| Pas de `.resourceCard-layout-header-title-action`, ou autre chose qu'elle dans le titre | `title without action`, `other content in the title` |
| `.resourceCard-layout-header-title-action.is-disabled`, ou un `button` `disabled` | `disabled action` |
| `.resourceCard-layout-after` | `side action` |
| `.resourceCard-layout-header-infos` | `infos` |
| `.resourceCard.mod-grid` hors wrapper | `grid on the card` |
| `.resourceCard-layout-before-button` (poignée), `cdkDrag` | `drag and drop` |

## Variables CSS

Seules ces variables ont un équivalent. Les autres (`borderRadius`, `before-backgroundColor`, `layout-content-*`, `layout-after-*`, `layout-header-alignItems`, `layout-header-flexDirection`, `layout-header-paddingBlockEnd`, `layout-before-illustration-minSize`, `resourceCardWrapper-*`) n'en ont pas : proposer de supprimer la surcharge.

| ResourceCard | Card |
|---|---|
| `--components-resourceCard-color` | `--components-card2-color` |
| `--components-resourceCard-before-inset` | `--components-card2-before-inset` |
| `--components-resourceCard-before-boxShadow` | `--components-card2-before-boxShadow` |
| `--components-resourceCard-layout-alignItems` | `--components-card2-alignItems` |
| `--components-resourceCard-layout-gridTemplate` | `--components-card2-gridTemplate`, à réécrire : les zones sont `illustration`, `heading` et `content` |
| `--components-resourceCard-layout-header-title-font` | `--components-card2-heading-font` |
| `--components-resourceCard-layout-header-title-action-color` | `--components-card2-heading-action-color` |
| `--components-resourceCard-layout-header-title-action-cursor` | `--components-card2-heading-action-cursor` |
| `--components-resourceCard-layout-header-paddingBlockStart` | `--components-card2-heading-paddingBlockStart` (0 par défaut, contre 50 dans ResourceCard) |
