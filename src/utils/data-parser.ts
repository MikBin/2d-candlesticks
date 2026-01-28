import { CandleData } from '../types/index';

/**
 * Normalizes a date input (string or number) into a timestamp (number, ms).
 */
const normalizeDate = (input: string | number): number => {
    if (typeof input === 'number') {
        // Simple heuristic: if year < 1980 (in seconds), assume it's seconds and multiply by 1000.
        // 1980 in seconds ~ 315532800.
        // 1980 in ms ~ 315532800000.
        // Current time ~ 1700000000 (sec) or 1700000000000 (ms).
        // Let's use 10000000000 (1e10) as the cutoff.
        // 1e10 seconds = year 2286. 1e10 ms = year 1970 + ~4 months.
        // So if value > 1e11 (100 billion), it's definitely MS (since 1973).
        // If value < 1e11, it's likely seconds (valid until year 5138).
        if (input < 1e11) {
            return input * 1000;
        }
        return input;
    }

    const date = new Date(input);
    const time = date.getTime();
    if (isNaN(time)) {
        throw new Error(`Invalid date format: ${input}`);
    }
    return time;
};

/**
 * Maps varying column names to standard keys.
 */
const getColumnMap = (headers: string[]): Record<string, number> => {
    const map: Record<string, number> = {};
    const normalized = headers.map(h => h.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));

    normalized.forEach((h, index) => {
        if (['open', 'opn', 'o'].includes(h)) map['open'] = index;
        else if (['high', 'hi', 'h'].includes(h)) map['high'] = index;
        else if (['low', 'lo', 'l'].includes(h)) map['low'] = index;
        else if (['close', 'cl', 'c'].includes(h)) map['close'] = index;
        else if (['volume', 'vol', 'v'].includes(h)) map['volume'] = index;
        else if (['date', 'dt', 'time', 'timestamp'].includes(h)) map['timestamp'] = index;
    });

    return map;
};

export const parseData = (content: string, type?: 'json' | 'csv' | 'auto'): CandleData[] => {
    const trimmed = content.trim();
    let dataType = type || 'auto';

    if (dataType === 'auto') {
        if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
            dataType = 'json';
        } else {
            dataType = 'csv';
        }
    }

    if (dataType === 'json') {
        try {
            const raw = JSON.parse(trimmed);
            let list: any[] = [];

            if (Array.isArray(raw)) {
                list = raw;
            } else if (typeof raw === 'object' && raw !== null) {
                // Check for nested time series (common in Alpha Vantage and variants)
                let timeSeries = raw['Time Series (Daily)'] || raw['timeSeries'];

                // Also check if nested under 'data' property (as seen in mocks)
                if (!timeSeries && raw['data']) {
                     timeSeries = raw['data']['timeSeries'] || raw['data']['Time Series (Daily)'];
                }

                if (timeSeries && typeof timeSeries === 'object') {
                    // Convert date-keyed object to array
                    list = Object.entries(timeSeries).map(([date, data]: [string, any]) => {
                        // Ensure date is in the data object if missing, so normalizing logic picks it up
                        return { ...data, date: data.date || date };
                    });
                } else {
                    // Check if 'data' is the array itself
                    if (Array.isArray(raw['data'])) {
                        list = raw['data'];
                    } else {
                         // Fallback: treat the object itself as a single item if possible, or just one item list
                         list = [raw];
                    }
                }
            }

            return list.map((item: any) => {
                // Try to find properties with loose matching
                const keys = Object.keys(item);
                const getVal = (aliases: string[]): any => {
                    for (const key of keys) {
                        const k = key.toLowerCase().replace(/[^a-z0-9]/g, '');
                        // Check exact alias or loose match (e.g. '1. open' matches 'open')
                        if (aliases.includes(k) || aliases.some(alias => k.endsWith(alias))) {
                             return item[key];
                        }
                    }
                    return undefined;
                };

                const dateVal = getVal(['date', 'dt', 'time', 'timestamp']);
                const open = Number(getVal(['open', 'opn', 'o']));
                const high = Number(getVal(['high', 'hi', 'h']));
                const low = Number(getVal(['low', 'lo', 'l']));
                const close = Number(getVal(['close', 'cl', 'c']));
                const volume = Number(getVal(['volume', 'vol', 'v']));

                if (dateVal === undefined || isNaN(open)) {
                   return null;
                }

                return {
                    timestamp: normalizeDate(dateVal),
                    open,
                    high,
                    low,
                    close,
                    volume: isNaN(volume) ? 0 : volume
                };
            }).filter((x): x is CandleData => x !== null)
              .sort((a, b) => a.timestamp - b.timestamp); // Sort by date ascending

        } catch (e) {
            throw new Error('Failed to parse JSON data: ' + (e instanceof Error ? e.message : String(e)));
        }
    } else {
        // CSV Parsing
        const lines = trimmed.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length < 2) {
             throw new Error('CSV data must have at least a header row and one data row.');
        }

        const headerLine = lines[0];
        const headers = headerLine.split(',').map(s => s.trim());
        const colMap = getColumnMap(headers);

        // check required columns
        const required = ['open', 'high', 'low', 'close', 'timestamp'];
        const missing = required.filter(k => colMap[k] === undefined);
        if (missing.length > 0) {
            throw new Error(`CSV missing required columns: ${missing.join(', ')}`);
        }

        const result: CandleData[] = [];

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            const parts = line.split(',');

            const getCol = (key: string) => {
                const idx = colMap[key];
                if (idx !== undefined && idx < parts.length) {
                    return parts[idx].trim();
                }
                return undefined;
            };

            const dStr = getCol('timestamp');
            const oStr = getCol('open');
            const hStr = getCol('high');
            const lStr = getCol('low');
            const cStr = getCol('close');
            const vStr = getCol('volume');

            if (dStr && oStr && hStr && lStr && cStr) {
                const dateVal = !isNaN(Number(dStr)) ? Number(dStr) : dStr;
                result.push({
                    timestamp: normalizeDate(dateVal),
                    open: Number(oStr),
                    high: Number(hStr),
                    low: Number(lStr),
                    close: Number(cStr),
                    volume: vStr ? Number(vStr) : 0
                });
            }
        }
        return result.sort((a, b) => a.timestamp - b.timestamp);
    }
};
