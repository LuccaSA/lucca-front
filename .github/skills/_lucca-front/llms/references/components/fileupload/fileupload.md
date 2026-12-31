# fileupload

**Sommaire**

- Import
- Basic Usage
- API Reference
  - FileDropzoneComponent (component)
  - FileEntryComponent (component)
  - FileEntryWrapperComponent (component)
  - MultiFileUploadComponent (component)
  - SingleFileUploadComponent (component)
  - Injection tokens
- Related files
- Changelog
  - 22.0.5
  - 22.0.0
  - Notes de release (ZeroHeight)

> File upload: drop zone and list of uploaded files (`@lucca-front/ng/file-upload`).

## Import

```typescript
import { FileDropzoneComponent, FileEntryComponent, FileEntryWrapperComponent, MultiFileUploadComponent, SingleFileUploadComponent } from '@lucca-front/ng/file-upload';
```

## Basic Usage

```html
<lu-form-field label="Label"> <lu-multi-file-upload fileMaxSize="5000000" [accept]="accept" (filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])" />
</lu-form-field>
<lu-file-entry-wrapper> @for(fileUpload of fileUploadFeature.fileUploads(); track $index) { <lu-file-entry [entry]="fileUpload | fileUploadToLFEntry" [state]="fileUpload.state" [previewUrl]="getPreviewUrl(fileUpload)" [inlineMessageError]="fileUpload.error?.detail" (deleteFile)="deleteFile(fileUpload)" /> }
</lu-file-entry-wrapper>
```

## API Reference

### FileDropzoneComponent (component)

**Selector:** `lu-file-dropzone`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `accept` | `accept` | `Array<{
			format: string;
			name?: string;
		}>` | `[]` | — | — | Liste des formats de fichiers acceptés. |
| `structure` | `structure` | `boolean` | `false` | — | `luBooleanAttribute` | Augmente le border-radius du champ pour l’utiliser en élément de structure. |
| `fileMaxSize` | `fileMaxSize` | `unknown` | `80 * MEGA_BYTE` | — | `luNumberAttribute` | Limite le poids des fichiers importables (en octets). |
| `size` | `size` | `FileUploadSize \| null` | `null` | — | — | Modifie la taille du composant. |
| `password` | `password` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `illustration` | `illustration` | `/** @deprecated use 'invoice' instead */
		'paper' \| 'picture' \| 'invoice'` | `'invoice'` | — | — | Modifie l’illustration de l’icône dans la zone de drop. La valeur paper est dépréciée au profit de invoice. |
| `required` | `required` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `buttonFilled` | `buttonFilled` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche le bouton comme action principale de la page. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `filePicked` | `filePicked` | `File` | — |

### FileEntryComponent (component)

**Selector:** `lu-file-entry`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `state` | `state` | `'success' \| 'loading' \| 'error' \| 'default'` | `'default'` | — | — | — |
| `displayFileName` | `displayFileName` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche le nom des fichiers importés sous l’image en vue media. |
| `structure` | `structure` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `inlineMessageError` | `inlineMessageError` | `string \| null` | `null` | — | — | — |
| `entry` | `entry` | `FileEntry` | — | ✅ | — | — |
| `size` | `size` | `FileEntrySize \| null` | `null` | — | — | — |
| `iconOverride` | `iconOverride` | `string` | `''` | — | — | — |
| `downloadURL` | `downloadURL` | `string` | `''` | — | — | — |
| `openInNewTab` | `openInNewTab` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `password` | `password` | `string` | `''` | — | — | — |
| `media` | `media` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche les fichiers importés avec une mise en forme adaptée aux visuels. |
| `previewUrl` | `previewUrl` | `string` | `''` | — | — | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `passwordChange` | `passwordChange` | `void` | — |
| `deleteFile` | `deleteFile` | `void` | — |

### FileEntryWrapperComponent (component)

**Selector:** `lu-file-entry-wrapper`

### MultiFileUploadComponent (component)

**Selector:** `lu-multi-file-upload`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `accept` | `accept` | `Array<{
			format: string;
			name?: string;
		}>` | `[]` | — | — | Liste des formats de fichiers acceptés. |
| `structure` | `structure` | `boolean` | `false` | — | `luBooleanAttribute` | Augmente le border-radius du champ pour l’utiliser en élément de structure. |
| `fileMaxSize` | `fileMaxSize` | `unknown` | `80 * MEGA_BYTE` | — | `luNumberAttribute` | Limite le poids des fichiers importables (en octets). |
| `size` | `size` | `FileUploadSize \| null` | `null` | — | — | Modifie la taille du composant. |
| `password` | `password` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `illustration` | `illustration` | `/** @deprecated use 'invoice' instead */
		'paper' \| 'picture' \| 'invoice'` | `'invoice'` | — | — | Modifie l’illustration de l’icône dans la zone de drop. La valeur paper est dépréciée au profit de invoice. |
| `required` | `required` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `buttonFilled` | `buttonFilled` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche le bouton comme action principale de la page. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `filePicked` | `filePicked` | `File` | — |

### SingleFileUploadComponent (component)

**Selector:** `lu-single-file-upload`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `accept` | `accept` | `Array<{
			format: string;
			name?: string;
		}>` | `[]` | — | — | Liste des formats de fichiers acceptés. |
