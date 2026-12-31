/**
 * What is measured. `run` is the measured interaction and `reset` brings the page back to its start, outside of the
 * measure. Both click on `click`, or press `press`, then wait for `visible` to match an element, or `hidden` to match none.
 */
export const SCENES = [
	{
		name: 'Render a form of 60 fields',
		url: '/?scene=form&hidden',
		run: { click: '#toggle', visible: 'lu-form-field' },
		reset: { click: '#toggle', hidden: 'lu-form-field' },
	},
	{
		name: 'Render a table of 200 rows',
		url: '/?scene=data-table&hidden',
		run: { click: '#toggle', visible: 'lu-data-table' },
		reset: { click: '#toggle', hidden: 'lu-data-table' },
	},
	{
		name: 'Update a table of 200 rows',
		url: '/?scene=data-table',
		run: { click: '#update', visible: 'lu-data-table' },
	},
	{
		name: 'Open a simple select of 150 options',
		url: '/?scene=simple-select',
		run: { click: 'lu-simple-select', visible: '[role="option"]' },
		reset: { press: 'Escape', hidden: '[role="option"]' },
	},
	{
		name: 'Open a multi select of 150 options, 30 selected',
		url: '/?scene=multi-select',
		run: { click: 'lu-multi-select', visible: '[role="option"]' },
		reset: { press: 'Escape', hidden: '[role="option"]' },
	},
	{
		name: 'Open the calendar of a date input',
		url: '/?scene=date',
		run: { click: 'lu-date-input input', visible: 'lu-calendar2' },
		reset: { press: 'Escape', hidden: 'lu-calendar2' },
	},
	{
		name: 'Open a dialog of 10 fields',
		url: '/',
		run: { click: '#open-dialog', visible: 'lu-dialog' },
		reset: { click: '#dismiss', hidden: 'lu-dialog' },
	},
];
