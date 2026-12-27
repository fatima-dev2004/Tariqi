import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './leaflet-theme.css';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { WEB_MAP_TILE_URL } from '../utils/config';

export type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
type Coordinate = { latitude: number; longitude: number };
type CameraParams = { center: Coordinate; heading?: number; pitch?: number; zoom?: number };
type MapHandle = {
  animateToRegion: (region: Region, duration?: number) => void;
  animateCamera: (camera: CameraParams, options?: { duration?: number }) => void;
};
export type MapView = MapHandle;

type MapProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  initialRegion?: Region;
  region?: Region;
  onLayout?: (event: LayoutChangeEvent) => void;
  onRegionChangeComplete?: (region: Region) => void;
  onPress?: (event: GestureResponderEvent) => void;
  onPanDrag?: (event: GestureResponderEvent) => void;
  customMapStyle?: unknown;
  userInterfaceStyle?: 'light' | 'dark';
  scrollEnabled?: boolean;
  zoomEnabled?: boolean;
  rotateEnabled?: boolean;
  pitchEnabled?: boolean;
  toolbarEnabled?: boolean;
  showsCompass?: boolean;
  liteMode?: boolean;
  pointerEvents?: 'none' | 'box-none' | 'box-only' | 'auto';
};

type MarkerProps = {
  coordinate: Coordinate;
  children?: React.ReactNode;
  pinColor?: string;
  title?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  anchor?: { x: number; y: number };
  [key: string]: unknown;
};
type LineProps = { coordinates: Coordinate[]; strokeColor?: string; strokeWidth?: number; [key: string]: unknown };
type TileProps = { urlTemplate?: string; opacity?: number; zIndex?: number; tileSize?: number };

export function Marker(_props: MarkerProps) { return null; }
export function Polyline(_props: LineProps) { return null; }
export function UrlTile(_props: TileProps) { return null; }

const defaultRegion: Region = { latitude: 33.5731, longitude: -7.5898, latitudeDelta: 0.06, longitudeDelta: 0.06 };
const MapCanvasView = View as unknown as React.ForwardRefExoticComponent<
  Omit<React.ComponentProps<typeof View>, 'ref'> & React.RefAttributes<HTMLDivElement>
>;

function regionForMap(map: L.Map): Region {
  const bounds = map.getBounds();
  return {
    latitude: map.getCenter().lat,
    longitude: map.getCenter().lng,
    latitudeDelta: Math.max(0.001, bounds.getNorth() - bounds.getSouth()),
    longitudeDelta: Math.max(0.001, bounds.getEast() - bounds.getWest()),
  };
}

function zoomForRegion(region: Region, size: L.Point): number {
  const latitudeScale = Math.max(0.1, Math.cos((region.latitude * Math.PI) / 180));
  const widthZoom = Math.log2((size.x * 360) / (256 * Math.max(region.longitudeDelta, 0.0001)));
  const heightZoom = Math.log2((size.y * 360 * latitudeScale) / (256 * Math.max(region.latitudeDelta, 0.0001)));
  return Math.max(2, Math.min(19, Math.floor(Math.min(widthZoom, heightZoom))));
}

