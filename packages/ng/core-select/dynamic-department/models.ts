import { ILuDepartment } from '@lucca-front/ng/department';

/**
 * A selected department. With `includeChildren`, it is a rule covering its sub-departments, current
 * and future. Without it, it only stands for itself.
 */
export type LuDynamicDepartment<T extends ILuDepartment = ILuDepartment> = T & { includeChildren: boolean };
