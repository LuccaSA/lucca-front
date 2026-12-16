import { describe, expect, it } from 'vitest';
import { dataColumnCount, dataHeaders, dataValues, resolveColumn, toRecord } from './columns.js';

describe('resolveColumn', () => {
	const headers = ['Name', 'Name and surname', 'Status'];

	it('finds a column by its whole header text, not by part of it', () => {
		expect(resolveColumn(headers, 'Name')).toBe(0);
		expect(resolveColumn(headers, ' Status ')).toBe(2);
	});

	it('tests a regular expression as it is', () => {
		expect(resolveColumn(headers, /^Sta/)).toBe(2);
	});

	it('takes a number as an index among the data columns', () => {
		expect(resolveColumn(headers, 1)).toBe(1);
	});

	it('throws on an index out of range', () => {
		expect(() => resolveColumn(headers, 3)).toThrow(/no column at index 3/);
		expect(() => resolveColumn(headers, -1)).toThrow(/no column at index -1/);
	});

	it('throws on an unknown header, naming the known ones', () => {
		expect(() => resolveColumn(headers, 'Nope')).toThrow(/"Name", "Name and surname", "Status"/);
	});

	it('throws on a header several columns share', () => {
		expect(() => resolveColumn(['header', 'header'], 'header')).toThrow(/at indexes 0, 1/);
		expect(() => resolveColumn(headers, /Name/)).toThrow(/Several column headers/);
	});

	it('throws on a table without headers', () => {
		expect(() => resolveColumn([], 'Name')).toThrow(/no column header/);
	});

	it('checks an index against the column count it is given, for a table without a head row', () => {
		expect(resolveColumn([], 1, 2)).toBe(1);
		expect(() => resolveColumn([], 2, 2)).toThrow(/it has 2 data column/);
	});
});

describe('toRecord', () => {
	it('keys each value by its column header', () => {
		expect(toRecord(['Name', 'Status'], ['Alice', 'Active'])).toEqual({ Name: 'Alice', Status: 'Active' });
	});

	it('reads a missing cell as empty', () => {
		expect(toRecord(['Name', 'Status'], ['Alice'])).toEqual({ Name: 'Alice', Status: '' });
	});

	it('throws on two headers with the same text rather than overwriting one', () => {
		expect(() => toRecord(['header', 'header'], ['a', 'b'])).toThrow(/same text, "header"/);
	});
});

describe('dataHeaders and dataValues', () => {
	it('leave the structural cells out and collapse whitespace', () => {
		const snapshot = { head: ['', '', ' Name ', 'Status\nnow'], rows: [], structural: 2 };

		expect(dataHeaders(snapshot)).toEqual(['Name', 'Status now']);
		expect(dataValues(['', 'Select', 'Alice', ' Active '], 2)).toEqual(['Alice', 'Active']);
	});

	it('keep an empty header as a column', () => {
		expect(dataHeaders({ head: ['Name', ''], structural: 0 })).toEqual(['Name', '']);
	});
});

describe('dataColumnCount', () => {
	it('counts the data headers', () => {
		expect(dataColumnCount({ head: ['', 'Name', 'Status'], rows: [['', 'a']], structural: 1 })).toBe(2);
	});

	it('counts the first row data cells of a table without a head row', () => {
		expect(dataColumnCount({ head: [], rows: [['', 'a', 'b', 'c']], structural: 1 })).toBe(3);
		expect(dataColumnCount({ head: [], rows: [], structural: 0 })).toBe(0);
	});
});
