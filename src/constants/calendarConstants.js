// Calendar structure: 4 seasons x 4 months x 25 days, 25 hours per day.
export const DAYS_PER_MONTH = 25;
export const MONTHS_PER_SEASON = 4;
export const DAYS_PER_SEASON = DAYS_PER_MONTH * MONTHS_PER_SEASON; // 100
export const HOURS_PER_DAY = 25;

export const SEASONS = [
    {
        number: 1, name: 'Winter', months: [
            { number: 1, name: "Winter's Start", abbr: 'WTS' },
            { number: 2, name: 'Celynrag, Month of Deep Frost', abbr: 'CLR' },
            { number: 3, name: 'Uninrag, Month of Lifting Frost', abbr: 'ULR' },
            { number: 4, name: "Winter's End", abbr: 'WTE' },
        ]
    },
    {
        number: 2, name: 'Spring', months: [
            { number: 1, name: "Spring's Start", abbr: 'SPS' },
            { number: 2, name: "Nyssalan, Nature's March", abbr: 'NSL' },
            { number: 3, name: 'Arinan, Waking of the World', abbr: 'ARN' },
            { number: 4, name: "Spring's End", abbr: 'SPE' },
        ]
    },
    {
        number: 3, name: 'Summer', months: [
            { number: 1, name: "Summer's Start", abbr: 'SMS' },
            { number: 2, name: 'Dumarii, Rising of the World', abbr: 'DMR' },
            { number: 3, name: 'Bandarii, Resting of the World', abbr: 'BDR' },
            { number: 4, name: "Summer's End", abbr: 'SME' },
        ]
    },
    {
        number: 4, name: 'Autumn', months: [
            { number: 1, name: "Autumn's Start", abbr: 'ATS' },
            { number: 2, name: 'Celindro, Falling of the Leaveses', abbr: 'CLD' },
            { number: 3, name: 'Kunandro, Graeying of the Twin Stars', abbr: 'KND' },
            { number: 4, name: "Autumn's End", abbr: 'ATE' },
        ]
    },
];

export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length; // 400
