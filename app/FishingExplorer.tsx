"use client";

import {
  BookMarked,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Droplets,
  ExternalLink,
  Fish,
  FishingHook,
  Flag,
  Globe,
  Languages,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Satellite,
  Search,
  ShieldAlert,
  Sparkles,
  Ticket,
  Waves,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BrandLogo from "./BrandLogo";
import CatchChecker from "./CatchChecker";
import ConditionsPanel from "./ConditionsPanel";
import LakeCard from "./LakeCard";
import NoticeDetails from "./NoticeDetails";
import PopularSpotList, { popularMarkerHtml, popularSpotPopup } from "./PopularSpots";
import { popularSpotsOn } from "./popular-spots";
import {
  currentKind,
  defaultRegionId,
  fishingSpots,
  getBoundaryStart,
  isRuleActive,
  regionById,
  regionExtents,
  regions,
  sourceModifiedFor,
  speciesName,
  type FishingSpot,
  type Language,
  type Species,
} from "./fishing-data";
import {
  isFreshlyStocked,
  lakeHasBass,
  lakeHasTrout,
  lakeSpeciesName,
  lakeSpots,
  latestCatchableStocking,
  latestStocking,
  stockingFetchedAt,
  type LakeSpot,
} from "./lake-data";
import { useLanguage } from "./use-language";
import { waterwayPaths } from "./waterway-paths";

type CategoryMode = "all" | "salmon" | "trout" | "bass";
type WaterTypeFilter = "all" | "river" | "lake";
type Filter = "all" | "today" | "closures" | Species;
type LakeFilter = "all" | "catchable" | "shore" | "kokanee" | "cutthroat";
type Basemap = "street" | "satellite";

// Region 2's reaches are hand verified; the other regions are generated from the
// DFO tables and carry no geometry yet, so the map has to cover all of BC and
// tolerate rows that cannot be placed.
const speciesFilters: Species[] = ["Chinook", "Coho", "Sockeye", "Pink", "Chum"];

// Esri serves the imagery tiles with a matching label overlay, so place names
// stay readable once the street basemap is swapped out.
const basemapTiles = {
  street: [
    {
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  ],
  satellite: [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: 'Imagery © <a href="https://www.esri.com">Esri</a>, Maxar, Earthstar Geographics',
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      attribution: "",
    },
  ],
} as const;

const ui = {
  en: {
    eyebrow: "DFO freshwater salmon regions",
    title: "Fishing Guide",
    subtitle: "Explore listed salmon opportunities, boundaries and limits—without wrestling with a giant table.",
    search: "Search water or boundary…",
    all: "All waters",
    today: "Listed today",
    closures: "Closures",
    results: "DFO waters",
    active: "listed today",
    source: "Official DFO table",
    updated: "DFO page modified ",
    mapHint: "Tap a start marker or select a water",
    details: "Rules & limits",
    area: "Regulated area",
    season: "Season",
    stretch: "Applies to",
    regulation: "Regulation",
    navigate: "Navigate",
    official: "View official source",
    close: "Close details",
    noResults: "No waters match these filters.",
    reset: "Clear filters",
    todayLabel: "Today",
    inactive: "Outside listed season",
    retain: "Retention listed",
    release: "Non-retention",
    gear: "Gear restriction",
    closed: "No salmon fishing",
    pending: "To be determined by DFO",
    disclaimer:
      "Red lines are clipped to the boundaries the DFO table names, or show the whole mapped channel where the table lists a water with no specific area. They follow OpenStreetMap geometry for visual guidance and are not legal boundaries. Waters DFO does not locate stay text-and-marker only. Confirm written areas, notices, provincial rules and posted signs.",
    sourceNote: "Salmon rules only",
    locate: "Show my location",
    popularToggle: "Show or hide popular spots",
    popularLegend: "Popular spot",
    waters: "listed waters",
    liveNow: "with a current listing",
    listTitle: "Water directory",
    listHint: "Select a water to see boundaries and limits",
    explore: "Explore the map",
    boundaryStart: "Boundary start",
    referencePoint: "Water reference",
    approximate: "Approximate—confirm posted signs",
    highlightedRange: "Highlighted regulation reach",
    textOnlyRange: "DFO text only · no inferred boundary line",
    rangeStart: "Start",
    rangeEnd: "End",
    closedRange: "Highlighted no-salmon-fishing reach",
    entireRange: "DFO lists this whole water · full mapped channel shown",
    regionTitle: "Region-wide DFO rules",
    region: "DFO region",
    regionEmpty: "DFO publishes no water-by-water table for this region—the region-wide rules below are the whole listing.",
    unlocated: "Not located yet · regulations from the DFO table only",
    unmapped: "waters in this region are not on the map yet",
    regionUnmapped: "This region's waters are not drawn yet · regulations are listed in full",
    section: "Table section",
    note: "DFO note",
    basemap: "Base map",
    basemapStreet: "Street",
    basemapSatellite: "Satellite",
    tileError: "Base map tiles failed to load—check your connection",
    fullscreen: "Fill the window",
    exitFullscreen: "Exit full window (Esc)",
    catchCheck: "My catch",
    catchCheckHere: "Caught one here?",
    modeAll: "All waters",
    modeSalmon: "Salmon · Rivers",
    modeTrout: "Stocked Trout · Lakes",
    modeBass: "Bass & Warmwater",
    lakeAll: "All lakes",
    lakeCatchable: "Catchable trout",
    lakeShore: "Shore & dock",
    lakeCutthroat: "Cutthroat",
    lakeKokanee: "Kokanee",
    lakesStat: "stocked & bass lakes",
    lakeLegendFresh: "Recent stocking",
    lakeLegendBass: "Bass lake",
    lakeLegendOther: "Trout lake",
    sectionRivers: "DFO Salmon Rivers",
    sectionLakes: "Lakes · Trout & Bass (GoFishBC)",
    lakesRegionNotice: "Lake stocking data currently covers Region 2 (Lower Mainland). Switch to Region 2 to explore its trout & bass lakes.",
    switchToRegion2: "View Region 2 lakes",
    stockingUpdated: "GoFishBC stocking synced ",
    waterTypeAll: "All",
    waterTypeRiver: "Rivers",
    waterTypeLake: "Lakes",
  },
  zh: {
    eyebrow: "BC 淡水全鱼种 · DFO 河流 + GoFishBC 放鱼湖",
    title: "钓场指南",
    subtitle: "一图查看 DFO 三文鱼河流规章、GoFishBC 虹鳟放鱼湖泊与大温鲈鱼钓场。",
    search: "搜索河流、湖泊或边界…",
    all: "全部水域",
    today: "在表列日期内",
    chinook: "帝王鲑",
    coho: "银鲑",
    closures: "禁钓区域",
    results: "个 DFO 水域",
    active: "个在表列日期内",
    source: "DFO 官方表格",
    updated: "本区 DFO 页面更新于 ",
    mapHint: "点击起点标记或选择水域",
    details: "规定与限额",
    area: "适用范围",
    season: "日期",
    stretch: "适用河段",
    regulation: "规定",
    navigate: "导航",
    official: "查看官方来源",
    close: "关闭详情",
    noResults: "没有符合当前筛选条件的水域。",
    reset: "清除筛选",
    todayLabel: "今天",
    inactive: "不在表列日期内",
    retain: "允许按限额保留",
    release: "不得保留",
    gear: "渔具限制",
    closed: "禁止垂钓三文鱼",
    pending: "DFO 尚未公布，待定",
    disclaimer: "红线严格裁剪到 DFO 表格写明的边界；表格未写具体范围时，红线覆盖该水域已测绘的全部主河道。红线基于 OpenStreetMap 几何，仅供直观参考，并非法律边界。DFO 未给出可定位范围的条目只显示文字与位置标记。出发前请核对文字范围、季中公告、省级规定及现场标志。",
    sourceNote: "仅限三文鱼规定",
    locate: "显示我的位置",
    popularToggle: "显示或隐藏常去钓点",
    popularLegend: "常去钓点",
    waters: "个 DFO 水域",
    liveNow: "个在表列日期内",
    listTitle: "水域目录",
    listHint: "选择水域查看边界与限额",
    explore: "开始查看地图",
    boundaryStart: "区域起点",
    referencePoint: "水域参考点",
    approximate: "约略位置，请以现场标志为准",
    highlightedRange: "红线为当前规定河段",
    textOnlyRange: "仅按 DFO 文字说明，不推测绘制边界",
    rangeStart: "起点",
    rangeEnd: "终点",
    closedRange: "高亮河段禁止垂钓三文鱼",
    entireRange: "DFO 表格列出整条水域 · 已绘制全部主河道",
    regionTitle: "全区通用 DFO 规定",
    region: "DFO 区域",
    regionEmpty: "DFO 未为本区发布逐条水域表格，下方全区规定即为全部内容。",
    unlocated: "尚未定位 · 仅显示 DFO 表格中的规定",
    unmapped: "个水域尚未标注到地图上",
    regionUnmapped: "本区水域尚未绘制到地图 · 规定已完整列出",
    section: "表格分节",
    note: "DFO 提示",
    basemap: "底图",
    basemapStreet: "街道图",
    basemapSatellite: "卫星影像",
    tileError: "底图瓦片加载失败，请检查网络",
    fullscreen: "铺满窗口",
    exitFullscreen: "退出铺满（Esc）",
    catchCheck: "钓到鱼了",
    catchCheckHere: "在这里钓到鱼了",
    modeAll: "全部水域",
    modeSalmon: "三文鱼 · 河流",
    modeTrout: "虹鳟放鱼 · 湖泊",
    modeBass: "鲈鱼及其他",
    lakeAll: "全部湖泊",
    lakeCatchable: "已放成鱼",
    lakeShore: "岸钓/栈桥友好",
    lakeCutthroat: "割喉鳟",
    lakeKokanee: "科卡尼",
    lakesStat: "个放鱼/鲈鱼湖泊",
    lakeLegendFresh: "近期放鱼湖",
    lakeLegendBass: "鲈鱼湖",
    lakeLegendOther: "放鱼/常驻湖",
    sectionRivers: "河流 · DFO 三文鱼规章",
    sectionLakes: "湖泊 · 虹鳟放鱼 & 鲈鱼（GoFishBC）",
    lakesRegionNotice: "湖泊放鱼与鲈鱼数据目前优先覆盖第 2 区（低陆平原）。可切换至第 2 区查看虹鳟与鲈鱼湖泊。",
    switchToRegion2: "切到第 2 区看湖泊",
    stockingUpdated: "GoFishBC 放鱼同步于 ",
    waterTypeAll: "全部",
    waterTypeRiver: "河流",
    waterTypeLake: "湖泊",
  },
} as const;

// Open water first: the directory is for finding a place to fish, not for
// scanning closures. Closed and out-of-season rows stay in the list, just lower.
const statusRank: Record<ReturnType<typeof currentKind>, number> = {
  retain: 0,
  release: 1,
  gear: 2,
  pending: 3,
  closed: 4,
  inactive: 5,
};

function markerClass(kind: ReturnType<typeof currentKind>, selected: boolean) {
  return `map-marker marker-${kind}${selected ? " is-selected" : ""}`;
}

function FishingMap({
  spots,
  lakes,
  selected,
  selectedLake,
  language,
  regionId,
  onSelect,
  onSelectLake,
  popularFocus,
}: {
  spots: FishingSpot[];
  lakes: LakeSpot[];
  selected: FishingSpot | null;
  selectedLake: LakeSpot | null;
  language: Language;
  regionId: string;
  onSelect: (id: string) => void;
  onSelectLake: (id: string) => void;
  popularFocus: { id: string; at: number } | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const lakeLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const waterwayLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const locationLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const popularLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const popularMarkersRef = useRef(new Map<string, import("leaflet").Marker>());
  const [showPopular, setShowPopular] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const baseLayersRef = useRef<Record<Basemap, import("leaflet").TileLayer[]> | null>(null);
  // Counts map instances rather than flagging readiness: a hot update rebuilds
  // the map while React keeps state, and a boolean would stop re-running the
  // layer effects below, leaving the new map empty.
  const [mapEpoch, setMapEpoch] = useState(0);
  const [locationError, setLocationError] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [basemap, setBasemap] = useState<Basemap>("satellite");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let active = true;
    void import("leaflet").then(({ default: leaflet }) => {
      if (!active || !containerRef.current || mapRef.current) return;
      leafletRef.current = leaflet;
      // Wide enough for every DFO freshwater region, from the Okanagan across
      // to Haida Gwaii and up the Skeena.
      const map = leaflet.map(containerRef.current, {
        zoomControl: false,
        minZoom: 5,
        maxBounds: [
          [47.5, -140.5],
          [61.0, -112.5],
        ],
      }).setView([49.45, -122.72], 8);

      // Both basemaps stop at z18: past that the imagery only exists over the
      // towns and returns a placeholder tile over the backcountry reaches.
      const build = (tiles: readonly { url: string; attribution: string }[]) =>
        tiles.map(({ url, attribution }, index) =>
          leaflet
            .tileLayer(url, { attribution, maxZoom: 18, zIndex: index + 1 })
            .on("tileerror", () => setTileError(true)),
        );
      baseLayersRef.current = {
        street: build(basemapTiles.street),
        satellite: build(basemapTiles.satellite),
      };
      leaflet.control.zoom({ position: "bottomright" }).addTo(map);
      map.on("popupopen", () => setPopupOpen(true)).on("popupclose", () => setPopupOpen(false));
      waterwayLayerRef.current = leaflet.layerGroup().addTo(map);
      markerLayerRef.current = leaflet.layerGroup().addTo(map);
      lakeLayerRef.current = leaflet.layerGroup().addTo(map);
      popularLayerRef.current = leaflet.layerGroup().addTo(map);
      locationLayerRef.current = leaflet.layerGroup().addTo(map);
      mapRef.current = map;
      setMapEpoch((epoch) => epoch + 1);
      requestAnimationFrame(() => map.invalidateSize());
    });

    return () => {
      active = false;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = baseLayersRef.current;
    if (!map || !layers) return;
    const previous = basemap === "street" ? layers.satellite : layers.street;
    previous.forEach((layer) => layer.remove());
    layers[basemap].forEach((layer) => {
      if (!map.hasLayer(layer)) layer.addTo(map);
    });
  }, [basemap, mapEpoch]);

  // Leaflet caches the container size, so a map that grows to fill the window
  // keeps painting tiles for the old box until it is told to measure again.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const frame = requestAnimationFrame(() => map.invalidateSize());
    return () => cancelAnimationFrame(frame);
  }, [fullscreen, mapEpoch]);

  // The overlay covers the page, so the page must not scroll underneath it and
  // Escape has to be a way out for anyone who cannot reach the button.
  useEffect(() => {
    if (!fullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    // Regions whose waters are not located yet would otherwise leave the camera
    // over the region the reader just left.
    if (spots.some((spot) => getBoundaryStart(spot))) return;
    const extent = regionExtents[regionId];
    if (extent) map.fitBounds(L.latLngBounds(extent), { padding: [22, 22] });
  }, [regionId, spots, mapEpoch]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();

    spots.forEach((spot, index) => {
      const kind = currentKind(spot);
      const point = getBoundaryStart(spot);
      // Waters DFO describes but we have not located keep their list number so
      // the numbering still lines up; they simply get no marker.
      if (!point) return;
      const pointLabel = point.kind === "start" ? (language === "zh" ? "起" : "S") : (language === "zh" ? "参" : "R");
      const icon = L.divIcon({
        className: "marker-shell",
        html: `<span class="${markerClass(kind, selected?.id === spot.id)}${point.kind === "reference" ? " is-reference-point" : ""}"><b>${index + 1}</b><em>${pointLabel}</em></span>`,
        iconSize: [42, 48],
        iconAnchor: [21, 43],
      });
      const marker = L.marker(point.coordinates, { icon, keyboard: true });
      marker.bindTooltip(
        `${spot.water.en} · ${point.kind === "start" ? ui[language].boundaryStart : ui[language].referencePoint}`,
        {
        direction: "top",
        offset: [0, -34],
        opacity: 0.96,
        },
      );
      marker.on("click", () => onSelect(spot.id));
      marker.addTo(layer);
    });

    const placed = spots
      .map((spot) => getBoundaryStart(spot)?.coordinates)
      .filter((value): value is [number, number] => Boolean(value));
    if (placed.length > 1 && !selected && !selectedLake) {
      map.fitBounds(L.latLngBounds(placed), { padding: [34, 34], maxZoom: 9 });
    }

  }, [spots, selected, selectedLake, language, onSelect, mapEpoch]);

  // Draw lake markers (GoFishBC stocked trout & bass/warmwater lakes).
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = lakeLayerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();

    lakes.forEach((lake) => {
      const fresh = isFreshlyStocked(lake, 60);
      const hasBass = lakeHasBass(lake);
      const tone = fresh ? "lake-fresh" : hasBass ? "lake-bass" : "lake";
      const badge = language === "zh" ? "湖" : "L";
      const isSel = selectedLake?.id === lake.id;
      const icon = L.divIcon({
        className: "marker-shell",
        html: `<span class="map-marker marker-${tone} is-lake-marker${isSel ? " is-selected" : ""}"><b>${badge}</b></span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const latest = latestCatchableStocking(lake) ?? latestStocking(lake);
      const tipDetail = latest
        ? `${latest.date} · ${latest.quantity.toLocaleString()}`
        : lake.species.slice(0, 2).map((s) => lakeSpeciesName[language][s]).join(" / ");
      const marker = L.marker(lake.coordinates, {
        icon,
        keyboard: true,
        zIndexOffset: isSel ? 700 : fresh ? 250 : 120,
      });
      marker.bindTooltip(`${lake.water[language]} · ${tipDetail}`, {
        direction: "top",
        offset: [0, -18],
        opacity: 0.96,
      });
      marker.on("click", () => onSelectLake(lake.id));
      marker.addTo(layer);
    });

    if (spots.length === 0 && lakes.length > 1 && !selectedLake) {
      map.fitBounds(
        L.latLngBounds(lakes.map((l) => l.coordinates)),
        { padding: [34, 34], maxZoom: 10 },
      );
    }
  }, [lakes, spots.length, selectedLake, language, onSelectLake, mapEpoch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLake) return;
    map.flyTo(selectedLake.coordinates, Math.max(map.getZoom(), 13), { duration: 0.65 });
  }, [selectedLake, mapEpoch]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = waterwayLayerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    if (!selected) return;

    const waterway = waterwayPaths[selected.id];
    if (!waterway?.paths.length) {
      const point = getBoundaryStart(selected);
      if (point) map.flyTo(point.coordinates, Math.max(map.getZoom(), 11), { duration: 0.65 });
      return;
    }

    const selectedKind = currentKind(selected);
    const closed = selectedKind === "closed";
    waterway.paths.forEach((path) => {
      L.polyline(path, {
        color: "#ffffff",
        weight: 11,
        opacity: 0.94,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(layer);
      L.polyline(path, {
        color: closed ? "#7f1d1d" : "#dc2626",
        weight: 7,
        opacity: 0.94,
        dashArray: closed ? "12 9" : undefined,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(layer);
    });

    // On a phone the two labels of a short reach are wider than the gap between
    // their points, so the start label drops below its point to clear the end.
    const narrowMap = map.getSize().x < 520;
    waterway.endpoints.forEach((endpoint) => {
      const below = narrowMap && endpoint.role === "start";
      L.circleMarker(endpoint.coordinates, {
        radius: 7,
        color: "#ffffff",
        weight: 3,
        fillColor: closed ? "#7f1d1d" : "#dc2626",
        fillOpacity: 1,
      })
        .bindTooltip(
          `${endpoint.role === "start" ? ui[language].rangeStart : ui[language].rangeEnd} · ${endpoint.label[language]}`,
          {
            permanent: true,
            direction: below ? "bottom" : "top",
            offset: [0, below ? 7 : -7],
            className: "range-endpoint-tooltip",
          },
        )
        .addTo(layer);
    });

    const bounds = L.latLngBounds(waterway.paths.flat());
    // DFO measures a few reaches in metres. At the zoom that suits a 40 km river
    // those are a couple of pixels long, so close in on a short one instead.
    const spanMetres = bounds.getNorthWest().distanceTo(bounds.getSouthEast());
    // Those labels are centred on their point, so a phone-width map needs side
    // room or they are clipped by the map edge.
    map.fitBounds(bounds, {
      padding: narrowMap ? [80, 46] : [48, 48],
      maxZoom: spanMetres < 400 ? 16 : spanMetres < 2000 ? 14 : 13,
      animate: true,
      duration: 0.65,
    });
  }, [selected, language, mapEpoch]);

  // Popular spots are drawn for the open reach only: across a whole region they
  // would bury the regulation markers. One the card asked for is drawn even
  // with the layer switched off, since the reader asked to see that one.
  const popularHere = useMemo(() => (selected ? popularSpotsOn(selected.id) : []), [selected]);
  useEffect(() => {
    const L = leafletRef.current;
    const layer = popularLayerRef.current;
    if (!L || !layer) return;
    layer.clearLayers();
    popularMarkersRef.current.clear();
    if (!selected) return;
    const todayLabel = ui[language][currentKind(selected)];
    // The map's own controls sit along the top, so a popup is kept short and
    // panned clear of them; the legend steps aside while a popup is open.
    const narrowMap = (mapRef.current?.getSize().x ?? 0) < 520;
    const popupOptions = {
      maxWidth: 270,
      maxHeight: narrowMap ? 230 : 340,
      className: "popular-popup-shell",
      autoPanPaddingTopLeft: L.point(12, narrowMap ? 120 : 72),
      autoPanPaddingBottomRight: L.point(12, 40),
    };
    popularHere
      .filter((spot) => showPopular || spot.id === popularFocus?.id)
      .forEach((spot) => {
        const marker = L.marker(spot.coordinates, {
          icon: L.divIcon({
            className: "marker-shell",
            html: popularMarkerHtml(spot.name[language]),
            iconSize: [30, 30],
            iconAnchor: [15, 15],
          }),
          keyboard: true,
          zIndexOffset: 500,
        });
        marker.bindTooltip(spot.name[language], { direction: "top", offset: [0, -14], opacity: 0.96 });
        marker.bindPopup(popularSpotPopup(spot, language, todayLabel), popupOptions);
        marker.addTo(layer);
        popularMarkersRef.current.set(spot.id, marker);
      });
  }, [selected, popularHere, showPopular, popularFocus, language, mapEpoch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !popularFocus) return;
    const marker = popularMarkersRef.current.get(popularFocus.id);
    if (!marker) return;
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.6 });
    map.once("moveend", () => marker.openPopup());
  }, [popularFocus, mapEpoch]);

  const locate = () => {
    setLocationError(false);
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        const L = leafletRef.current;
        const map = mapRef.current;
        const layer = locationLayerRef.current;
        if (!L || !map || !layer) return;
        layer.clearLayers();
        L.circleMarker([coords.latitude, coords.longitude], {
          radius: 7,
          weight: 3,
          color: "#ffffff",
          fillColor: "#146c5a",
          fillOpacity: 1,
        }).addTo(layer);
        L.circle([coords.latitude, coords.longitude], {
          radius: Math.min(coords.accuracy, 300),
          weight: 1,
          color: "#146c5a",
          fillColor: "#146c5a",
          fillOpacity: 0.1,
        }).addTo(layer);
        map.flyTo([coords.latitude, coords.longitude], 11);
      },
      () => setLocationError(true),
      { enableHighAccuracy: true, timeout: 9000 },
    );
  };

  return (
    <div
      className={`map-wrap${basemap === "satellite" ? " is-satellite" : ""}${fullscreen ? " is-fullscreen" : ""}${popupOpen ? " has-popup" : ""}`}
    >
      {/* Leaflet adds its own classes to this node, so its className has to stay
          a constant: re-rendering it would wipe leaflet-container and with it
          the tile sizing rules. Basemap styling hangs off .map-wrap instead. */}
      <div
        ref={containerRef}
        className="map-canvas"
        aria-label={language === "zh" ? "钓场互动地图" : "Interactive fishing map"}
      />
      <div className="map-topline">
        <span><MapPin size={15} />{ui[language].mapHint}</span>
        <div className="map-controls">
          <div className="basemap-switch" role="group" aria-label={ui[language].basemap}>
            {(["street", "satellite"] as const).map((option) => {
              const label = option === "street" ? ui[language].basemapStreet : ui[language].basemapSatellite;
              return (
                <button
                  key={option}
                  type="button"
                  className={basemap === option ? "is-active" : undefined}
                  onClick={() => {
                    setTileError(false);
                    setBasemap(option);
                  }}
                  aria-pressed={basemap === option}
                  aria-label={label}
                >
                  {option === "street" ? <MapIcon size={15} /> : <Satellite size={15} />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          {popularHere.length > 0 && (
            <button
              type="button"
              className={`map-location-button popular-toggle${showPopular ? " is-active" : ""}`}
              onClick={() => setShowPopular((on) => !on)}
              aria-pressed={showPopular}
              aria-label={ui[language].popularToggle}
              title={ui[language].popularToggle}
              data-popular-toggle
            >
              <FishingHook size={17} />
            </button>
          )}
          <button type="button" className="map-location-button" onClick={locate} aria-label={ui[language].locate}>
            <LocateFixed size={17} />
          </button>
          <button
            type="button"
            className="map-location-button"
            onClick={() => setFullscreen((on) => !on)}
            aria-pressed={fullscreen}
            aria-label={fullscreen ? ui[language].exitFullscreen : ui[language].fullscreen}
            title={fullscreen ? ui[language].exitFullscreen : ui[language].fullscreen}
          >
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>
      {locationError && (
        <div className="location-error">{language === "zh" ? "无法读取当前位置" : "Location unavailable"}</div>
      )}
      {tileError && <div className="location-error is-tile-error">{ui[language].tileError}</div>}
      {!spots.some((spot) => getBoundaryStart(spot)) && lakes.length === 0 && (
        <div className="range-status is-text-only">
          <MapPin size={15} />
          {ui[language].regionUnmapped}
        </div>
      )}
      {selectedLake && (
        <div className="range-status is-lake-status">
          <Droplets size={15} />
          {(() => {
            const latest = latestCatchableStocking(selectedLake) ?? latestStocking(selectedLake);
            if (latest) {
              return language === "zh"
                ? `${selectedLake.water.zh} · ${latest.date} 放流 ${latest.quantity.toLocaleString()} 条${lakeSpeciesName.zh[latest.species]}`
                : `${selectedLake.water.en} · Stocked ${latest.date} (${latest.quantity.toLocaleString()} ${lakeSpeciesName.en[latest.species]})`;
            }
            return `${selectedLake.water[language]} · ${selectedLake.species.map((s) => lakeSpeciesName[language][s]).join(language === "zh" ? " / " : " / ")}`;
          })()}
        </div>
      )}
      {selected && (
        <div
          className={`range-status${!waterwayPaths[selected.id]?.paths.length ? " is-text-only" : ""}${currentKind(selected) === "closed" ? " is-closed" : ""}`}
        >
          {waterwayPaths[selected.id]?.paths.length
            ? <span className="range-line-swatch" />
            : <MapPin size={15} />}
          {!waterwayPaths[selected.id]?.paths.length
            ? ui[language].textOnlyRange
            : currentKind(selected) === "closed"
              ? ui[language].closedRange
              : waterwayPaths[selected.id]?.entire
                ? ui[language].entireRange
                : ui[language].highlightedRange}
        </div>
      )}
      <div className="map-legend" aria-label={language === "zh" ? "地图图例" : "Map legend"}>
        {spots.length > 0 && (
          <>
            <span className="boundary-legend"><i>{language === "zh" ? "起" : "S"}</i>{ui[language].boundaryStart}</span>
            <span className="boundary-legend is-reference"><i>{language === "zh" ? "参" : "R"}</i>{ui[language].referencePoint}</span>
          </>
        )}
        {popularHere.length > 0 && (
          <span className="popular-legend"><i><FishingHook size={11} /></i>{ui[language].popularLegend}</span>
        )}
        {lakes.length > 0 && (
          <>
            <span><i className="legend-dot marker-lake-fresh" />{ui[language].lakeLegendFresh}</span>
            <span><i className="legend-dot marker-lake-bass" />{ui[language].lakeLegendBass}</span>
            <span><i className="legend-dot marker-lake" />{ui[language].lakeLegendOther}</span>
          </>
        )}
        {spots.length > 0 && (["retain", "release", "gear", "closed", "pending", "inactive"] as const).map((kind) => (
          <span key={kind}><i className={`legend-dot marker-${kind}`} />{ui[language][kind]}</span>
        ))}
      </div>
    </div>
  );
}

function StatusPill({ kind, language }: { kind: ReturnType<typeof currentKind>; language: Language }) {
  return <span className={`status-pill status-${kind}`}>{ui[language][kind]}</span>;
}

function RuleList({ spot, language }: { spot: FishingSpot; language: Language }) {
  return (
    <div className="rule-list">
      {spot.rules.map((item, index) => {
        const active = isRuleActive(item);
        return (
          <div className={`rule-row rule-${item.kind}${active ? " is-active" : ""}`} key={`${item.species.join("-")}-${index}`}>
            <div className="rule-species">
              <Fish size={16} />
              <strong>{item.species.map((name) => speciesName[language][name]).join(language === "zh" ? "、" : ", ")}</strong>
              {active && <span className="today-dot">{ui[language].todayLabel}</span>}
            </div>
            <div>
              <span className="rule-label">{ui[language].season}</span>
              <span>{item.season[language]}</span>
            </div>
            {item.stretch && (
              <div>
                <span className="rule-label">{ui[language].stretch}</span>
                <span>{item.stretch[language]}</span>
              </div>
            )}
            <div>
              <span className="rule-label">{ui[language].regulation}</span>
              <strong>{item.regulation[language]}</strong>
            </div>
            <NoticeDetails rule={item} language={language} />
          </div>
        );
      })}
    </div>
  );
}

export default function FishingExplorer() {
  const [language, setLanguage] = useLanguage();
  const [mode, setMode] = useState<CategoryMode>("all");
  const [waterType, setWaterType] = useState<WaterTypeFilter>("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [lakeFilter, setLakeFilter] = useState<LakeFilter>("all");
  const [query, setQuery] = useState("");
  const [regionId, setRegionId] = useState(defaultRegionId);
  const [selectedId, setSelectedId] = useState<string | null>("alouette-upper");
  const [selectedLakeId, setSelectedLakeId] = useState<string | null>(null);
  // Holds the reach the checker opened on; null means closed.
  const [checking, setChecking] = useState<{ spot: FishingSpot | null; lake: LakeSpot | null } | null>(null);
  const closeChecker = useCallback(() => setChecking(null), []);
  // Stamped so asking for the same spot twice still flies back to it.
  const [popularFocus, setPopularFocus] = useState<{ id: string; at: number } | null>(null);
  const showPopularSpot = useCallback((id: string) => {
    setPopularFocus({ id, at: Date.now() });
    document.querySelector(".map-wrap")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const region = regionById(regionId);
  const regionSpots = useMemo(
    () => fishingSpots.filter((spot) => spot.region === regionId),
    [regionId],
  );
  const regionLakes = useMemo(
    () => lakeSpots.filter((lake) => lake.region === regionId),
    [regionId],
  );
  const troutLakesCount = useMemo(
    () => regionLakes.filter((lake) => lakeHasTrout(lake) || lake.stocking.length > 0).length,
    [regionLakes],
  );
  const bassLakesCount = useMemo(
    () => regionLakes.filter((lake) => lakeHasBass(lake) || lake.species.includes("Kokanee")).length,
    [regionLakes],
  );

  const filtered = useMemo(() => {
    if (mode === "trout" || mode === "bass") return [];
    const needle = query.trim().toLocaleLowerCase();
    return regionSpots
      .filter((spot) => {
        const searchable = `${spot.water.en} ${spot.water.zh} ${spot.area.en} ${spot.area.zh}`.toLocaleLowerCase();
        if (needle && !searchable.includes(needle)) return false;
        if (filter === "today") return spot.rules.some((item) => isRuleActive(item));
        if (filter === "closures") return spot.rules.some((item) => item.kind === "closed");
        if (filter !== "all") {
          // "All" rows cover every species, so they answer a species filter too.
          return spot.rules.some(
            (item) => item.species.includes(filter) || item.species.includes("All"),
          );
        }
        return true;
      })
      .sort((a, b) => {
        const status = statusRank[currentKind(a)] - statusRank[currentKind(b)];
        return status || a.water[language].localeCompare(b.water[language], language === "zh" ? "zh-CN" : "en-CA");
      });
  }, [filter, language, mode, query, regionSpots]);

  const filteredLakes = useMemo(() => {
    if (mode === "salmon") return [];
    // In "all" mode, if user picked a salmon-only filter (like Chinook/Closures), hide lakes so the filter stays faithful.
    if (mode === "all" && filter !== "all") return [];
    const needle = query.trim().toLocaleLowerCase();
    return regionLakes.filter((lake) => {
      if (mode === "trout" && !lakeHasTrout(lake) && lake.stocking.length === 0) return false;
      if (mode === "bass" && !lakeHasBass(lake) && !lake.species.includes("Kokanee")) return false;
      if (mode === "trout" || mode === "bass") {
        if (lakeFilter === "catchable" && !latestCatchableStocking(lake)) return false;
        if (lakeFilter === "shore" && !lake.shoreFriendly) return false;
        if (lakeFilter === "cutthroat" && !lake.species.includes("Cutthroat")) return false;
        if (lakeFilter === "kokanee" && !lake.species.includes("Kokanee")) return false;
      }
      if (needle) {
        const spText = lake.species.map((s) => `${lakeSpeciesName.en[s]} ${lakeSpeciesName.zh[s]}`).join(" ");
        const searchable = `${lake.water.en} ${lake.water.zh} ${lake.town.en} ${lake.town.zh} ${spText}`.toLocaleLowerCase();
        if (!searchable.includes(needle)) return false;
      }
      return true;
    });
  }, [filter, lakeFilter, mode, query, regionLakes]);

  const selected = regionSpots.find((spot) => spot.id === selectedId) ?? null;
  const selectedLake = regionLakes.find((lake) => lake.id === selectedLakeId) ?? null;
  const displayedRivers = waterType === "lake" ? [] : filtered;
  const displayedLakes = waterType === "river" ? [] : filteredLakes;
  const activeCount = regionSpots.filter((spot) => spot.rules.some((item) => isRuleActive(item))).length;
  const unmappedCount = displayedRivers.filter((spot) => !getBoundaryStart(spot)).length;
  const totalVisibleCount = displayedRivers.length + displayedLakes.length;

  const changeRegion = (nextId: string) => {
    setRegionId(nextId);
    setSelectedId(null);
    setSelectedLakeId(null);
    setWaterType("all");
    setFilter("all");
    setLakeFilter("all");
    setQuery("");
  };

  const changeMode = (nextMode: CategoryMode) => {
    setMode(nextMode);
    setWaterType("all");
    setFilter("all");
    setLakeFilter("all");
    if (nextMode === "trout" || nextMode === "bass") {
      setSelectedId(null);
    } else if (nextMode === "salmon") {
      setSelectedLakeId(null);
    }
  };

  const selectSpot = (id: string) => {
    setSelectedLakeId(null);
    setSelectedId(id);
    requestAnimationFrame(() => {
      document.querySelector(`[data-spot="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const selectLake = (id: string) => {
    setSelectedId(null);
    setSelectedLakeId(id);
    requestAnimationFrame(() => {
      document.querySelector(`[data-lake="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const resetFilters = () => {
    setWaterType("all");
    setFilter("all");
    setLakeFilter("all");
    setQuery("");
  };

  // Only offer a species chip when the region actually lists that species.
  const regionSpecies = speciesFilters.filter((species) =>
    regionSpots.some((spot) => spot.rules.some((item) => item.species.includes(species))),
  );

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: ui[language].all },
    { id: "today", label: ui[language].today },
    ...regionSpecies.map((species) => ({ id: species as Filter, label: speciesName[language][species] })),
    { id: "closures", label: ui[language].closures },
  ];

  const lakeFilters: { id: LakeFilter; label: string }[] = [
    { id: "all", label: ui[language].lakeAll },
    ...(mode === "trout" ? [{ id: "catchable" as const, label: ui[language].lakeCatchable }] : []),
    { id: "shore", label: ui[language].lakeShore },
    { id: "cutthroat", label: ui[language].lakeCutthroat },
    { id: "kokanee", label: ui[language].lakeKokanee },
  ];

  const modeTabs: { id: CategoryMode; label: string; count: number }[] = [
    { id: "all", label: ui[language].modeAll, count: regionSpots.length + regionLakes.length },
    { id: "salmon", label: ui[language].modeSalmon, count: regionSpots.length },
    { id: "trout", label: ui[language].modeTrout, count: troutLakesCount },
    { id: "bass", label: ui[language].modeBass, count: bassLakesCount },
  ];

  return (
    <main className="site-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><BrandLogo size={26} /></div>
          <div className="brand-copy">
            <span>{`${language === "zh" ? "DFO 第 " + region.id + " 区" : "DFO Region " + region.id} · ${region.name[language]}`}</span>
            <strong>{language === "zh" ? "BC 钓鱼地图" : "BC Fishing Map"}</strong>
          </div>
        </div>
        <div className="topbar-spacer" />
        <Link
          className="source-link tips-nav"
          href="/tips"
          aria-label={language === "zh" ? "钓法" : "How to fish"}
          title={language === "zh" ? "钓法" : "How to fish"}
        >
          <BookOpen size={15} />
          <span>{language === "zh" ? "钓法" : "How to fish"}</span>
        </Link>
        <Link
          className="source-link log-nav"
          href="/log"
          aria-label={language === "zh" ? "我的渔获" : "Catch log"}
          title={language === "zh" ? "我的渔获" : "Catch log"}
          data-log-nav
        >
          <BookMarked size={15} />
          <span>{language === "zh" ? "我的渔获" : "Catch log"}</span>
        </Link>
        <a
          className="source-link licence-nav"
          href="https://www2.gov.bc.ca/gov/content/sports-culture/recreation/fishing-hunting/wild-system/wild-login"
          target="_blank"
          rel="noreferrer"
          aria-label={language === "zh" ? "购买鱼证" : "Buy a fishing licence"}
          title={language === "zh" ? "购买 BC 淡水鱼证（省政府 WILD）" : "Buy a BC freshwater fishing licence (WILD)"}
          data-licence-nav
        >
          <Ticket size={15} />
          <span>{language === "zh" ? "购买鱼证" : "Licence"}</span>
        </a>
        <button className="catch-button" type="button" onClick={() => setChecking({ spot: selected, lake: selected ? null : selectedLake })} data-catch-open="topbar">
          <Camera size={16} />
          <span>{ui[language].catchCheck}</span>
        </button>
        <a className="source-link dfo-link" href={region.sourceUrl} target="_blank" rel="noreferrer">
          <span><Check size={15} />{ui[language].source}</span>
          <ExternalLink size={14} />
        </a>
        <button
          className="language-button"
          type="button"
          onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
          aria-label={language === "zh" ? "Switch to English" : "切换到中文"}
        >
          <Languages size={17} />
          {language === "zh" ? "EN" : "中文"}
        </button>
      </header>

      <section className="intro">
        <div className="intro-content">
          <p className="eyebrow"><Sparkles size={13} />{ui[language].eyebrow}</p>
          <h1>{ui[language].title}</h1>
          <p className="intro-copy">{ui[language].subtitle}</p>
          <a className="intro-cta" href="#explorer">
            {ui[language].explore}<ChevronDown size={16} />
          </a>
        </div>
        <div className="hero-summary">
          <div className="hero-stat hero-stat-primary">
            <span><MapPin size={16} />{ui[language].waters}</span>
            <strong>{regionSpots.length}</strong>
          </div>
          {regionLakes.length > 0 ? (
            <div className="hero-stat hero-stat-lake">
              <span><Droplets size={16} />{ui[language].lakesStat}</span>
              <strong>{regionLakes.length}</strong>
            </div>
          ) : (
            <div className="hero-stat">
              <span><CalendarDays size={16} />{ui[language].liveNow}</span>
              <strong>{activeCount}</strong>
            </div>
          )}
          <div className="intro-meta">
            <span>{`${ui[language].updated}${sourceModifiedFor(regionId, language) ?? "—"}`}</span>
            {regionLakes.length > 0 ? (
              <span className="source-note"><Droplets size={12} />{`${ui[language].stockingUpdated}${stockingFetchedAt}`}</span>
            ) : (
              <span className="source-note"><Check size={12} />{ui[language].sourceNote}</span>
            )}
          </div>
        </div>
      </section>

      <nav className="mode-tabs" role="tablist" aria-label={language === "zh" ? "鱼种与水域类型" : "Species and water type"}>
        {modeTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            className={`mode-tab${mode === tab.id ? " is-active" : ""}`}
            onClick={() => changeMode(tab.id)}
            data-mode-tab={tab.id}
          >
            <span>{tab.label}</span>
            <em>{tab.count}</em>
          </button>
        ))}
      </nav>

      <section className="controlbar" aria-label={language === "zh" ? "搜索和筛选" : "Search and filters"}>
        <label className="region-picker">
          <span className="sr-only">{ui[language].region}</span>
          <Globe size={17} />
          <select value={regionId} onChange={(event) => changeRegion(event.target.value)}>
            {regions.map((item) => (
              <option key={item.id} value={item.id}>
                {`${language === "zh" ? "第 " + item.id + " 区" : "Region " + item.id} · ${item.name[language]} (${item.waters})`}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <label className="searchbox">
          <Search size={18} />
          <span className="sr-only">{ui[language].search}</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ui[language].search} />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label={language === "zh" ? "清除搜索" : "Clear search"}>
              <X size={15} />
            </button>
          )}
        </label>
        <div className="filters">
          {mode === "trout" || mode === "bass"
            ? lakeFilters.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={lakeFilter === item.id ? "is-active" : ""}
                  onClick={() => setLakeFilter(item.id)}
                >
                  {item.label}
                </button>
              ))
            : filters.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={filter === item.id ? "is-active" : ""}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
        </div>
        <div className="result-count">
          {mode === "trout" || mode === "bass" ? (
            <>
              <strong>{filteredLakes.length}</strong> {ui[language].lakesStat}
            </>
          ) : (
            <>
              <strong>{filtered.length}</strong> {ui[language].results}
              {filteredLakes.length > 0 && (
                <>
                  <span>·</span>
                  <strong>{filteredLakes.length}</strong> {ui[language].lakesStat}
                </>
              )}
              <span>·</span>
              <strong>{activeCount}</strong> {ui[language].active}
            </>
          )}
        </div>
      </section>

      <section className="explorer" id="explorer">
        <FishingMap
          spots={displayedRivers}
          lakes={displayedLakes}
          selected={selected}
          selectedLake={selectedLake}
          language={language}
          regionId={regionId}
          onSelect={selectSpot}
          onSelectLake={selectLake}
          popularFocus={popularFocus}
        />

        <aside className="water-list" aria-label={language === "zh" ? "水域列表" : "Water list"}>
          <div className="list-sticky-top">
            <div className="list-header">
              <div>
                <strong>{ui[language].listTitle}</strong>
                <span>{ui[language].listHint}</span>
              </div>
              <span className="list-count">{totalVisibleCount}</span>
            </div>
            <div className="list-type-filter" role="group" aria-label={language === "zh" ? "按河流或湖泊筛选" : "Filter by river or lake"}>
              <button
                type="button"
                className={waterType === "all" ? "is-active" : ""}
                onClick={() => setWaterType("all")}
                aria-pressed={waterType === "all"}
              >
                <span>{ui[language].waterTypeAll}</span>
                <em>{filtered.length + filteredLakes.length}</em>
              </button>
              <button
                type="button"
                className={waterType === "river" ? "is-active" : ""}
                onClick={() => setWaterType("river")}
                aria-pressed={waterType === "river"}
              >
                <span>{ui[language].waterTypeRiver}</span>
                <em>{filtered.length}</em>
              </button>
              <button
                type="button"
                className={waterType === "lake" ? "is-active" : ""}
                onClick={() => setWaterType("lake")}
                aria-pressed={waterType === "lake"}
              >
                <span>{ui[language].waterTypeLake}</span>
                <em>{filteredLakes.length}</em>
              </button>
            </div>
          </div>
          {unmappedCount > 0 && (
            <p className="list-notice">
              <MapPin size={14} />
              {language === "zh"
                ? `${unmappedCount} ${ui.zh.unmapped}`
                : `${unmappedCount} ${ui.en.unmapped}`}
            </p>
          )}
          {(mode === "trout" || mode === "bass") && regionLakes.length === 0 ? (
            <div className="empty-state">
              <Droplets size={26} />
              <p>{ui[language].lakesRegionNotice}</p>
              <button type="button" onClick={() => changeRegion("2")}>{ui[language].switchToRegion2}</button>
            </div>
          ) : mode === "salmon" && regionSpots.length === 0 ? (
            // Region 5 publishes prose instead of a table, so there is nothing
            // to filter and the region-wide rules below are the full listing.
            <div className="empty-state">
              <ShieldAlert size={26} />
              <p>{ui[language].regionEmpty}</p>
            </div>
          ) : totalVisibleCount === 0 ? (
            <div className="empty-state">
              <Search size={26} />
              <p>{ui[language].noResults}</p>
              <button type="button" onClick={resetFilters}>{ui[language].reset}</button>
            </div>
          ) : (
            <>
              {mode === "all" && displayedRivers.length > 0 && displayedLakes.length > 0 && (
                <div className="list-group-heading">
                  <Waves size={14} />
                  <span>{ui[language].sectionRivers}</span>
                  <em>{displayedRivers.length}</em>
                </div>
              )}
              {displayedRivers.map((spot, index) => {
              const isSelected = selectedId === spot.id;
              const kind = currentKind(spot);
              const boundaryPoint = getBoundaryStart(spot);
              const waterway = waterwayPaths[spot.id];
              return (
                <article
                  className={`water-card${isSelected ? " is-selected" : ""}`}
                  key={spot.id}
                  data-spot={spot.id}
                >
                  <button
                    type="button"
                    className="water-card-summary"
                    onClick={() => {
                      setSelectedLakeId(null);
                      setSelectedId(isSelected ? null : spot.id);
                    }}
                    aria-expanded={isSelected}
                  >
                    <span className={`list-index marker-${kind}`}><b>{index + 1}</b></span>
                    <span className="water-card-title">
                      <strong>{spot.water.en}</strong>
                      <span>{spot.area[language]}</span>
                    </span>
                    <span className="card-meta">
                      <StatusPill kind={kind} language={language} />
                      <ChevronDown className="card-chevron" size={16} />
                    </span>
                  </button>

                  {isSelected && (
                    <div className="water-card-detail">
                      <div className="detail-heading">
                        <span>{ui[language].details}</span>
                        <button type="button" onClick={() => setSelectedId(null)} aria-label={ui[language].close}><X size={16} /></button>
                      </div>
                      {spot.section && (
                        <div className="area-copy">
                          <span>{ui[language].section}</span>
                          <p>{spot.section[language]}</p>
                        </div>
                      )}
                      <div className="area-copy">
                        <span>{ui[language].area}</span>
                        <p>{spot.area[language]}</p>
                      </div>
                      {spot.notes?.map((note) => (
                        <div className="area-copy" key={note.en}>
                          <span>{ui[language].note}</span>
                          <p>{note[language]}</p>
                        </div>
                      ))}
                      {boundaryPoint ? (
                        <div className={`boundary-point${boundaryPoint.kind === "reference" ? " is-reference" : ""}`}>
                          <Flag size={17} />
                          <div>
                            <span>{boundaryPoint.kind === "start" ? ui[language].boundaryStart : ui[language].referencePoint}</span>
                            <p>{boundaryPoint.label[language]}</p>
                            {boundaryPoint.approximate && <small>{ui[language].approximate}</small>}
                          </div>
                        </div>
                      ) : (
                        <div className="boundary-point is-unlocated">
                          <MapPin size={17} />
                          <div>
                            <span>{ui[language].unlocated}</span>
                          </div>
                        </div>
                      )}
                      {boundaryPoint && waterway?.endpoints
                        .filter(
                          (endpoint) =>
                            endpoint.coordinates[0] !== boundaryPoint.coordinates[0] ||
                            endpoint.coordinates[1] !== boundaryPoint.coordinates[1],
                        )
                        .map((endpoint) => (
                          <div
                            className="boundary-point boundary-end"
                            key={`${endpoint.coordinates[0]},${endpoint.coordinates[1]}`}
                          >
                            <MapPin size={17} />
                            <div>
                              <span>
                                {endpoint.role === "start" ? ui[language].rangeStart : ui[language].rangeEnd}
                              </span>
                              <p>{endpoint.label[language]}</p>
                              {endpoint.approximate && <small>{ui[language].approximate}</small>}
                            </div>
                          </div>
                        ))}
                      <RuleList spot={spot} language={language} />
                      <ConditionsPanel spot={spot} language={language} />
                      <PopularSpotList reachId={spot.id} language={language} onShow={showPopularSpot} />
                      <button className="catch-here-button" type="button" onClick={() => setChecking({ spot, lake: null })} data-catch-open="card">
                        <Camera size={16} />{ui[language].catchCheckHere}
                      </button>
                      <div className="detail-actions">
                        {boundaryPoint && (
                          <a
                            className="navigate-button"
                            href={`https://www.google.com/maps/dir/?api=1&destination=${boundaryPoint.coordinates[0]},${boundaryPoint.coordinates[1]}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Navigation size={17} />{ui[language].navigate}
                          </a>
                        )}
                        <a className="official-button" href={`${region.sourceUrl}${spot.sourceAnchor ? `#${spot.sourceAnchor}` : ""}`} target="_blank" rel="noreferrer">
                          {ui[language].official}<ExternalLink size={15} />
                        </a>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
              {mode === "all" && displayedRivers.length > 0 && displayedLakes.length > 0 && (
                <div className="list-group-heading is-lake">
                  <Droplets size={14} />
                  <span>{ui[language].sectionLakes}</span>
                  <em>{displayedLakes.length}</em>
                </div>
              )}
              {displayedLakes.map((lake, index) => (
                <LakeCard
                  key={lake.id}
                  lake={lake}
                  index={index}
                  language={language}
                  isSelected={selectedLakeId === lake.id}
                  onCheckHere={() => setChecking({ spot: null, lake })}
                  onToggle={() => {
                    setSelectedId(null);
                    setSelectedLakeId(selectedLakeId === lake.id ? null : lake.id);
                  }}
                />
              ))}
            </>
          )}
        </aside>
      </section>

      <footer>
        <span>Built from DFO Pacific Region salmon tables, GoFishBC stocking reports, and BC Freshwater Fishing Regulations.</span>
        <div className="footer-links">
          <a href={region.sourceUrl} target="_blank" rel="noreferrer">DFO Pacific Region <ExternalLink size={13} /></a>
          <a href="https://www.gofishbc.com/stocked-fish/" target="_blank" rel="noreferrer">GoFishBC Stocking <ExternalLink size={13} /></a>
        </div>
      </footer>

      {checking && (
        <CatchChecker
          language={language}
          initialSpot={checking.spot}
          initialLake={checking.lake}
          initialRegionId={regionId}
          onClose={closeChecker}
        />
      )}
    </main>
  );
}
