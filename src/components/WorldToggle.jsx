import React from 'react';
import { useWorld } from '../contexts/worldContext';
import { WORLDS } from '../utils/worldUtils';

function WorldToggle() {
    const { world, setWorld } = useWorld();
    return (
        <div className="world-toggle" role="group" aria-label="World">
            {WORLDS.map(w => (
                <button
                    key={w.id}
                    type="button"
                    className={`world-toggle-btn ${world === w.id ? 'active' : ''}`}
                    aria-pressed={world === w.id}
                    onClick={() => setWorld(w.id)}
                >
                    {w.label}
                </button>
            ))}
        </div>
    );
}

export default WorldToggle;
