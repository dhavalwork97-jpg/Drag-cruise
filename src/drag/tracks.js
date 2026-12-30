/**
 * Multi-Track Environment Engine
 * Defines Sunset Coast, Midnight Neon, and Red Rock Desert
 */

export const TRACKS = {
  sunset: {
    id: 'sunset',
    name: 'Sunset Coast',
    subtitle: 'Golden hour seaside highway with ocean surf',
    lighting: {
      sunColor: 0xfff0d0,
      sunIntensity: 2.8,
      fogColor: '#fff',
      fogDensity: 0.0018,
      exposure: 1.1,
      contrast: 1.25,
      bloom: 0.12
    },
    road: {
      tint: '#ffffff',
      wet: 0.24,
      roughness: 0.8
    },
    terrain: {
      cliffTint: '#c9b7a4',
      seaVisible: true,
      gullsVisible: true
    }
  },

  neon: {
    id: 'neon',
    name: 'Midnight Neon',
    subtitle: 'Midnight street racing with rain-slicked asphalt & neon glow',
    lighting: {
      sunColor: 0x6688cc,
      sunIntensity: 1.1,
      fogColor: '#0b101d',
      fogDensity: 0.0035,
      exposure: 1.35,
      contrast: 1.4,
      bloom: 0.25
    },
    road: {
      tint: '#1a1d24',
      wet: 0.85,
      roughness: 0.15
    },
    terrain: {
      cliffTint: '#2b2e38',
      seaVisible: true,
      gullsVisible: false
    }
  },

  desert: {
    id: 'desert',
    name: 'Red Rock Desert',
    subtitle: 'Sunbaked canyon sprint flanked by towering sandstone cliffs',
    lighting: {
      sunColor: 0xfffaea,
      sunIntensity: 3.5,
      fogColor: '#e0c4a4',
      fogDensity: 0.0024,
      exposure: 1.05,
      contrast: 1.3,
      bloom: 0.10
    },
    road: {
      tint: '#7a7065',
      wet: 0.02,
      roughness: 0.95
    },
    terrain: {
      cliffTint: '#b84e31',
      seaVisible: false,
      gullsVisible: false
    }
  }
};

export function getTrackConfig(trackId) {
  return TRACKS[trackId] || TRACKS.sunset;
}

export function applyTrack(trackId, ctx) {
  const cfg = getTrackConfig(trackId);
  if (!ctx) return cfg;

  const { sun, look, roadMat, seaMesh, cliffMesh, gulls } = ctx;

  if (sun) {
    sun.color.setHex(cfg.lighting.sunColor);
    sun.intensity = cfg.lighting.sunIntensity;
  }

  if (look && look.o) {
    look.o.fogColor = cfg.lighting.fogColor;
    look.o.fog = cfg.lighting.fogDensity;
    look.o.exposure = cfg.lighting.exposure;
    look.o.contrast = cfg.lighting.contrast;
    look.o.bloom = cfg.lighting.bloom;
  }

  if (roadMat) {
    if (roadMat.color) roadMat.color.set(cfg.road.tint);
    if (roadMat.userData && roadMat.userData.wet) {
      roadMat.userData.wet.value = cfg.road.wet;
    }
    if (roadMat.roughness !== undefined) {
      roadMat.roughness = cfg.road.roughness;
    }
  }

  if (seaMesh) {
    seaMesh.visible = cfg.terrain.seaVisible;
  }

  if (cliffMesh && cliffMesh.material && cliffMesh.material.color) {
    cliffMesh.material.color.set(cfg.terrain.cliffTint);
  }

  if (gulls && Array.isArray(gulls)) {
    for (const g of gulls) {
      if (g.g) g.g.visible = cfg.terrain.gullsVisible;
    }
  }

  return cfg;
}
