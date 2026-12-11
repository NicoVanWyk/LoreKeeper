// World tagging: every piece of world-specific data carries a `world` field.
//   'irea'   -> only shown when the Irea toggle is on
//   'galaxy' -> only shown when the Galaxy toggle is on
//   'all'    -> shown in both
// Documents created before tagging existed have no `world` field and are treated as 'irea'.

export const WORLDS = [
    { id: 'irea', label: 'Irea' },
    { id: 'galaxy', label: 'Galaxy' }
];

export const WORLD_ALL = 'all';
export const DEFAULT_WORLD = 'irea';
const STORAGE_KEY = 'lorekeeper.world';

let currentWorld = DEFAULT_WORLD;
try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (WORLDS.some(w => w.id === saved)) currentWorld = saved;
} catch (e) { /* storage unavailable */ }

export const getCurrentWorld = () => currentWorld;

export const setCurrentWorld = (world) => {
    if (!WORLDS.some(w => w.id === world)) return;
    currentWorld = world;
    try { localStorage.setItem(STORAGE_KEY, world); } catch (e) { /* ignore */ }
};

// True if an item should be visible in the given (default: current) world
export const matchesWorld = (item, world = currentWorld) => {
    const tag = item?.world || DEFAULT_WORLD;
    return tag === WORLD_ALL || tag === world;
};

export const filterByWorld = (items, world = currentWorld) => items.filter(i => matchesWorld(i, world));

// Tag data being created. An explicit `world` on the data wins.
export const withWorld = (data) => ({ ...data, world: data?.world || currentWorld });
