// Shared by the e2e tests of the ChipsField. Not a story file: every export of a story file would become a story.
import { within } from 'storybook/test';

// The value of the field, as displayed by the story under it
export const modelValue = (canvasElement: HTMLElement) => JSON.parse(within(canvasElement).getByTestId('pr-ng-model').textContent ?? '[]') as string[];

export const deleteButton = (canvasElement: HTMLElement, value: string) => within(canvasElement).getByRole('button', { name: `Supprimer ${value}` });
