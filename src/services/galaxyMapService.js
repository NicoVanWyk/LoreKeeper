import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

// The whole galaxy map lives in one document so a save is atomic:
// {   (owners are Political Entities)
//   systems: [{ id, name, x, y, ownerId|null, planetoids: [{ id, name, type, population, description }] }],
//   lanes:   [{ id, a, b }],              // hyperlanes between system ids
//   ownerColors: { [politicalEntityId]: '#rrggbb' }
// }
const mapDoc = doc(db, 'GalaxyMap', 'main');

export const EMPTY_GALAXY_MAP = { systems: [], lanes: [], ownerColors: {} };

export const getGalaxyMap = async () => {
    const snap = await getDoc(mapDoc);
    return snap.exists() ? { ...EMPTY_GALAXY_MAP, ...snap.data() } : { ...EMPTY_GALAXY_MAP };
};

export const saveGalaxyMap = async (map) => {
    const { systems, lanes, ownerColors } = map;
    await setDoc(mapDoc, { systems, lanes, ownerColors });
};
