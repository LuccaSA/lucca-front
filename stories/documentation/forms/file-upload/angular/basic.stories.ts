import { generateInputs, intlArgType, setStoryOptions, mergeArgTypes } from '@/helpers/stories';

import { HttpErrorResponse, HttpStatusCode, provideHttpClient } from '@angular/common/http';
import { Injectable, LOCALE_ID, Pipe, PipeTransform, signal } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FILE_UPLOAD_SIZE, FileEntry, FileEntryComponent, FileEntryWrapperComponent, luFileUploadTranslations, MultiFileUploadComponent, SingleFileUploadComponent } from '@lucca-front/ng/file-upload';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { LuInputDirective } from '@lucca-front/ng/input';
import { TagComponent } from '@lucca-front/ng/tag';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { map, Observable, switchMap, throwError, timer } from 'rxjs';

type LuccaFileUploadResultId = string;

export interface LuccaFileUploadError {
	status: HttpStatusCode;
	detail: string;
}

export interface LuccaFileUploadResult {
	id: LuccaFileUploadResultId;
	name: string;
	contentLength: number;
	contentType: string;
	extension: string;
	createdAt: string;
	deletedAt: string | null;
	totalPages: number;
}

type FileUploadSuccess<TResult> = {
	file: File;
	result: TResult;
	progress: 100;
	state: 'success';
};

type FileUploadError = {
	file: File;
	error: LuccaFileUploadError | null;
	progress: number;
	state: 'error';
};

export type FileUpload<TResult> =
	| {
			file: File;
			progress: number;
			state: 'loading';
	  }
	| FileUploadSuccess<TResult>
	| FileUploadError;

type ErrorSettings = 'none' | 'partial' | 'all';

@Pipe({
	name: 'fileUploadToLFEntry',
})
class FileUploadToLFEntryPipe implements PipeTransform {
	transform<TResult>(upload: FileUpload<TResult>): FileEntry {
		if (!upload) {
			return null;
		}
		return {
			name: upload.file.name,
			size: upload.file.size,
			type: upload.file.type,
		};
	}
}

@Injectable({
	providedIn: 'root',
})
class MockFileUploadService {
	errorSettings: ErrorSettings = 'none';
	callNumber = 0;

	uploadFile(file: File): Observable<LuccaFileUploadResult> {
		const base = timer(2500);
		this.callNumber++;
		if (this.errorSettings === 'none' || (this.errorSettings === 'partial' && this.callNumber % 2 === 0)) {
			return base.pipe(
				map(() => ({
					id: 'mockId',
					name: file.name,
					contentLength: file.size,
					contentType: file.type,
					createdAt: new Date().toISOString(),
					deletedAt: null,
					totalPages: 0,
					extension: file.name.substring(file.name.lastIndexOf('.')),
				})),
			);
		} else {
			return base.pipe(
				switchMap(() =>
					throwError(
						() =>
							new HttpErrorResponse({
								error: {
									status: 400,
									detail: 'Virus détecté dans le fichier.',
								} as LuccaFileUploadError,
							}),
					),
				),
			);
		}
	}
}