const MapView = forwardRef<MapHandle, MapProps>(function LeafletMap({
  children,
  style,
  initialRegion,
  region,
  onLayout,
  onRegionChangeComplete,
  onPress,
  onPanDrag,
  pointerEvents,
}, ref) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [readyMap, setReadyMap] = useState<L.Map | null>(null);
  const [tileState, setTileState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [tileRetry, setTileRetry] = useState(0);
  const [layoutSize, setLayoutSize] = useState({ width: 0, height: 0 });

  useImperativeHandle(ref, () => ({
    animateToRegion: (next, duration = 0) => {
      if (!map.current) return;
      const zoom = zoomForRegion(next, map.current.getSize());
      map.current.setView([next.latitude, next.longitude], zoom, { animate: duration > 0, duration: duration / 1000 });
    },
    animateCamera: ({ center, zoom }, options = {}) => {
      if (!map.current) return;
      map.current.setView([center.latitude, center.longitude], zoom ?? map.current.getZoom(), {
        animate: Boolean(options.duration),
        duration: (options.duration ?? 0) / 1000,
      });
    },
  }), []);

  useEffect(() => {
    if (!element.current || map.current) return;
    const leafletMap = L.map(element.current, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      preferCanvas: true,
      maxBoundsViscosity: 0.8,
    });
    leafletMap.setView(
      [initialRegion?.latitude ?? defaultRegion.latitude, initialRegion?.longitude ?? defaultRegion.longitude],
      zoomForRegion(initialRegion ?? defaultRegion, leafletMap.getSize()),
      { animate: false },
    );
    L.control.zoom({ position: 'bottomright' }).addTo(leafletMap);
    L.control.attribution({ position: 'bottomleft', prefix: false })
      .addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>')
      .addTo(leafletMap);
    const onMove = () => onRegionChangeComplete?.(regionForMap(leafletMap));
    const onDrag = () => onPanDrag?.({ nativeEvent: {} } as GestureResponderEvent);
    const onMapPress = (event: L.LeafletMouseEvent) => onPress?.({
      nativeEvent: { coordinate: { latitude: event.latlng.lat, longitude: event.latlng.lng } },
    } as unknown as GestureResponderEvent);
    leafletMap.on('moveend zoomend', onMove);
    leafletMap.on('dragstart', onDrag);
    leafletMap.on('click', onMapPress);
    map.current = leafletMap;
    setReadyMap(leafletMap);

    return () => {
      leafletMap.off('moveend zoomend', onMove);
      leafletMap.off('dragstart', onDrag);
      leafletMap.off('click', onMapPress);
      leafletMap.remove();
      map.current = null;
      setReadyMap(null);
    };
    // Leaflet is initialized once. Dynamic camera changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const current = map.current;
    if (!current || !region) return;
    current.setView([region.latitude, region.longitude], zoomForRegion(region, current.getSize()), { animate: false });
  }, [region]);

  useEffect(() => {
    const current = map.current;
    if (!current || layoutSize.width <= 0 || layoutSize.height <= 0) return;
    current.invalidateSize({ pan: false });
    const target = region ?? initialRegion ?? defaultRegion;
    current.setView([target.latitude, target.longitude], zoomForRegion(target, current.getSize()), { animate: false });
  }, [layoutSize, initialRegion, region]);

  useEffect(() => {
    if (!readyMap) return;
    setTileState('loading');
    const base = L.tileLayer(WEB_MAP_TILE_URL, {
      maxZoom: 19,
      minZoom: 2,
      attribution: '',
      className: 'tariqi-osm-tiles',
      updateWhenIdle: true,
      keepBuffer: 2,
    });
    let loadedAnyTile = false;
    const markLoaded = () => {
      if (!loadedAnyTile) {
        loadedAnyTile = true;
        setTileState('loaded');
      }
    };
    const failIfAllTilesFail = () => {
      if (!loadedAnyTile) setTileState('error');
    };
    base.on('tileload', markLoaded);
    base.on('tileerror', failIfAllTilesFail);
    base.addTo(readyMap);
    const timeout = setTimeout(failIfAllTilesFail, 12000);
    return () => {
      clearTimeout(timeout);
      base.off('tileload', markLoaded);
      base.off('tileerror', failIfAllTilesFail);
      readyMap.removeLayer(base);
    };
  }, [readyMap, tileRetry]);

  useEffect(() => {
    if (!readyMap || !children) return;
    const layers: L.Layer[] = [];
    const roots: Root[] = [];
    React.Children.toArray(children).filter(React.isValidElement).forEach((elementNode) => {
      const child = elementNode as React.ReactElement<MarkerProps | LineProps | TileProps>;
      if (child.type === UrlTile) {
        const tile = child.props as TileProps;
        if (!tile.urlTemplate) return;
        const layer = L.tileLayer(tile.urlTemplate, {
          opacity: tile.opacity ?? 0.72,
          zIndex: tile.zIndex ?? 200,
          maxZoom: 19,
          updateWhenIdle: true,
          keepBuffer: 2,
        }).addTo(readyMap);
        layers.push(layer);
      } else if (child.type === Polyline) {
        const line = child.props as LineProps;
        if (!line.coordinates.length) return;
        const layer = L.polyline(line.coordinates.map((point) => [point.latitude, point.longitude]), {
          color: line.strokeColor ?? '#FF3D9A',
          weight: line.strokeWidth ?? 5,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(readyMap);
        layers.push(layer);
      } else if (child.type === Marker) {
        const marker = child.props as MarkerProps;
        if (!marker.coordinate) return;
        const options: L.MarkerOptions = { title: marker.title, keyboard: true, riseOnHover: true };
        let iconRoot: HTMLDivElement | null = null;
        if (marker.children) {
          const anchor = marker.anchor ?? { x: 0.5, y: 0.5 };
          options.icon = L.divIcon({
            className: 'tariqi-react-marker',
            html: '<div class="tariqi-react-marker-root"></div>',
            iconSize: [40, 40],
            iconAnchor: [40 * anchor.x, 40 * anchor.y],
          });
        } else {
          const color = /^#[0-9a-f]{3,8}$/i.test(marker.pinColor ?? '') ? marker.pinColor : '#8B5CF6';
          options.icon = L.divIcon({
            className: 'tariqi-native-pin',
            html: `<span class="tariqi-native-pin-dot" style="--marker-color:${color}"></span>`,
            iconSize: [24, 32],
            iconAnchor: [12, 30],
          });
        }
        const layer = L.marker([marker.coordinate.latitude, marker.coordinate.longitude], options).addTo(readyMap);
        if (marker.onPress) layer.on('click', marker.onPress);
        layers.push(layer);
        if (marker.children) {
          layer.once('add', () => {
            iconRoot = layer.getElement()?.querySelector('.tariqi-react-marker-root') ?? null;
            if (iconRoot) {
              const root = createRoot(iconRoot);
              root.render(marker.children);
              roots.push(root);
            }
          });
        }
      }
    });
    return () => {
      roots.forEach((root) => root.unmount());
      layers.forEach((layer) => readyMap.removeLayer(layer));
    };
  }, [children, readyMap]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setLayoutSize({ width, height });
    onLayout?.(event);
  };

  return (
    <View onLayout={handleLayout} style={[styles.map, style]} accessibilityLabel="Carte interactive OpenStreetMap">
      <MapCanvasView ref={element} style={StyleSheet.absoluteFill} pointerEvents={pointerEvents} />
      {tileState === 'loading' ? (
        <View pointerEvents="none" style={styles.loading}><Text style={styles.statusText}>Chargement de la carte…</Text></View>
      ) : null}
      {tileState === 'error' ? (
        <View style={styles.error}>
          <Text style={styles.statusText}>Carte indisponible. Vérifiez votre connexion.</Text>
          <Pressable onPress={() => { setTileState('loading'); setTileRetry((value) => value + 1); }} accessibilityRole="button">
            <Text style={styles.retry}>Réessayer</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
});

export default MapView;

const styles = StyleSheet.create({
  map: { overflow: 'hidden', backgroundColor: '#0A0015', position: 'relative' },
  loading: { position: 'absolute', left: 8, top: 8, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 9, backgroundColor: 'rgba(10,0,21,0.78)' },
  error: { position: 'absolute', left: 8, right: 8, top: 8, padding: 10, borderRadius: 10, backgroundColor: 'rgba(10,0,21,0.9)', alignItems: 'center' },
  statusText: { color: '#FFFFFF', fontSize: 12 },
  retry: { color: '#FF3D9A', fontWeight: '700', fontSize: 13, marginTop: 5 },
});
