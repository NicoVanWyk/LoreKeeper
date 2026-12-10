import React, { useState } from 'react';
import styles from './css/CalendarPage.module.css';
import {
    SEASONS, DAYS_PER_MONTH, DAYS_PER_SEASON, DAYS_PER_YEAR, HOURS_PER_DAY, MONTHS_PER_SEASON
} from '../constants/calendarConstants';

// Convert a day of the year (1-400) into season/month/day
const resolveDay = (dayOfYear) => {
    const d = Number(dayOfYear);
    if (!Number.isInteger(d) || d < 1 || d > DAYS_PER_YEAR) return null;
    const season = SEASONS[Math.floor((d - 1) / DAYS_PER_SEASON)];
    const inSeason = (d - 1) % DAYS_PER_SEASON;
    const month = season.months[Math.floor(inSeason / DAYS_PER_MONTH)];
    return { season, month, day: (inSeason % DAYS_PER_MONTH) + 1 };
};

const CalendarPage = () => {
    const [dayOfYear, setDayOfYear] = useState('');
    const result = dayOfYear === '' ? null : resolveDay(dayOfYear);

    return (
        <div className="container" style={{ backgroundColor: 'rgb(233, 233, 233)' }}>
            <h1>Calendar</h1>

            <div className={styles.summary}>
                <div className={styles.stat}><strong>{SEASONS.length}</strong>Seasons</div>
                <div className={styles.stat}><strong>{MONTHS_PER_SEASON}</strong>Months / season</div>
                <div className={styles.stat}><strong>{DAYS_PER_MONTH}</strong>Days / month</div>
                <div className={styles.stat}><strong>{DAYS_PER_SEASON}</strong>Days / season</div>
                <div className={styles.stat}><strong>{DAYS_PER_YEAR}</strong>Days / year</div>
                <div className={styles.stat}><strong>{HOURS_PER_DAY}</strong>Hours / day</div>
            </div>

            <div className={styles.converter}>
                <label>
                    Day of year (1-{DAYS_PER_YEAR}):
                    <input type="number" min="1" max={DAYS_PER_YEAR} value={dayOfYear}
                        onChange={(e) => setDayOfYear(e.target.value)} />
                </label>
                {dayOfYear !== '' && (result
                    ? <span>Day {result.day} of {result.month.name} ({result.month.abbr}), {result.season.name}</span>
                    : <span>Out of range</span>)}
            </div>

            {SEASONS.map(season => (
                <section key={season.number}>
                    <h2 className={styles.seasonTitle}>{season.number}. {season.name}</h2>
                    <div className={styles.months}>
                        {season.months.map(month => {
                            const start = (season.number - 1) * DAYS_PER_SEASON + (month.number - 1) * DAYS_PER_MONTH + 1;
                            return (
                                <div key={month.number} className={styles.month}>
                                    <h3>{season.number}.{month.number}. {month.name}</h3>
                                    <div><span className={styles.abbr}>{month.abbr}</span></div>
                                    <div className={styles.range}>Year days {start}–{start + DAYS_PER_MONTH - 1}</div>
                                    <div className={styles.grid}>
                                        {Array.from({ length: DAYS_PER_MONTH }, (_, i) => (
                                            <div key={i} className={styles.day}>{i + 1}</div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            ))}
        </div>
    );
};

export default CalendarPage;
