import { computed, Directive, forwardRef, inject, Signal } from '@angular/core';
import { ALuSelectInputComponent, TreeChildrenInclusion, TreeGenerator, TreeNode, ɵLU_OPTION_TRANSLATIONS, ɵluOptionTranslations } from '@lucca-front/ng/core-select';
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
import { ILuDepartment } from '@lucca-front/ng/department';
import { LuDynamicDepartmentDisplayerComponent } from './dynamic-department-displayer.component';
import { LU_CORE_SELECT_DYNAMIC_DEPARTMENT_TRANSLATIONS } from './dynamic-department.translate';
import { LuDynamicDepartment } from './models';

/** The actions of a parent row, named after departments rather than parents and children. */
function optionTranslations() {
	const departments = inject(LU_CORE_SELECT_DYNAMIC_DEPARTMENT_TRANSLATIONS);
	return Object.fromEntries(
		Object.entries(ɵluOptionTranslations).map(([locale, labels]) => {
			const { onlyDepartment, onlySubDepartments } = departments[locale] ?? departments['en'];
			return [locale, { ...labels, onlyParent: onlyDepartment, onlyChildren: onlySubDepartments }];
		}),
	);
}

/**
 * Department options where selecting a department is a rule: it covers its current and future
 * sub-departments. The value is a list of `LuDynamicDepartment`, whose `includeChildren` tells a
 * rule from a department selected alone.
 *
 * It replaces `departments` and is not compatible with `withSelectAll`: selecting every root
 * department already covers the whole tree.
 */
@Directive({
	// The attribute is already prefixed with "lu-multi-select"
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-multi-select[dynamicDepartments]',
	exportAs: 'luDynamicDepartments',
	providers: [
		{ provide: LuCoreSelectDepartmentsDirective, useExisting: forwardRef(() => LuCoreSelectDynamicDepartmentsDirective) },
		{ provide: ɵLU_OPTION_TRANSLATIONS, useFactory: optionTranslations },
	],
})
export class LuCoreSelectDynamicDepartmentsDirective<T extends ILuDepartment = ILuDepartment> extends LuCoreSelectDepartmentsDirective<T> implements TreeGenerator<T, TreeNode<T>> {
	readonly parentStandsForChildren = true;

	readonly childrenInclusion: TreeChildrenInclusion<T> = {
		includesChildren: (department) => (department as LuDynamicDepartment<T>).includeChildren,
		withInclusion: (department, includeChildren) => ({ ...department, includeChildren }),
	};

	/** Parent of each department, `null` for a root. Empty until the tree is loaded, when the panel first opens. */
	readonly #parentIds = computed(() => {
		const parentIds = new Map<number, number | null>();
		const visit = (branches: readonly TreeNode<T>[], parentId: number | null): void =>
			branches.forEach((branch) => {
				parentIds.set(branch.node.id, parentId);
				visit(branch.children ?? [], branch.node.id);
			});
		visit(this.departmentsTree(), null);
		return parentIds;
	});

	readonly #idsWithSubDepartments = computed(() => new Set(this.#parentIds().values()));

	constructor() {
		super();
		// The panel hands the departments themselves back, not the tree nodes the options are made of
		const select = this.select as unknown as ALuSelectInputComponent<T, LuDynamicDepartment<T>[]>;
		select.treeGenerator = this;
		select.valueTpl.set(LuDynamicDepartmentDisplayerComponent);

		// Options are matched by id, but a rule and its department selected alone are two different values
		const hasDefaultDepartments = select.isFilterPillDefault;
		(select as { isFilterPillDefault: Signal<boolean> }).isFilterPillDefault = computed(
			() => hasDefaultDepartments() && this.#hasSameInclusions(select.valueSignal() ?? [], select.defaultValue() ?? []),
		);

		// The panel only absorbs the rows it displays: during a search, a rule can be selected while
		// some of the departments it covers are filtered out.
		const updateValue = select.updateValue.bind(select) as typeof select.updateValue;
		select.updateValue = (value, ...options) => {
			const departments = value ?? [];
			const uncovered = this.#withoutCovered(departments);
			updateValue(uncovered, ...options);
			if (uncovered.length !== departments.length) {
				select.writeValue(uncovered);
			}
		};
	}

	generateTrees(items: T[]): TreeNode<T>[] {
		return items as unknown as TreeNode<T>[];
	}

	/** What the label of a selected department has to say about its sub-departments. */
	labelOf(department: LuDynamicDepartment): 'withSubDepartments' | 'withoutSubDepartments' | 'name' {
		const isKnown = this.#parentIds().has(department.id);
		const hasSubDepartments = this.#idsWithSubDepartments().has(department.id);
		if (department.includeChildren) {
			// Until the tree is loaded, the rule is all that is known
			return hasSubDepartments || !isKnown ? 'withSubDepartments' : 'name';
		}
		return hasSubDepartments ? 'withoutSubDepartments' : 'name';
	}

	#hasSameInclusions(departments: LuDynamicDepartment<T>[], others: LuDynamicDepartment<T>[]): boolean {
		return departments.every((department) => others.some((other) => other.id === department.id && other.includeChildren === department.includeChildren));
	}

	#withoutCovered(departments: LuDynamicDepartment<T>[]): LuDynamicDepartment<T>[] {
		const parentIds = this.#parentIds();
		const ruleIds = new Set(departments.filter((department) => department.includeChildren).map((department) => department.id));
		const isCovered = (id: number): boolean => {
			const parentId = parentIds.get(id) ?? null;
			return parentId !== null && (ruleIds.has(parentId) || isCovered(parentId));
		};
		return departments.filter((department) => !isCovered(department.id));
	}
}
