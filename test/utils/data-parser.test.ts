import { describe, it, expect } from 'vitest';
import { parseData } from '../../src/utils/data-parser';

describe('data-parser', () => {
    it('should parse simple JSON data', () => {
        const json = JSON.stringify([{
            date: '2023-01-01',
            open: 100,
            high: 110,
            low: 90,
            close: 105,
            volume: 1000
        }]);
        const result = parseData(json, 'json');
        expect(result).toHaveLength(1);
        expect(result[0].open).toBe(100);
        expect(result[0].timestamp).toBe(new Date('2023-01-01').getTime());
    });

    it('should parse simple CSV data', () => {
        const csv = `date,open,high,low,close,volume
2023-01-01,100,110,90,105,1000`;
        const result = parseData(csv, 'csv');
        expect(result).toHaveLength(1);
        expect(result[0].open).toBe(100);
        expect(result[0].timestamp).toBe(new Date('2023-01-01').getTime());
    });

    it('should handle aliases in CSV', () => {
        const csv = `dt,opn,hi,lo,cl,vol
2023-01-01,100,110,90,105,1000`;
        const result = parseData(csv, 'csv');
        expect(result).toHaveLength(1);
        expect(result[0].open).toBe(100);
    });

    it('should handle auto-detection', () => {
        const csv = `dt,opn,hi,lo,cl,vol
2023-01-01,100,110,90,105,1000`;
        const result = parseData(csv);
        expect(result).toHaveLength(1);
        expect(result[0].open).toBe(100);
    });

    it('should handle UNIX timestamp (seconds)', () => {
        const csv = `date,open,high,low,close,volume
1672531200,100,110,90,105,1000`; // 2023-01-01 in seconds
        const result = parseData(csv);
        expect(result[0].timestamp).toBe(1672531200000);
    });

    it('should handle UNIX timestamp (ms)', () => {
        const csv = `date,open,high,low,close,volume
1672531200000,100,110,90,105,1000`;
        const result = parseData(csv);
        expect(result[0].timestamp).toBe(1672531200000);
    });
});