const meta = {
	title: 'Documentation/File/FileUpload/Angular/Basic',
	argTypes: {
		size: {
			options: setStoryOptions(FILE_UPLOAD_SIZE),
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du composant.',
			table: { category: 'inputs' },
		},
		fileMaxSize: {
			description: 'Limite le poids des fichiers importables (en octets).',
			control: {
				type: 'number',
			},
			table: { category: 'inputs', defaultValue: { summary: '80 Mo' } },
		},
		illustration: {
			options: ['invoice', 'picture', 'paper'],
			control: {
				type: 'select',
			},
			description: 'Modifie l’illustration de l’icône dans la zone de drop. La valeur <code>paper</code> est dépréciée au profit de <code>invoice</code>.',
			table: { category: 'inputs', defaultValue: { summary: 'invoice' } },
		},
		media: {
			description: 'Affiche les fichiers importés avec une mise en forme adaptée aux visuels.',
			table: { category: 'inputs (file-entry)' },
		},
		displayFileName: {
			description: 'Affiche le nom des fichiers importés sous l’image en vue <code>media</code>.',
			table: { category: 'inputs (file-entry)' },
		},
		structure: {
			description: 'Augmente le border-radius du champ pour l’utiliser en élément de structure.',
			table: { category: 'inputs' },
		},
		buttonFilled: {
			description: 'Affiche le bouton comme action principale de la page.',
			if: { arg: 'size', truthy: true },
			table: { category: 'inputs' },
		},
		accept: {
			control: {
				type: 'object',
			},
			description: 'Liste des formats de fichiers acceptés.',
			table: { category: 'inputs' },
		},
		required: {
			description: 'Rend le champ obligatoire dans le <code>lu-form-field</code> parent.',
			table: { category: 'inputs' },
		},
		AItag: {
			description: '[Story] Ajoute un tag AI au contenu du composant.',
			table: { category: 'story' },
		},
		filePicked: {
			description: 'Événement déclenché pour chaque fichier sélectionné ou déposé.',
			action: 'filePicked',
			control: false,
			table: { category: 'outputs', type: { summary: 'File' } },
		},
		intl: intlArgType(luFileUploadTranslations, 'LuFileUploadLabel'),
	},
	decorators: [
		moduleMetadata({
			imports: [
				MultiFileUploadComponent,
				SingleFileUploadComponent,
				FormFieldComponent,
				TextInputComponent,
				LuInputDirective,
				ButtonComponent,
				FileUploadToLFEntryPipe,
				FileEntryComponent,
				FileEntryWrapperComponent,
				TagComponent,
			],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
		applicationConfig({ providers: [provideHttpClient()] }),
	],
} as Meta;

export default meta;

export const Multi = {
	render: (args) => {
		const argTypes = meta.argTypes;
		const { media, size, displayFileName, accept, filePicked, ...mainArgs } = args;
		const service = new MockFileUploadService();
		const uploads = signal([] as FileUpload<LuccaFileUploadResult>[]);
		const fileUploadFeature = {
			uploadFiles: (files: File[]) => {
				uploads.set([
					...uploads(),
					{
						file: files[0],
						progress: 20,
						state: 'loading',
					},
				]);

				service.uploadFile(files[0]).subscribe({
					next: (result) => {
						uploads.set([...uploads().filter(({ file }) => file !== files[0]), { file: files[0], result, progress: 100, state: 'success' }]);
					},
					error: (error) => {
						uploads.set([
							...uploads().filter(({ file }) => file !== files[0]),
							{
								file: files[0],
								error: error.error,
								progress: 100,
								state: 'error',
							},
						]);
					},
				});
			},
			fileUploads: uploads,
		};
		const previewCache = new Map<File, string>();
		const mediaParam = media ? ` media` : ``;
		const displayFileNameParam = displayFileName && media ? ` displayFileName` : ``;
		const sizeLFileUploadParam = size ? ` size="L"` : ``;
		const sizeLFileEntryParam = media ? `` : sizeLFileUploadParam;

		if (args.AItag) {
			return {
				props: {
					fileUploadFeature,
					accept,
					filePicked,
					deleteFile: (upload: FileUpload<LuccaFileUploadResult>) => {
						uploads.set([...uploads().filter(({ file: f }) => f !== upload.file)]);
					},
					getPreviewUrl: (fileUpload: FileUpload<LuccaFileUploadResult>) => {
						if (!fileUpload) {
							return null;
						}
						if (previewCache.has(fileUpload.file)) {
							return previewCache.get(fileUpload.file);
						} else if (fileUpload.state !== 'error' && fileUpload.file.type.startsWith('image/')) {
							const url = URL.createObjectURL(fileUpload.file);
							previewCache.set(fileUpload.file, url);
							return url;
						}
						return null;
					},
				},
				template: `<lu-form-field label="Label">
		<lu-multi-file-upload${sizeLFileUploadParam}${generateInputs(mainArgs, argTypes)} [accept]="accept" (filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])">
			<lu-tag icon="weatherStars" label="Scan intelligent" AI />
		</lu-multi-file-upload>
	</lu-form-field>
	<lu-file-entry-wrapper>
		@for(fileUpload of fileUploadFeature.fileUploads(); track $index) {
			<lu-file-entry${sizeLFileEntryParam}${displayFileNameParam}${mediaParam} [entry]="fileUpload | fileUploadToLFEntry" [state]="fileUpload.state" [previewUrl]="getPreviewUrl(fileUpload)" [inlineMessageError]="fileUpload.error?.detail" (deleteFile)="deleteFile(fileUpload)" />
		}
	</lu-file-entry-wrapper>`,
			};
		} else {
			return {
				props: {
					fileUploadFeature,
					accept,
					filePicked,
					deleteFile: (upload: FileUpload<LuccaFileUploadResult>) => {
						uploads.set([...uploads().filter(({ file: f }) => f !== upload.file)]);
					},
					getPreviewUrl: (fileUpload: FileUpload<LuccaFileUploadResult>) => {
						if (!fileUpload) {
							return null;
						}
						if (previewCache.has(fileUpload.file)) {
							return previewCache.get(fileUpload.file);
						} else if (fileUpload.state !== 'error' && fileUpload.file.type.startsWith('image/')) {
							const url = URL.createObjectURL(fileUpload.file);
							previewCache.set(fileUpload.file, url);
							return url;
						}
						return null;
					},
				},
				template: `<lu-form-field label="Label">
	<lu-multi-file-upload${sizeLFileUploadParam}${generateInputs(mainArgs, argTypes)} [accept]="accept" (filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])" />
</lu-form-field>
<lu-file-entry-wrapper>
	@for(fileUpload of fileUploadFeature.fileUploads(); track $index) {
		<lu-file-entry${sizeLFileEntryParam}${displayFileNameParam}${mediaParam} [entry]="fileUpload | fileUploadToLFEntry" [state]="fileUpload.state" [previewUrl]="getPreviewUrl(fileUpload)" [inlineMessageError]="fileUpload.error?.detail" (deleteFile)="deleteFile(fileUpload)" />
	}
</lu-file-entry-wrapper>`,
			};
		}
	},
	args: {
		media: false,
		displayFileName: false,
		fileMaxSize: 5000000,
		illustration: 'invoice',
		structure: false,
		buttonFilled: false,
		required: false,
		accept: [
			{
				format: 'image/*',
				name: 'tous les formats d’images',
			},
		],
		AItag: false,
	},
};

export const Single = {
	render: (args) => {
		const argTypes = mergeArgTypes(meta.argTypes, Single.argTypes);
		const multi = Multi.render(args);
		const { size, displayFileName, accept, filePicked, ...mainArgs } = args;

		// En Single, le FileEntry est toujours en taille L ; l'aperçu média n'existe qu'à size="L".
		const isLarge = !!size;
		const entryAttrs = `size="L"${isLarge ? ` media` : ``}${isLarge && displayFileName ? ` displayFileName` : ``}`;
		const sizeLFileUploadParam = size ? ` size="L"` : ``;
		const fileEntry = `<lu-file-entry-wrapper>
			<lu-file-entry ${entryAttrs} [entry]="fileUpload | fileUploadToLFEntry" [state]="fileUpload.state" [previewUrl]="getPreviewUrl(fileUpload)" [inlineMessageError]="fileUpload.error?.detail" (deleteFile)="deleteFile(fileUpload)" />
		</lu-file-entry-wrapper>`;
		if (args.AItag) {
			return {
				props: multi.props,
				template: `@let fileUpload = fileUploadFeature.fileUploads()[0];
<lu-form-field label="Label">
	@if (fileUpload) {
		${fileEntry}
	} @else {
		<lu-single-file-upload${sizeLFileUploadParam}${generateInputs(mainArgs, argTypes)} [accept]="accept" (filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])">
			<lu-tag icon="weatherStars" label="Scan intelligent" AI />
		</lu-single-file-upload>
	}
</lu-form-field>`,
			};
		} else {
			return {
				props: multi.props,
				template: `@let fileUpload = fileUploadFeature.fileUploads()[0];
<lu-form-field label="Label">
	@if (fileUpload) {
		${fileEntry}
	} @else {
		<lu-single-file-upload${sizeLFileUploadParam}${generateInputs(mainArgs, argTypes)} [accept]="accept" (filePicked)="filePicked($event); fileUploadFeature.uploadFiles([$event])" />
	}
</lu-form-field>`,
			};
		}
	},
	argTypes: {
		// En Single, le mode media découle de la taille : le contrôle n'a pas lieu d'être.
		media: { table: { disable: true } },
	},
	args: {
		accept: [
			{
				format: 'image/*',
				name: 'tous les formats d’images',
			},
		],
		fileMaxSize: 5000000,
		illustration: 'invoice',
		displayFileName: false,
		structure: false,
		buttonFilled: false,
		required: false,
		AItag: false,
	},
};
