// Base Imports
import React, { useState } from 'react';
// Import Leaflet
import { MapContainer, ImageOverlay, LayersControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
// Map images (bundled with the project)
import baseMapUrl from '../assets/Maps/Countries.png';
import regionsMap from '../assets/Maps/Regions.png';

// Set the bounds of the map for plotting
const bounds = [[0, 0], [5111, 6809]];

const MapComponent = () => {
    // Usestates
    // --Map Overlay
    const [regionOverlayVisible, setRegionOverlayVisible] = useState(true);
    const [regionOpacity, setRegionOpacity] = useState(0.5);

    return (
        <div>
            {/* Control Panel */}
            <div style={{ padding: '10px', background: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
                <h2>Map Controls</h2>

                {/* --Toggle Region Overlay */}
                <label>
                    Show Region Overlay
                    <input
                        type="checkbox"
                        checked={regionOverlayVisible}
                        onChange={(e) => setRegionOverlayVisible(e.target.checked)}
                    />
                </label>

                {/* --Slider for Region Overlay Opacity */}
                {regionOverlayVisible && (
                    <div style={{ marginTop: '10px' }}>
                        <label>Region Overlay Opacity:</label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={regionOpacity}
                            onChange={(e) => setRegionOpacity(e.target.value)}
                            style={{ marginLeft: '10px', width: '200px' }}
                        />
                        <span style={{ marginLeft: '10px' }}>{Math.round(regionOpacity * 100)}%</span>
                    </div>
                )}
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
                <ImageOverlay
                    url={baseMapUrl}
                    bounds={bounds}
                />

                {/* --Region Overlay */}
                {regionOverlayVisible && (
                    <ImageOverlay
                        url={regionsMap}
                        bounds={bounds}
                        opacity={regionOpacity} // ---Set opacity dynamically
                    />
                )}
            </MapContainer>
        </div>
    );
};

export default MapComponent;