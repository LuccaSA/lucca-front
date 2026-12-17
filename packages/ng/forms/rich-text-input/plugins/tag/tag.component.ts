import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, forwardRef, inject, input, OnDestroy, signal, TemplateRef, viewChild, viewChildren, ViewContainerRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { mergeRegister } from '@lexical/utils';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ChipComponent } from '@lucca-front/ng/chip';
import { intlInputOptions, isNotNil } from '@lucca-front/ng/core';
import { LuOptionDirective, LuOptionGroupDirective } from '@lucca-front/ng/core-select';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { IconComponent } from '@lucca/prisme/icon';
import { $getNodeByKey, $getRoot, $getSelection, type Klass, type LexicalEditor, type LexicalNode, type NodeKey, SKIP_DOM_SELECTION_TAG } from 'lexical';
import { RICH_TEXT_PLUGIN_COMPONENT, RichTextPluginComponent } from '../../rich-text-input.component';
import { INITIAL_UPDATE_TAG, LexicalNodeView, LexicalNodeViews } from '../../utils';
import { LU_RICH_TEXT_INPUT_TRANSLATIONS } from '../../rich-text-input.translate';
import { $createTagNode, $isTagNode, TagNode } from './tag-node';
import type { Tag } from './tag.model';
import { FilterPillComponent } from '@lucca-front/ng/filter-pills';

const areSetsEqual = (a: Set<string>, b: Set<string>): boolean => a.size === b.size && [...a].every((value) => b.has(value));

@Component({
	selector: 'lu-rich-text-plugin-tag',
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './tag.component.html',
	styleUrl: './tag.component.scss',
	imports: [ButtonComponent, ChipComponent, IconComponent, LuSimpleSelectInputComponent, LuOptionGroupDirective, LuOptionDirective, ReactiveFormsModule, FilterPillComponent],
	providers: [
		LexicalNodeViews,
		{
			provide: RICH_TEXT_PLUGIN_COMPONENT,
			useExisting: forwardRef(() => RichTextPluginTagComponent),
		},
	],
})
export class RichTextPluginTagComponent implements RichTextPluginComponent, OnDestroy {
	readonly #viewContainerRef = inject(ViewContainerRef);
	readonly #nodeViews = inject(LexicalNodeViews);
	readonly intl = input(...intlInputOptions(LU_RICH_TEXT_INPUT_TRANSLATIONS));

	readonly tags = input.required<Tag[]>();
	readonly isDisabled = signal(false);
	readonly focusIndex = signal<number>(0);

	readonly tagNodeTemplate = viewChild.required('tagNodeTemplate', { read: TemplateRef });
	readonly focusableElements = viewChildren('focusable', { read: ElementRef });
	readonly addTagButton = viewChild('addButton', { read: ElementRef });
	readonly primaryTags = computed(() => this.tags().filter((t) => !t.secondary));
	readonly secondaryTags = computed(() => this.tags().filter((t) => t.secondary));
	readonly filteredSecondaryTags = computed(() => {
		const search = this.#normalize(this.tagSearch());
		return this.secondaryTags().filter((t) => {
			const description = t.description ? this.#normalize(t.description) : '';
			return !search || description.includes(search);
		});
	});
	readonly secondaryHasGroup = computed(() => this.secondaryTags().some((s) => isNotNil(s.group)));
	readonly tagSearch = signal<string>('');
	readonly selectedTagControl = new FormControl<Tag | null>(null);

	// Anchor the dropdown to the trigger button, opening below it (flipping above if there isn't room).
	readonly popoverPositions: ConnectionPositionPair[] = [
		new ConnectionPositionPair({ originX: 'start', originY: 'bottom' }, { overlayX: 'start', overlayY: 'top' }, -4, 0),
		new ConnectionPositionPair({ originX: 'start', originY: 'top' }, { overlayX: 'start', overlayY: 'bottom' }, -4, 0),
	];

	editor: LexicalEditor | null = null;

	readonly #tagNodeKeys = signal(new Set<NodeKey>());

	#registeredCommands = () => {};

	constructor() {
		// Listen for new partial tag nodes and update their descriptions
		effect(() => {
			const tags = this.tags();
			// filter out previously recorded nodes
			const nodes = this.#tagNodeKeys();
			const isDisabled = this.isDisabled();

			this.editor?.update(
				() => {
					nodes.forEach((node) => {
						const tagNode = $getNodeByKey(node);
						if (!$isTagNode(tagNode)) {
							return;
						}
						const tag = tags.find((t) => t.key === tagNode.getTagKey());
						if (tag) {
							tagNode.setTagDescription(tag.description ?? '').setDisabled(isDisabled);
						} else {
							tagNode.remove();
						}
					});
				},
				{ tag: [SKIP_DOM_SELECTION_TAG, INITIAL_UPDATE_TAG] },
			);
		});

		this.selectedTagControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((tag) => {
			if (tag) {
				this.selectedTagControl.reset();
				this.insertTag(tag);
			}
		});
	}

	setEditorInstance(editor: LexicalEditor): void {
		this.editor = editor;

		this.#registeredCommands = mergeRegister(
			this.#nodeViews.register(this.editor, TagNode, (node) => this.#renderTag(node)),
			// listen for new partial tag nodes (coming from formatters)
			this.editor.registerMutationListener(
				TagNode,
				(mutations) => {
					const newNodes = new Set<NodeKey>(this.#tagNodeKeys());
					this.editor?.read(() => {
						mutations.forEach((m, k) => {
							if (m === 'created') {
								newNodes.add(k);
							} else if (m === 'destroyed') {
								newNodes.delete(k);
							}
						});
						if (!areSetsEqual(newNodes, this.#tagNodeKeys())) {
							this.#tagNodeKeys.set(newNodes);
						}
					});
				},
				{ skipInitialization: true },
			),
		);
	}

	getLexicalNodes(): Klass<LexicalNode>[] {
		return [TagNode];
	}

	insertTag(tag: Tag): void {
		this.editor?.update(() => {
			let selection = $getSelection();
			if (!selection) {
				selection = $getRoot().selectEnd();
			}
			const node = $createTagNode(tag.key, tag.description);
			selection.insertNodes([node]);
		});
	}

	removeTag(nodeKey: NodeKey): void {
		this.editor?.update(() => {
			$getNodeByKey(nodeKey)?.remove();
		});
	}

	setDisabledState(isDisabled: boolean): void {
		this.isDisabled.set(isDisabled);
	}

	focus() {
		// When receiving focus from the rich text input, focus the first tag button
		this.focusIndex.set(0);
		(this.focusableElements().at(0) as ElementRef<HTMLButtonElement>).nativeElement.focus();
	}

	focusTag(event: Event, direction: -1 | 1) {
		event.stopPropagation();

		this.focusIndex.update((v) => (v + direction) % this.focusableElements().length);
		(this.focusableElements().at(this.focusIndex()) as ElementRef<HTMLButtonElement>).nativeElement.focus();
	}

	ngOnDestroy() {
		this.#registeredCommands();
	}

	// Always a new view, stale ones are destroyed by `LexicalNodeViews`
	#renderTag(node: TagNode): LexicalNodeView {
		const context = { key: node.getKey(), label: node.getTagDescription() ?? node.getTagKey(), disabled: node.getDisabled() };
		const view = this.#viewContainerRef.createEmbeddedView(this.tagNodeTemplate(), context);
		view.detectChanges();
		return { element: view.rootNodes[0] as HTMLElement, view };
	}

	groupByTagGroup(tag: Tag) {
		return tag.group;
	}

	#normalize(str: string): string {
		return str
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();
	}
}
