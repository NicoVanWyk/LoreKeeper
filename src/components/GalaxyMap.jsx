import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styles from './css/GalaxyMap.module.css';
import useIsAdmin from '../hooks/useIsAdmin';
import { getGalaxyMap, saveGalaxyMap, EMPTY_GALAXY_MAP } from '../services/galaxyMapService';
import { getAllPoliticalEntities } from '../services/politicalEntitiesService';

const SYSTEM_R = 7;        // drawn size of a system node
const TERRITORY_R = 38;    // how far a system's control reaches
const BORDER = 5;          // thickness of the dark territory border
const MIN_K = 0.2;
const MAX_K = 4;
const PLANETOID_TYPES = ['Terrestrial', 'Gas Giant', 'Ice World', 'Desert', 'Ocean', 'Barren', 'Moon', 'Asteroid Belt', 'Station', 'Other'];
const PALETTE = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6', '#ec4899', '#84cc16', '#06b6d4'];

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// Mix a #rrggbb colour towards white (amount > 0) or black (amount < 0)
const shade = (hex, amount) => {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
    const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

const defaultColor = (index) => PALETTE[index % PALETTE.length];

function GalaxyMap() {
    const isAdmin = useIsAdmin();
    const svgRef = useRef(null);
    const dragRef = useRef(null);

    const [map, setMap] = useState(EMPTY_GALAXY_MAP);
    const [entities, setEntities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);

    const [tool, setTool] = useState('select'); // select | system | lane | owner | erase
    const [selectedId, setSelectedId] = useState(null);
    const [laneStart, setLaneStart] = useState(null);
    const [activeOwnerId, setActiveOwnerId] = useState(null);
    const [view, setView] = useState({ x: 0, y: 0, k: 1 });

    // ---------- Load ----------
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [m, e] = await Promise.all([getGalaxyMap(), getAllPoliticalEntities()]);
                if (cancelled) return;
                setMap(m);
                setEntities(e.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
            } catch (e) {
                console.error(e);
                if (!cancelled) setError('Could not load the galaxy map.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    // Centre the view on first load
    useEffect(() => {
        const el = svgRef.current;
        if (!el || loading) return;
        const { width, height } = el.getBoundingClientRect();
        setView({ x: width / 2, y: height / 2, k: 1 });
    }, [loading]);

    // ---------- Helpers ----------
    const update = useCallback((fn) => { setMap(prev => fn(prev)); setDirty(true); }, []);

    const colorOf = useCallback((ownerId) => {
        if (!ownerId) return null;
        if (map.ownerColors[ownerId]) return map.ownerColors[ownerId];
        const idx = entities.findIndex(e => e.id === ownerId);
        return defaultColor(Math.max(idx, 0));
    }, [map.ownerColors, entities]);

    const toWorld = (clientX, clientY) => {
        const rect = svgRef.current.getBoundingClientRect();
        return { x: (clientX - rect.left - view.x) / view.k, y: (clientY - rect.top - view.y) / view.k };
    };

    const systemsById = useMemo(() => Object.fromEntries(map.systems.map(s => [s.id, s])), [map.systems]);
    const selected = selectedId ? systemsById[selectedId] : null;

    // ---------- Zoom (non-passive so the page doesn't scroll) ----------
    useEffect(() => {
        const el = svgRef.current;
        if (!el) return;
        const onWheel = (e) => {
            e.preventDefault();
            const rect = el.getBoundingClientRect();
            const px = e.clientX - rect.left, py = e.clientY - rect.top;
            setView(v => {
                const k = Math.min(MAX_K, Math.max(MIN_K, v.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
                const wx = (px - v.x) / v.k, wy = (py - v.y) / v.k;
                return { k, x: px - wx * k, y: py - wy * k };
            });
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [loading]);

    // ---------- Mutations (admin) ----------
    const addSystem = (x, y) => {
        const id = uid();
        update(m => ({ ...m, systems: [...m.systems, { id, name: `System ${m.systems.length + 1}`, x, y, ownerId: null, planetoids: [] }] }));
        setSelectedId(id);
    };

    const deleteSystem = (id) => {
        const s = systemsById[id];
        if (!s) return;
        if ((s.planetoids?.length || 0) > 0 && !window.confirm(`Delete ${s.name} and its ${s.planetoids.length} planetoid(s)?`)) return;
        update(m => ({ ...m, systems: m.systems.filter(x => x.id !== id), lanes: m.lanes.filter(l => l.a !== id && l.b !== id) }));
        if (selectedId === id) setSelectedId(null);
        if (laneStart === id) setLaneStart(null);
    };

    const addLane = (a, b) => {
        if (a === b) return;
        update(m => m.lanes.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))
            ? m
            : { ...m, lanes: [...m.lanes, { id: uid(), a, b }] });
    };

    const deleteLane = (id) => update(m => ({ ...m, lanes: m.lanes.filter(l => l.id !== id) }));

    const patchSystem = (id, patch) => update(m => ({ ...m, systems: m.systems.map(s => s.id === id ? { ...s, ...patch } : s) }));

    const setOwnerColor = (ownerId, color) => update(m => ({ ...m, ownerColors: { ...m.ownerColors, [ownerId]: color } }));

    const addPlanetoid = (systemId) => {
        const p = { id: uid(), name: 'New planetoid', type: 'Terrestrial', population: '', description: '' };
        const s = systemsById[systemId];
        patchSystem(systemId, { planetoids: [...(s.planetoids || []), p] });
    };
    const patchPlanetoid = (systemId, pid, patch) => {
        const s = systemsById[systemId];
        patchSystem(systemId, { planetoids: s.planetoids.map(p => p.id === pid ? { ...p, ...patch } : p) });
    };
    const deletePlanetoid = (systemId, pid) => {
        const s = systemsById[systemId];
        patchSystem(systemId, { planetoids: s.planetoids.filter(p => p.id !== pid) });
    };

    const save = async () => {
        setSaving(true);
        setError('');
        try {
            await saveGalaxyMap(map);
            setDirty(false);
        } catch (e) {
            console.error(e);
            setError('Save failed. Check that you are an admin and the Firestore rules allow it.');
        } finally {
            setSaving(false);
        }
    };

    // ---------- Pointer handling ----------
    const onBackgroundDown = (e) => {
        if (e.button !== 0) return;
        svgRef.current.setPointerCapture(e.pointerId);
        dragRef.current = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
    };

    const onSystemDown = (e, s) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (isAdmin && tool === 'erase') { deleteSystem(s.id); return; }
        if (isAdmin && tool === 'lane') {
            if (!laneStart) setLaneStart(s.id);
            else { addLane(laneStart, s.id); setLaneStart(null); }
            return;
        }
        if (isAdmin && tool === 'owner' && activeOwnerId) {
            patchSystem(s.id, { ownerId: s.ownerId === activeOwnerId ? null : activeOwnerId });
            setSelectedId(s.id);
            return;
        }
        setSelectedId(s.id);
        if (isAdmin && tool === 'select') {
            svgRef.current.setPointerCapture(e.pointerId);
            dragRef.current = { type: 'node', id: s.id, sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y, moved: false };
        }
    };

    const onPointerMove = (e) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) > 4) d.moved = true;
        if (!d.moved) return;
        if (d.type === 'pan') setView(v => ({ ...v, x: d.vx + dx, y: d.vy + dy }));
        else if (d.type === 'node') patchSystem(d.id, { x: Math.round(d.ox + dx / view.k), y: Math.round(d.oy + dy / view.k) });
    };

    const onPointerUp = (e) => {
        const d = dragRef.current;
        dragRef.current = null;
        if (!d || d.moved || d.type !== 'pan') return;
        // A click (no drag) on empty space
        if (isAdmin && tool === 'system') {
            const p = toWorld(e.clientX, e.clientY);
            addSystem(Math.round(p.x), Math.round(p.y));
        } else {
            setSelectedId(null);
            setLaneStart(null);
        }
    };

    const chooseTool = (t) => { setTool(t); setLaneStart(null); };

    // ---------- Territory rendering ----------
    const territories = useMemo(() => {
        const byOwner = {};
        map.systems.forEach(s => { if (s.ownerId) (byOwner[s.ownerId] ||= []).push(s); });
        return Object.entries(byOwner).map(([ownerId, systems]) => {
            const ids = new Set(systems.map(s => s.id));
            const lanes = map.lanes.filter(l => ids.has(l.a) && ids.has(l.b));
            return { ownerId, systems, lanes };
        });
    }, [map.systems, map.lanes]);

    if (loading) return <div>Loading galaxy map...</div>;

    const owner = selected?.ownerId ? entities.find(e => e.id === selected.ownerId) : null;
    const hints = {
        select: isAdmin ? 'Drag systems to move them. Drag the background to pan, scroll to zoom.' : 'Drag to pan, scroll to zoom, click a system for details.',
        system: 'Click empty space to add a system.',
        lane: laneStart ? 'Click a second system to create the hyperlane.' : 'Click a system, then another, to connect them.',
        owner: activeOwnerId ? 'Click systems to assign (or unassign) them to the selected political entity.' : 'Select a political entity on the left first.',
        erase: 'Click a system or a hyperlane to delete it.'
    };

    return (
        <div className={styles.wrap}>
            {/* Political entities */}
            <div className={styles.sidebar}>
                <div className={`${styles.card}`}>
                    <h3>Political Entities</h3>
                    {entities.length === 0 && <div className={styles.muted}>No galaxy political entities yet. Add some (tagged Galaxy) on the Political Entities page.</div>}
                    {entities.map(e => {
                        const count = map.systems.filter(s => s.ownerId === e.id).length;
                        return (
                            <div key={e.id}
                                 className={`${styles.factionRow} ${activeOwnerId === e.id ? styles.factionRowActive : ''}`}
                                 onClick={() => { setActiveOwnerId(e.id); if (isAdmin) setTool('owner'); setLaneStart(null); }}>
                                <input type="color" className={styles.swatch} value={colorOf(e.id)} disabled={!isAdmin}
                                       title={isAdmin ? 'Change colour' : ''}
                                       onClick={ev => ev.stopPropagation()}
                                       onChange={ev => setOwnerColor(e.id, ev.target.value)}/>
                                <span style={{ flex: 1 }}>{e.name}</span>
                                <span className={styles.muted}>{count}</span>
                            </div>
                        );
                    })}
                    {isAdmin && <div className={styles.muted} style={{ marginTop: 8 }}>Select an entity, then click systems to assign them.</div>}
                </div>
                <div className={styles.card}>
                    <div className={styles.muted}>{map.systems.length} systems · {map.lanes.length} hyperlanes</div>
                </div>
            </div>

            {/* Canvas */}
            <div className={styles.canvasWrap}>
                <div className={styles.toolbar}>
                    {isAdmin && [['select', 'Select / Move'], ['system', 'Add System'], ['lane', 'Add Hyperlane'], ['owner', 'Assign Owner'], ['erase', 'Delete']].map(([t, label]) => (
                        <button key={t} className={`${styles.btn} ${tool === t ? styles.btnActive : ''}`} onClick={() => chooseTool(t)}>{label}</button>
                    ))}
                    {isAdmin && (
                        <button className={styles.btn} disabled={!dirty || saving} onClick={save}>
                            {saving ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}
                        </button>
                    )}
                    <button className={styles.btn} onClick={() => { const r = svgRef.current.getBoundingClientRect(); setView({ x: r.width / 2, y: r.height / 2, k: 1 }); }}>Reset view</button>
                    {error && <span className={styles.status} style={{ color: '#ff9b9b' }}>{error}</span>}
                </div>

                <svg ref={svgRef} className={styles.svg}
                     style={{ cursor: isAdmin && tool === 'system' ? 'crosshair' : 'grab' }}
                     onPointerDown={onBackgroundDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
                    <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
                        {/* Territories: dark border ring under a lighter fill, like Stellaris */}
                        {territories.map(({ ownerId, systems, lanes }) => {
                            const base = colorOf(ownerId);
                            const dark = shade(base, -0.45), light = shade(base, 0.25);
                            return (
                                <g key={ownerId} opacity={0.6} pointerEvents="none">
                                    <g stroke={dark} strokeWidth={2 * (TERRITORY_R + BORDER)} strokeLinecap="round" fill={dark}>
                                        {lanes.map(l => <line key={l.id} x1={systemsById[l.a].x} y1={systemsById[l.a].y} x2={systemsById[l.b].x} y2={systemsById[l.b].y}/>)}
                                        {systems.map(s => <circle key={s.id} cx={s.x} cy={s.y} r={TERRITORY_R + BORDER} stroke="none"/>)}
                                    </g>
                                    <g stroke={light} strokeWidth={2 * TERRITORY_R} strokeLinecap="round" fill={light}>
                                        {lanes.map(l => <line key={l.id} x1={systemsById[l.a].x} y1={systemsById[l.a].y} x2={systemsById[l.b].x} y2={systemsById[l.b].y}/>)}
                                        {systems.map(s => <circle key={s.id} cx={s.x} cy={s.y} r={TERRITORY_R} stroke="none"/>)}
                                    </g>
                                </g>
                            );
                        })}

                        {/* Hyperlanes */}
                        {map.lanes.map(l => {
                            const a = systemsById[l.a], b = systemsById[l.b];
                            if (!a || !b) return null;
                            return (
                                <g key={l.id}>
                                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#8fa3d9" strokeWidth={1.5} strokeOpacity={0.7}/>
                                    {isAdmin && tool === 'erase' && (
                                        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={14} style={{ cursor: 'pointer' }}
                                              onPointerDown={e => { e.stopPropagation(); deleteLane(l.id); }}/>
                                    )}
                                </g>
                            );
                        })}

                        {/* Systems */}
                        {map.systems.map(s => {
                            const c = colorOf(s.ownerId);
                            const isSel = s.id === selectedId, isStart = s.id === laneStart;
                            return (
                                <g key={s.id} onPointerDown={e => onSystemDown(e, s)} style={{ cursor: 'pointer' }}>
                                    <circle cx={s.x} cy={s.y} r={SYSTEM_R + 6} fill="transparent"/>
                                    {(isSel || isStart) && <circle cx={s.x} cy={s.y} r={SYSTEM_R + 5} fill="none" stroke="#D79A53" strokeWidth={2}/>}
                                    <circle cx={s.x} cy={s.y} r={SYSTEM_R} fill="#f4f7ff" stroke={c ? shade(c, -0.45) : '#4a5a8c'} strokeWidth={c ? 3 : 1.5}/>
                                    <text x={s.x} y={s.y + SYSTEM_R + 16} textAnchor="middle" fontSize={13} fill="#dbe3ff" stroke="#03060f" strokeWidth={3} paintOrder="stroke" pointerEvents="none">{s.name}</text>
                                </g>
                            );
                        })}
                    </g>
                </svg>
                <div className={styles.hint}>{hints[tool]}</div>
            </div>

            {/* System side panel */}
            <div className={styles.panel}>
                {!selected ? (
                    <div className={styles.card}>
                        <h3>System details</h3>
                        <div className={styles.muted}>Click a system on the map to see its planetoids and owner.</div>
                    </div>
                ) : (
                    <div className={styles.card}>
                        {isAdmin ? (
                            <input className={styles.field} value={selected.name} onChange={e => patchSystem(selected.id, { name: e.target.value })} style={{ fontSize: 20, fontWeight: 600 }}/>
                        ) : <h3>{selected.name}</h3>}

                        <h4>Controlled by</h4>
                        {isAdmin ? (
                            <select className={styles.field} value={selected.ownerId || ''} onChange={e => patchSystem(selected.id, { ownerId: e.target.value || null })}>
                                <option value="">Unclaimed</option>
                                {entities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                            </select>
                        ) : (
                            <p style={{ marginTop: 0 }}>{owner ? <><span style={{ color: colorOf(owner.id) }}>●</span> {owner.name}</> : 'Unclaimed'}</p>
                        )}

                        <h4>Planetoids ({selected.planetoids?.length || 0})</h4>
                        {(selected.planetoids || []).length === 0 && <div className={styles.muted}>No planetoids recorded.</div>}
                        {(selected.planetoids || []).map(p => (
                            <div key={p.id} className={styles.planetoid}>
                                {isAdmin ? (
                                    <>
                                        <input className={styles.field} placeholder="Name" value={p.name} onChange={e => patchPlanetoid(selected.id, p.id, { name: e.target.value })}/>
                                        <select className={styles.field} value={p.type} onChange={e => patchPlanetoid(selected.id, p.id, { type: e.target.value })}>
                                            {PLANETOID_TYPES.map(t => <option key={t}>{t}</option>)}
                                        </select>
                                        <input className={styles.field} placeholder="Population" value={p.population} onChange={e => patchPlanetoid(selected.id, p.id, { population: e.target.value })}/>
                                        <textarea className={styles.field} placeholder="Description" value={p.description} onChange={e => patchPlanetoid(selected.id, p.id, { description: e.target.value })}/>
                                        <button className={`${styles.btn} ${styles.btnSmall} ${styles.btnDanger}`} onClick={() => deletePlanetoid(selected.id, p.id)}>Remove</button>
                                    </>
                                ) : (
                                    <>
                                        <strong>{p.name}</strong> <span className={styles.muted}>· {p.type}</span>
                                        {p.population && <div className={styles.muted}>Population: {p.population}</div>}
                                        {p.description && <p style={{ margin: '6px 0 0' }}>{p.description}</p>}
                                    </>
                                )}
                            </div>
                        ))}
                        {isAdmin && (
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button className={styles.btn} onClick={() => addPlanetoid(selected.id)}>+ Add planetoid</button>
                                <button className={`${styles.btn} ${styles.btnDanger}`} onClick={() => deleteSystem(selected.id)}>Delete system</button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default GalaxyMap;
