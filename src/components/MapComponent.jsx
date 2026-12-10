// Base Imports
import React, { useState } from 'react';
// Import Leaflet
import { MapContainer, ImageOverlay } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
// Map images (bundled with the project)
import baseMapUrl from '../assets/Maps/Countries.png';
import regionsMap from '../assets/Maps/Regions.png';
import racesMap from '../assets/Maps/Races.png';

// Set the bounds of the map for plotting
const bounds = [[0, 0], [5111, 6809]];

// Overlays drawn on top of the base map, in stacking order (first = lowest)
const overlays = [
    { key: 'regions', label: 'Regions', url: regionsMap, defaultVisible: true },
    { key: 'races', label: 'Races', url: racesMap, defaultVisible: false },
];

const MapComponent = () => {
    // Usestates
    // --Map Overlays: { [key]: { visible, opacity } }
    const [overlayState, setOverlayState] = useState(
        Object.fromEntries(overlays.map(o => [o.key, { visible: o.defaultVisible, opacity: 0.5 }]))
    );

    const updateOverlay = (key, changes) =>
        setOverlayState(prev => ({ ...prev, [key]: { ...prev[key], ...changes } }));

    return (
        <div>
            {/* Control Panel */}
            <div style={{ padding: '10px', background: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
                <h2>Map Controls</h2>

                {overlays.map(({ key, label }) => {
                    const { visible, opacity } = overlayState[key];
                    return (
                        <div key={key} style={{ marginTop: '10px' }}>
                            {/* --Toggle Overlay */}
                            <label>
                                Show {label} Overlay
                                <input
                                    type="checkbox"
                                    checked={visible}
                                    onChange={(e) => updateOverlay(key, { visible: e.target.checked })}
                                    style={{ marginLeft: '6px' }}
                                />
                            </label>

                            {/* --Slider for Overlay Opacity */}
                            {visible && (
                                <span style={{ marginLeft: '20px' }}>
                                    <label>{label} Opacity:</label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.01"
                                        value={opacity}
                                        onChange={(e) => updateOverlay(key, { opacity: Number(e.target.value) })}
                                        style={{ marginLeft: '10px', width: '200px' }}
                                    />
                                    <span style={{ marginLeft: '10px' }}>{Math.round(opacity * 100)}%</span>
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Map */}
            <MapContainer
                center={[1285.28, 2000]}
                zoom={0}
                minZoom={-3}
                maxZoom={2}
                style={{ height: 'calc(100vh - 100px)', width: '100%' }}
                crs={L.CRS.Simple}
            >
                {/* --Base Map */}
                <ImageOverlay url={baseMapUrl} bounds={bounds} />

                {/* --Overlays */}
                {overlays.map(({ key, url }) =>
                    overlayState[key].visible && (
                        <ImageOverlay
                            key={key}
                            url={url}
                            bounds={bounds}
                            opacity={overlayState[key].opacity}
                        />
                    )
                )}
            </MapContainer>
        </div>
    );
};

export default MapComponent;
