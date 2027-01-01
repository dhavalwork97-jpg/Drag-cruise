/**
 * Multi-Track Environment Engine
 * Defines Ahmedabad, Sabarmati Riverfront, Red Rock Desert (and Sunset Coast for fallback/legacy compatibility)
 */

export const TRACKS = {
  ahmedabad: {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    subtitle: 'SG Highway city drive with Gujarati signboards and chai tapris',
    lighting: {
      sunColor: 0xffe8c2,
      sunIntensity: 2.9,
      fogColor: '#f0d8ba',
      fogDensity: 0.0019,
      exposure: 1.08,
      contrast: 1.24,
      bloom: 0.14
    },
    road: {
      tint: '#5a5856',
      wet: 0.08,
      roughness: 0.85
    },
    terrain: {
      cliffTint: '#bda689',
      seaVisible: false,
      gullsVisible: false,
      ahmedabadVisible: true,
      riverfrontVisible: false
    }
  },

  riverfront: {
    id: 'riverfront',
    name: 'Riverfront',
    subtitle: 'Sabarmati Riverfront twilight drive with Atal Bridge and Flower Park',
    lighting: {
      sunColor: 0xffb380,
      sunIntensity: 1.15,
      fogColor: '#2a2a42',
      fogDensity: 0.0021,
      exposure: 1.04,
      contrast: 1.28,
      bloom: 0.28
    },
    road: {
      tint: '#3c404b',
      wet: 0.34,
      roughness: 0.62
    },
    terrain: {
      cliffTint: '#363b4c',
      seaVisible: false,
      gullsVisible: false,
      ahmedabadVisible: false,
      riverfrontVisible: true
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
      gullsVisible: false,
      ahmedabadVisible: false,
      riverfrontVisible: false
    }
  },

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
      gullsVisible: true,
      ahmedabadVisible: false,
      riverfrontVisible: false
    }
  }
};

export function getTrackConfig(trackId) {
  return TRACKS[trackId] || TRACKS.ahmedabad;
}

export function applyTrack(trackId, ctx) {
  const cfg = getTrackConfig(trackId);
  if (!ctx) return cfg;

  const { sun, look, roadMat, seaMesh, cliffMesh, gulls, trafficManager } = ctx;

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

  if (trafficManager && typeof trafficManager.setNightMode === 'function') {
    trafficManager.setNightMode(Boolean(cfg.terrain.riverfrontVisible));
  }

  return cfg;
}
