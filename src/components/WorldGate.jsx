import React from 'react';
import { useWorld } from '../contexts/worldContext';
import { WORLDS } from '../utils/worldUtils';

// For pages whose content is built in (not stored in Firestore) and belongs to a single world.
// `galaxyElement` optionally supplies a Galaxy version of the page.
const WorldGate = ({ world = 'irea', element, galaxyElement }) => {
    const { world: current } = useWorld();
    if (current === world) return element;
    if (current === 'galaxy' && galaxyElement) return galaxyElement;
    const name = WORLDS.find(w => w.id === current)?.label || current;
    return (
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <h2>Nothing here for {name} yet</h2>
            <p>This section only has content for {WORLDS.find(w => w.id === world)?.label}.</p>
        </div>
    );
};

export default WorldGate;
