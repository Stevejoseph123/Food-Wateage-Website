import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Donation } from '../types';
import { Search, MapPin } from 'lucide-react';

// Fix Leaflet marker icon asset paths
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom pin icons
const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-emerald.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const blueIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface LeafletMapProps {
  mode: 'picker' | 'viewer' | 'multi-browse';
  center?: { lat: number; lng: number };
  zoom?: number;
  selectedLocation?: { lat: number; lng: number };
  onLocationSelect?: (lat: number, lng: number) => void;
  donations?: Donation[];
  onClaimDonation?: (id: string) => void;
  ngoLocation?: { lat: number; lng: number };
  onMarkerClick?: (donation: Donation) => void;
}

export default function LeafletMap({
  mode,
  center = { lat: 13.0827, lng: 80.2707 }, // default Chennai, Tamil Nadu
  zoom = 13,
  selectedLocation,
  onLocationSelect,
  donations = [],
  onClaimDonation,
  ngoLocation,
  onMarkerClick
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const markersGroupRef = useRef<L.FeatureGroup | null>(null);

  const [mapSearch, setMapSearch] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // List of pre-defined Chennai neighborhoods to quickly jump to
  const NEIGHBORHOODS = [
    { name: 'Mylapore', lat: 13.0425, lng: 80.2618 },
    { name: 'Egmore', lat: 13.0815, lng: 80.2582 },
    { name: 'Kodambakkam', lat: 13.0485, lng: 80.2214 },
    { name: 'Gopalapuram', lat: 13.0455, lng: 80.2514 },
    { name: 'Chetpet', lat: 13.0691, lng: 80.2372 },
    { name: 'Nungambakkam', lat: 13.0600, lng: 80.2400 },
    { name: 'Adyar', lat: 13.0063, lng: 80.2574 },
    { name: 'Velachery', lat: 12.9784, lng: 80.2195 },
    { name: 'Guindy', lat: 13.0094, lng: 80.2210 },
    { name: 'T. Nagar', lat: 13.0418, lng: 80.2341 },
    { name: 'Chepauk', lat: 13.0500, lng: 80.2800 },
    { name: 'Royapettah', lat: 13.0556, lng: 80.2639 },
    { name: 'Besant Nagar', lat: 13.0003, lng: 80.2684 },
    { name: 'Triplicane', lat: 13.0587, lng: 80.2757 },
    { name: 'Anna Nagar', lat: 13.0850, lng: 80.2101 },
  ];

  // Also include donations matching the search
  const filteredPlaces = [
    ...NEIGHBORHOODS.filter(n => n.name.toLowerCase().includes(mapSearch.toLowerCase())).map(n => ({
      type: 'area' as const,
      name: n.name,
      lat: n.lat,
      lng: n.lng,
      detail: 'Neighborhood Area'
    })),
    ...donations.filter(d => d.status === 'Available' && (
      d.foodName.toLowerCase().includes(mapSearch.toLowerCase()) ||
      d.donorOrganization.toLowerCase().includes(mapSearch.toLowerCase())
    )).map(d => ({
      type: 'donation' as const,
      name: d.foodName,
      lat: d.latitude,
      lng: d.longitude,
      detail: `Donation by ${d.donorOrganization}`,
      donation: d
    }))
  ].slice(0, 6); // Limit results for clean UI

  // 1. Initialize map instance exactly ONCE on mount
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      fadeAnimation: true,
      markerZoomAnimation: true
    }).setView([center.lat, center.lng], zoom);
    
    mapRef.current = map;

    // Add high-contrast OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Group for dynamic markers
    const group = L.featureGroup().addTo(map);
    markersGroupRef.current = group;

    // Initial sizing invalidate delay
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []); // Empty dependencies ensures map is created/destroyed only on mount/unmount

  // 2. Responsive invalidation on container dimension shifts
  useEffect(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // 3. Dynamic layout/layer updates based on modes and data
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    // Reset previous layer sets & listeners safely
    markersGroup.clearLayers();
    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    map.off('click');

    if (mode === 'picker') {
      const initialLat = selectedLocation?.lat ?? center.lat;
      const initialLng = selectedLocation?.lng ?? center.lng;

      // Draggable point coordinate selector pin
      const marker = L.marker([initialLat, initialLng], {
        draggable: true,
        icon: blueIcon
      }).addTo(map);
      markerRef.current = marker;

      // Handle drag ends
      marker.on('dragend', () => {
        const position = marker.getLatLng();
        if (onLocationSelect) {
          onLocationSelect(position.lat, position.lng);
        }
      });

      // Handle direct map surface clicks
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        if (onLocationSelect) {
          onLocationSelect(lat, lng);
        }
      });

      map.setView([initialLat, initialLng], zoom);
    } 
    else if (mode === 'viewer' && selectedLocation) {
      // Static placement indicator
      L.marker([selectedLocation.lat, selectedLocation.lng], { icon: redIcon })
        .addTo(markersGroup)
        .bindPopup('Pickup Location')
        .openPopup();
      map.setView([selectedLocation.lat, selectedLocation.lng], 15);
    } 
    else if (mode === 'multi-browse') {
      // Plot NGO location if active
      if (ngoLocation) {
        L.marker([ngoLocation.lat, ngoLocation.lng], { icon: blueIcon })
          .addTo(markersGroup)
          .bindPopup('<b>Your Location</b><br/>Hope Shelter')
          .openPopup();
      }

      // Plot surplus listings
      donations.forEach(donation => {
        if (donation.status !== 'Available') return;

        let distStr = '';
        if (ngoLocation) {
          const dist = calculateDistance(
            ngoLocation.lat,
            ngoLocation.lng,
            donation.latitude,
            donation.longitude
          );
          distStr = `<br/><span class="text-xs text-slate-500 font-medium">Distance: <b>${dist.toFixed(1)} km</b></span>`;
        }

        const popupContent = document.createElement('div');
        popupContent.className = 'p-1 font-sans';
        popupContent.innerHTML = `
          <div class="font-bold text-slate-900 text-sm mb-1">${donation.foodName}</div>
          <div class="text-xs text-slate-600 mb-1">Donor: <b>${donation.donorOrganization}</b></div>
          <div class="text-xs text-slate-600 mb-1">Quantity: <b>${donation.quantity} ${donation.quantityUnit}</b> (~${donation.estimatedMeals} meals)</div>
          <div class="text-xs text-amber-600 font-semibold mb-2">Expires: ${new Date(donation.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
          ${distStr}
        `;

        if (onClaimDonation) {
          const btn = document.createElement('button');
          btn.className = 'w-full mt-2 py-1 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded cursor-pointer transition';
          btn.textContent = 'Claim Donation';
          btn.onclick = () => {
            onClaimDonation(donation.id);
            map.closePopup();
          };
          popupContent.appendChild(btn);
        }

        const marker = L.marker([donation.latitude, donation.longitude], { icon: greenIcon })
          .addTo(markersGroup);

        if (onMarkerClick) {
          marker.on('click', () => {
            onMarkerClick(donation);
          });
        } else {
          marker.bindPopup(popupContent);
        }
      });

      // Fit layout viewport to display all active pins perfectly
      const activeLayersCount = markersGroup.getLayers().length;
      if (activeLayersCount > 0) {
        try {
          map.fitBounds(markersGroup.getBounds(), { padding: [40, 40] });
        } catch (e) {
          // Fallback if bounds calculations are temporarily unstable
          map.setView([center.lat, center.lng], zoom);
        }
      } else {
        map.setView([center.lat, center.lng], zoom);
      }
    }
  }, [mode, donations, ngoLocation, onClaimDonation, onLocationSelect, center.lat, center.lng, zoom, onMarkerClick]);

  // 4. Update picker point coordinate sync if changed externally from parent props
  useEffect(() => {
    if (mode === 'picker' && markerRef.current && selectedLocation) {
      const currentPos = markerRef.current.getLatLng();
      if (currentPos.lat !== selectedLocation.lat || currentPos.lng !== selectedLocation.lng) {
        markerRef.current.setLatLng([selectedLocation.lat, selectedLocation.lng]);
      }
    }
  }, [selectedLocation, mode]);

  // 5. Smooth flyTo when selectedLocation changes in multi-browse or viewer mode
  useEffect(() => {
    const map = mapRef.current;
    if (map && (mode === 'multi-browse' || mode === 'viewer') && selectedLocation) {
      map.flyTo([selectedLocation.lat, selectedLocation.lng], 16, {
        animate: true,
        duration: 1.5
      });
    }
  }, [selectedLocation, mode]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-slate-200 shadow-inner">
      {/* Floating Location Search Overlay */}
      {mode === 'multi-browse' && (
        <div className="absolute top-3 left-12 right-12 md:right-auto md:w-80" style={{ zIndex: 1000 }}>
          <div className="relative">
            <div className="bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-md flex items-center px-3 py-2 gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search areas or food listings..."
                value={mapSearch}
                onChange={(e) => {
                  setMapSearch(e.target.value);
                  setShowSearchDropdown(true);
                }}
                onFocus={() => setShowSearchDropdown(true)}
                className="bg-transparent border-none outline-hidden text-xs text-slate-700 placeholder-slate-400 w-full p-0 focus:ring-0"
              />
              {mapSearch && (
                <button
                  onClick={() => {
                    setMapSearch('');
                    setShowSearchDropdown(false);
                  }}
                  className="text-slate-400 hover:text-slate-600 font-bold text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Suggestions Dropdown */}
            {showSearchDropdown && mapSearch && filteredPlaces.length > 0 && (
              <div className="absolute top-11 left-0 right-0 bg-white border border-slate-100 rounded-xl shadow-lg overflow-hidden max-h-60 overflow-y-auto p-1 space-y-0.5" style={{ zIndex: 2000 }}>
                {filteredPlaces.map((place, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      const map = mapRef.current;
                      if (map) {
                        map.flyTo([place.lat, place.lng], 15, { animate: true, duration: 1.2 });
                      }
                      setMapSearch(place.name);
                      setShowSearchDropdown(false);
                      if (place.type === 'donation' && place.donation && onMarkerClick) {
                        onMarkerClick(place.donation);
                      }
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-emerald-50/40 rounded-lg flex items-start gap-2.5 transition text-xs text-slate-700 cursor-pointer"
                  >
                    <MapPin className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${place.type === 'donation' ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <div className="min-w-0-0 flex-1">
                      <div className="font-semibold text-slate-800 truncate">{place.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{place.detail}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Map canvas */}
      <div ref={mapContainerRef} className="w-full h-full min-h-[300px]" style={{ zIndex: 1 }} />
    </div>
  );
}

// Helper to calculate distance in KM using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
