import { SELECT_RESPONSIVE_DIALOG } from '@lucca-front/ng/core-select';
import { applicationConfig, type Preview } from '@storybook/angular-vite';
import { mergeServiceArgTypes } from 'storybook/internal/docs-tools';
import type { ArgTypesEnhancer } from 'storybook/internal/types';
import DocumentationTemplate from './DocumentationTemplate.mdx';
import MswPlugin from './plugins/msw';
import LocaleId from './plugins/locale-id';
import { sortArgTypesByCategory } from './plugins/argtypes-category-order';
import { captureSourceSnippet, transformSourceSnippet } from './source-snippet';
MswPlugin.init();
LocaleId.init();

// With the docgen server on, Storybook skips the type and control inference in the preview and only runs it in its own
// Controls panel. zeroheight builds its controls from the preview argTypes, so the preview runs the inference itself.
const inferArgTypesAndControls: ArgTypesEnhancer = ({ id, argTypes, initialArgs, parameters }) =>
  mergeServiceArgTypes({ payload: undefined, storyId: id, parameters, initialArgs, customArgTypes: argTypes });

const preview: Preview = {
  decorators: [
    captureSourceSnippet,
    // The select's responsive dialog — button trigger and bottom sheet panel below the S breakpoint —
    // is behind a flag defaulting to false, so Storybook turns it on to keep demoing it.
    applicationConfig({
      providers: [{ provide: SELECT_RESPONSIVE_DIALOG, useValue: true }],
    }),
  ],

  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },

    docs: {
      // When stories are rendered inside an iframe, controls no longer affect displayed story
      inlineStories: true,
      page: DocumentationTemplate,
      canvas: {
        sourceState: 'shown',
      },
      // `type: 'code'` turns off the docgen server snippet, so `transform` shows the template the story rendered.
      source: {
        type: 'code',
        language: 'html',
        transform: transformSourceSnippet,
      },
    },

    backgrounds: {
      default: 'Default',
      values: [
        {
          name: 'Raised',
          value: '#ffffff',
        },
        {
          name: 'Default',
          value: '#f3f6fc',
        },
        {
          name: 'Sunken',
          value: '#e7edf9',
        },
        {
          name: 'Inverted',
          value: '#0b1732',
        },
      ],
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo',
    },
  },
  // zeroheight draws its Controls table from these argTypes, in their order.
  argTypesEnhancers: [inferArgTypesAndControls, sortArgTypesByCategory],
  tags: ['autodocs'],
};

export default preview;