| `structure` | `structure` | `boolean` | `false` | — | `luBooleanAttribute` | Augmente le border-radius du champ pour l’utiliser en élément de structure. |
| `fileMaxSize` | `fileMaxSize` | `unknown` | `80 * MEGA_BYTE` | — | `luNumberAttribute` | Limite le poids des fichiers importables (en octets). |
| `size` | `size` | `FileUploadSize \| null` | `null` | — | — | Modifie la taille du composant. |
| `password` | `password` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `illustration` | `illustration` | `/** @deprecated use 'invoice' instead */
		'paper' \| 'picture' \| 'invoice'` | `'invoice'` | — | — | Modifie l’illustration de l’icône dans la zone de drop. La valeur paper est dépréciée au profit de invoice. |
| `required` | `required` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `buttonFilled` | `buttonFilled` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche le bouton comme action principale de la page. |
| `entry` | `entry` | `FileEntry \| null` | `null` | — | — | — |
| `state` | `state` | `'loading' \| 'success' \| 'error' \| 'default'` | `'default'` | — | — | — |
| `inlineMessageError` | `inlineMessageError` | `string \| null` | `null` | — | — | — |
| `previewUrl` | `previewUrl` | `string \| null` | `null` | — | — | — |
| `displayFileName` | `displayFileName` | `boolean` | `false` | — | `luBooleanAttribute` | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `filePicked` | `filePicked` | `File` | — |
| `deleteFile` | `deleteFile` | `void` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_FILE_UPLOAD_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./fileupload.component.md)
- 🎨 [Design guidelines](./fileupload.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-file-fileupload-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.5

+ token `LU_FILE_UPLOAD_TRANSLATIONS` : unknown

### 22.0.0

+ component `FileEntryWrapperComponent` (lu-file-entry-wrapper)
`FileDropzoneComponent` :
  ~ `structure` : transform booleanAttribute → luBooleanAttribute
  ~ `fileMaxSize` : number → unknown, transform ∅ → luNumberAttribute
  ~ `password` : transform booleanAttribute → luBooleanAttribute
  ~ `required` : transform booleanAttribute → luBooleanAttribute
  ~ `buttonFilled` : transform booleanAttribute → luBooleanAttribute
`FileEntryComponent` :
  + `structure` : boolean
  ~ `displayFileName` : transform booleanAttribute → luBooleanAttribute
  ~ `openInNewTab` : transform booleanAttribute → luBooleanAttribute
  ~ `media` : transform booleanAttribute → luBooleanAttribute
`MultiFileUploadComponent` :
  ~ `structure` : transform booleanAttribute → luBooleanAttribute
  ~ `fileMaxSize` : number → unknown, transform ∅ → luNumberAttribute
  ~ `password` : transform booleanAttribute → luBooleanAttribute
  ~ `required` : transform booleanAttribute → luBooleanAttribute
  ~ `buttonFilled` : transform booleanAttribute → luBooleanAttribute
`SingleFileUploadComponent` :
  ~ `structure` : transform booleanAttribute → luBooleanAttribute
  ~ `fileMaxSize` : number → unknown, transform ∅ → luNumberAttribute
  ~ `password` : transform booleanAttribute → luBooleanAttribute
  ~ `required` : transform booleanAttribute → luBooleanAttribute
  ~ `buttonFilled` : transform booleanAttribute → luBooleanAttribute
  ~ `displayFileName` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.1.4

##### Fixed

- `lu-file-entry`: the loading state uses `lu-loading`, so it no longer needs the `loading` styles to be imported by the application.

#### 22.0.6

##### Fixed

- `type` and `size` of a `FileEntry` now accept `null`, and `lu-file-entry` no longer displays them when they are `null`.

#### 22.0.0

##### Added

- `lu-file-entry-wrapper` component to group several `lu-file-entry` in a single display block.
- `structure` input on `lu-multi-file-upload`, to display the structured variant already available on `lu-single-file-upload`.

##### Changed

- `size` input of the file upload components and of `lu-file-entry` now accepts `L` instead of `S`: the compact variant became the default (unset) size and `L` is the large one. `FILE_UPLOAD_SIZE` and `FILE_ENTRY_SIZE` are updated accordingly.
- `lu-single-file-upload` no longer renders the uploaded file itself; display a `lu-file-entry` next to it instead. Its former `entry`, `state`, `previewUrl`, `inlineMessageError` and `displayFileName` inputs and `deleteFile` output remain exposed but no longer affect rendering.

#### 21.3.1

##### Added

- `openInNewTab` input on `lu-file-entry` to open the `downloadURL` in a new tab.

##### Fixed

- Icon preview of `lu-file-entry`.

#### 21.3.0

##### Added

- `FILE_ENTRY_STATE`, `FILE_ENTRY_SIZE`, `FILE_UPLOAD_STATE` and `FILE_UPLOAD_SIZE` constants, together with their matching types, are now publicly exported and used to type the `state` and `size` inputs.

#### 21.2.2

##### Fixed

- File size is displayed even when it equals `0`.

#### 21.2.0

##### Added

- Content slot to display a tag next to the file.
- `media` and `size` of a `lu-file-entry` can now be left undefined.

#### 21.1.4

##### Fixed

- Divider rendering between file entries.

#### 21.1.2

##### Added

- `buttonFilled` input to render the upload button with the filled style instead of the outlined one.

#### 21.1.0

##### Added

- `formatFileSize` function is now publicly exported.

##### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

##### Fixed

- The displayed file type now matches the actual file.

#### 20.3.1

##### Fixed

- Typing of the `state` input.

#### 19.3.0

##### Added

- `lu-single-file-upload`, `lu-multi-file-upload`, `lu-file-dropzone` and `lu-file-entry` components, with the `accept`, `fileMaxSize`, `required`, `state`, `size`, `illustration`, `iconOverride`, `displayFileName`, `downloadURL`, `previewUrl`, `password`, `inlineMessageError` and `intl` inputs, plus the `filePicked`, `deleteFile` and `passwordChange` outputs.
