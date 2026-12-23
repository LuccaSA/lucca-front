# fileupload — Code & Implementation

**Sommaire**

- Angular
- Mise en place
  - Utilisation
  - Single File Upload
  - Layout of the entries
  - Details
  - Basic

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-file-fileupload-angular-basic--docs)

## Angular

Les stories "Single file" et "Multiple files" simulent un usage avec Lucca Files. Consultez la section Mise en place en bas de page pour vous aider lors de l'implémentation.

## Mise en place

FileUpload is a component designed to manage file uploads. It aims to standardize both the technical and visual
approaches to file uploads.

### Utilisation

For the purely visual and interactive part, you'll need `lu-single-file-upload` if you only want to manage
one file at a time, or `lu-multiple-file-upload` if you want to manage multiple files at once.

Both of these components come from `@lucca-front/ng/file-upload`.

In both components, simply connect to the `filePicked` event to retrieve the files sent by the user, these are of
the native Javascript File type, and each file will emit an event. In the case of multiple selections, an event
will be emitted per file.

Then, you'll just need to manage the upload of these files via LuccaFiles for most cases.

Once the files are sent, the display management changes depending on the approach, single or multi.

### Single File Upload

Just like the multi variant, you render the `lu-file-entry` yourself, as a sibling of
`lu-single-file-upload` rather than projected inside it. The single variant only ever holds one
file, so once it's uploaded you hide the dropzone and show the entry in its place — you own that
toggle, the component does not do it for you.

### Layout of the entries

`lu-file-entry-wrapper` (from `@lucca-front/ng/file-upload`) is the container laying out the
`lu-file-entry`. It replaces the former `fileEntryDisplayWrapper` CSS class, collapses itself when it holds no entry,
and handles the spacing with a preceding `lu-form-field` containing a file upload. Use it in both the single and the
multi variants.

### Details

In both cases, `fileUploadFeature` is simply the SignalStore provided by `@lucca/cdk` for interactions with LuccaFiles,
`luFileEntry` is a pipe that transforms a `FileUpload` into a `LuccaFileEntry`.

It's also possible to specify a list of accepted files, solely for UX purposes, as the file type is not enforced by the
browser in any way, this list is an `Array<{ format: string; name?: string; }>`, `name` being used for display only.

### Basic

Component selector : `lu-single-file-upload`

Component selector : `lu-multi-file-upload`

```js
import { SingleFileUploadComponent } from '@lucca-front/ng/file-upload';
import { MultiFileUploadComponent } from '@lucca-front/ng/file-upload';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FileEntryComponent, FileEntryWrapperComponent } from '@lucca-front/ng/file-upload';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { LuInputDirective } from '@lucca-front/ng/input';
import { TagComponent } from '@lucca-front/ng/tag';
```

```html
<lu-form-field label="Label">
	<lu-multi-file-upload
		fileMaxSize="5000000"
		[accept]="accept"
		(filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])"
	/>
</lu-form-field>
<lu-file-entry-wrapper>
	@for (fileUpload of fileUploadFeature.fileUploads(); track $index) {
		<lu-file-entry
			[entry]="fileUpload | fileUploadToLFEntry"
			[state]="fileUpload.state"
			[previewUrl]="getPreviewUrl(fileUpload)"
			[inlineMessageError]="fileUpload.error?.detail"
			(deleteFile)="deleteFile(fileUpload)"
		/>
	}
</lu-file-entry-wrapper>
```

```html
@let fileUpload = fileUploadFeature.fileUploads()[0];
<lu-form-field label="Label">
	@if (fileUpload) {
		<lu-file-entry-wrapper>
			<lu-file-entry
				size="L"
				[entry]="fileUpload | fileUploadToLFEntry"
				[state]="fileUpload.state"
				[previewUrl]="getPreviewUrl(fileUpload)"
				[inlineMessageError]="fileUpload.error?.detail"
				(deleteFile)="deleteFile(fileUpload)"
			/>
		</lu-file-entry-wrapper>
	} @else {
		<lu-single-file-upload
			fileMaxSize="5000000"
			[accept]="accept"
			(filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])"
		/>
	}
</lu-form-field>
```
