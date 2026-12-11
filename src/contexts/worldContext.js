import React, { useContext, useState, useCallback } from 'react';
import { getCurrentWorld, setCurrentWorld } from '../utils/worldUtils';

const WorldContext = React.createContext();

export function useWorld() {
    return useContext(WorldContext);
}

export function WorldProvider({ children }) {
    const [world, setWorldState] = useState(getCurrentWorld());

    // Update the module-level value first so services filter by the new world
    const setWorld = useCallback((next) => {
        setCurrentWorld(next);
        setWorldState(getCurrentWorld());
    }, []);

    return <WorldContext.Provider value={{ world, setWorld }}>{children}</WorldContext.Provider>;
}
