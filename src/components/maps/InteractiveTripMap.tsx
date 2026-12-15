"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
import { Compass, ExternalLink, MapPin, Navigation } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import type { SerializedAccommodation, SerializedItineraryDay } from "@/types/trip";

interface InteractiveTripMapProps {
  destination: string;
  centerLat: number | null;
  centerLng: number | null;
  days: SerializedItineraryDay[];
  accommodations: SerializedAccommodation[];
}

function decodePolyline(encoded: string): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

export function InteractiveTripMap({
  destination,
  centerLat,
  centerLng,
  days,
  accommodations,
}: InteractiveTripMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(days[0]?.dayNumber ?? 1);
  const clientMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";
  const [mapError, setMapError] = useState<string | null>(() =>
    clientMapsKey
      ? null
      : "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured. Add your Google Maps JavaScript API key in .env to render the interactive map canvas."
  );
  const [routeNotice, setRouteNotice] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const currentDay = useMemo(
    () => days.find((d) => d.dayNumber === selectedDay) ?? days[0],
    [days, selectedDay]
  );

  const mappableStops = useMemo(
    () =>
      (currentDay?.activities ?? []).filter(
        (a) => typeof a.latitude === "number" && typeof a.longitude === "number"
      ),
    [currentDay]
  );

  const mappableHotels = useMemo(
    () =>
      accommodations.filter(
        (h) => typeof h.latitude === "number" && typeof h.longitude === "number"
      ),
    [accommodations]
  );

  useEffect(() => {
    if (!clientMapsKey || !mapRef.current) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        setOptions({ key: clientMapsKey, v: "weekly" });
        const { Map } = (await importLibrary("maps")) as google.maps.MapsLibrary;
        if (cancelled || !mapRef.current) return;

        const defaultCenter = {
          lat: mappableStops[0]?.latitude ?? centerLat ?? 26.9124,
          lng: mappableStops[0]?.longitude ?? centerLng ?? 75.7873,
        };

        const map = new Map(mapRef.current, {
          center: defaultCenter,
          zoom: 13,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
        });
        setMapReady(true);

        const bounds = new google.maps.LatLngBounds();
        const infoWindow = new google.maps.InfoWindow();

        // Hotel markers
        mappableHotels.forEach((hotel) => {
          const pos = { lat: hotel.latitude!, lng: hotel.longitude! };
          bounds.extend(pos);
          const marker = new google.maps.Marker({
            position: pos,
            map,
            title: hotel.name,
            label: { text: "H", color: "#ffffff", fontWeight: "bold" },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 12,
              fillColor: "#7A5528",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
            },
          });
          marker.addListener("click", () => {
            infoWindow.setContent(
              `<div style="color:#191C1B;max-width:220px"><strong>${hotel.name}</strong><br/><small>Hotel · ${hotel.address}</small></div>`
            );
            infoWindow.open(map, marker);
          });
        });

        // Numbered activity markers
        mappableStops.forEach((stop, index) => {
          const pos = { lat: stop.latitude!, lng: stop.longitude! };
          bounds.extend(pos);
          const isRestaurant = stop.category === "RESTAURANT";
          const marker = new google.maps.Marker({
            position: pos,
            map,
            title: stop.placeName,
            label: { text: String(index + 1), color: "#ffffff", fontWeight: "bold" },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 13,
              fillColor: isRestaurant ? "#3B6280" : "#006A60",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
            },
          });
          marker.addListener("click", () => {
            infoWindow.setContent(
              `<div style="color:#191C1B;max-width:240px">
                <strong>${index + 1}. ${stop.placeName}</strong><br/>
                <small>${stop.startTime}–${stop.endTime} · ${stop.category}</small><br/>
                <small>${stop.address ?? ""}</small>
              </div>`
            );
            infoWindow.open(map, marker);
          });
        });

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, 56);
        }

        // Fetch real route polylines via Google Routes API backend
        let missingRouteLegs = 0;
        for (let i = 0; i < mappableStops.length - 1; i++) {
          const origin = mappableStops[i];
          const dest = mappableStops[i + 1];
          const routeRes = await fetch("/api/routes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              origin: { latitude: origin.latitude, longitude: origin.longitude },
              destination: { latitude: dest.latitude, longitude: dest.longitude },
              transportMode: dest.transportMode,
            }),
          });
          const leg = await routeRes.json();
          if (leg?.available && leg?.encodedPolyline) {
            const path = decodePolyline(leg.encodedPolyline);
            new google.maps.Polyline({
              path,
              geodesic: true,
              strokeColor: "#006A60",
              strokeOpacity: 0.9,
              strokeWeight: 4,
              map,
            });
          } else {
            missingRouteLegs++;
          }
        }

        if (missingRouteLegs > 0) {
          setRouteNotice(
            "Some route polylines could not be fetched from Google Routes API (check GOOGLE_MAPS_SERVER_API_KEY). Straight-line distances are intentionally not drawn as road routes."
          );
        } else {
          setRouteNotice(null);
        }
      } catch (err) {
        if (!cancelled) {
          setMapError(
            err instanceof Error ? err.message : "Failed to load Google Maps JavaScript API."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clientMapsKey, centerLat, centerLng, mappableStops, mappableHotels]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {days.map((d) => (
            <Button
              key={d.id}
              size="small"
              variant={d.dayNumber === selectedDay ? "contained" : "outlined"}
              onClick={() => setSelectedDay(d.dayNumber)}
            >
              Day {d.dayNumber}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Chip size="small" label="Attractions (Teal)" color="primary" />
          <Chip size="small" label="Restaurants (Blue)" color="secondary" />
          <Chip size="small" label="Hotels (H)" variant="outlined" />
        </div>
      </div>

      {mapError && <Alert severity="info">{mapError}</Alert>}
      {routeNotice && <Alert severity="warning">{routeNotice}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <Card className="overflow-hidden">
            {clientMapsKey ? (
              <div className="relative w-full h-[460px]">
                <div ref={mapRef} className="w-full h-full" />
                {!mapReady && !mapError && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1715] via-[#0F2420] to-[#132E29] text-white p-6 text-center space-y-4">
                    <div className="relative w-16 h-16 flex items-center justify-center">
                      <motion.span
                        animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                        className="absolute inset-1 rounded-full border-2 border-[#6ED8C8]"
                      />
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                        className="w-12 h-12 rounded-2xl bg-[#6ED8C8] text-[#04231F] flex items-center justify-center shadow-lg"
                      >
                        <Compass className="w-6 h-6" />
                      </motion.div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold">Loading Interactive Google Map</p>
                      <p className="text-xs text-white/70">
                        Plotting Day {currentDay?.dayNumber ?? selectedDay} pins & real route polylines for{" "}
                        {destination}...
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-[420px] flex flex-col items-center justify-center p-8 text-center space-y-3 bg-[var(--m3-surface-container)]">
                <Compass className="w-10 h-10 text-[var(--m3-primary)]" />
                <h3 className="text-lg font-bold">Google Maps Canvas Ready</h3>
                <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md">
                  Set <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> and{" "}
                  <code>GOOGLE_MAPS_SERVER_API_KEY</code> in <code>.env</code> to display live
                  interactive pins and Google Routes polylines for {destination}.
                </p>
                <Button
                  component="a"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    destination
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  endIcon={<ExternalLink className="w-4 h-4" />}
                >
                  Open {destination} in Google Maps
                </Button>
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <Card>
            <CardContent className="p-4 space-y-3 max-h-[460px] overflow-y-auto">
              <h3 className="font-bold text-base">
                Day {currentDay?.dayNumber} Stops ({currentDay?.activities.length ?? 0})
              </h3>
              {(currentDay?.activities ?? []).map((act, idx) => (
                <div
                  key={act.id}
                  className="p-3 rounded-2xl bg-[var(--m3-surface-container)] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">
                      {idx + 1}. {act.placeName}
                    </span>
                    <Chip size="small" label={act.startTime} />
                  </div>
                  <p className="text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {act.address || "Address unverified"}
                  </p>
                  {idx > 0 && (
                    <p className="text-[var(--m3-primary)] flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> {act.transportMode} ·{" "}
                      {act.distanceFromPrevKm} km ({act.travelDuration} min)
                    </p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
