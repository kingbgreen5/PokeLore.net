import { useEffect, useMemo, useState } from 'react';
import { formatPokemonDisplayName } from '../../../src/utils/pokemonNames.js';
import { getPokemonCardSources } from '../../../src/utils/pokemonSprites.js';

const clampZoom = value => Math.min(4, Math.max(.08, value));
const formatHeight = height => { const inches = Math.round(Number(height) / 10 * 39.3701); return `${Math.floor(inches / 12)}' ${inches % 12}"`; };
const visualHeight = (pokemon, corrections) => Number(pokemon.height) * Number(corrections[pokemon.id]?.factor ?? corrections[pokemon.id] ?? 1);

function sizing(bounds, visibleHeight) {
  if (bounds?.visibleBounds?.height && bounds?.height) {
    const scale = visibleHeight / bounds.visibleBounds.height;
    return { height: bounds.height * scale, bottom: (bounds.transparentPadding?.bottom ?? 0) * scale, width: Math.max(96, (bounds.visibleBounds.width ?? 80) * scale + 24) };
  }
  return { height: visibleHeight * 1.2, bottom: 0, width: 110 };
}

function ChartSprite({ pokemon, spriteSizing }) {
  const sources = useMemo(() => getPokemonCardSources(pokemon), [pokemon]);
  const [sourceIndex, setSourceIndex] = useState(0);
  useEffect(() => setSourceIndex(0), [sources]);
  const source = sources[sourceIndex];
  if (!source) return null;
  return <img src={source} alt={formatPokemonDisplayName(pokemon)} loading="lazy" decoding="async" onError={() => setSourceIndex(index => Math.min(index + 1, sources.length - 1))} style={{ height: `${spriteSizing.height}px`, maxWidth: 'none', objectFit: 'contain', transform: `translateY(${spriteSizing.bottom}px)`, width: 'auto' }} />;
}

export default function TypeSizeChart({ pokemon, typeName }) {
  const [zoom, setZoom] = useState(null);
  const [bounds, setBounds] = useState({});
  const [corrections, setCorrections] = useState({});
  useEffect(() => {
    Promise.all([fetch('/data/pokemonSpriteBounds.json'), fetch('/data/pokemonSpriteCorrections.json')]).then(async ([boundResponse, correctionResponse]) => {
      setBounds((boundResponse.ok ? await boundResponse.json() : {}).sprites ?? {});
      setCorrections((correctionResponse.ok ? await correctionResponse.json() : {}).sprites ?? {});
    }).catch(() => {});
  }, []);
  const rows = useMemo(() => [...pokemon].filter(p => Number(p.height) > 0).sort((a, b) => visualHeight(b, corrections) - visualHeight(a, corrections) || Number(b.height) - Number(a.height) || a.id - b.id), [pokemon, corrections]);
  if (!rows.length) return null;
  const tallest = Math.max(...rows.map(p => visualHeight(p, corrections)), 1);
  const shortest = Math.min(...rows.map(p => visualHeight(p, corrections)).filter(Boolean));
  const activeZoom = zoom ?? clampZoom(260 / tallest / (44 / shortest));
  const pixelsPerHeightUnit = (44 / shortest) * activeZoom;
  const chartHeight = 320, imageHeight = 266;

  return <section className="type-size-chart" aria-labelledby="type-size-heading" style={{ boxSizing: 'border-box', contain: 'inline-size layout paint', maxWidth: '100%', minWidth: 0, overflow: 'hidden', width: '100%' }}>
    <h2 id="type-size-heading">{typeName} Pokémon by Size</h2>
    <div className="type-size-controls"><button type="button" onClick={() => setZoom(clampZoom(activeZoom / 1.25))}>Zoom out</button><button type="button" onClick={() => setZoom(clampZoom(activeZoom * 1.25))}>Zoom in</button><button type="button" onClick={() => setZoom(null)}>Reset</button></div>
    <div className="type-size-scroll" style={{ boxSizing: 'border-box', contain: 'inline-size layout paint', maxWidth: '100%', minWidth: 0, overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain', width: '100%', WebkitOverflowScrolling: 'touch' }}>
      <div className="type-size-track" style={{ alignItems: 'end', borderBottom: '2px solid #888', boxSizing: 'border-box', contain: 'layout paint', display: 'flex', gap: '1.25rem', height: `${chartHeight}px`, overflowX: 'visible', overflowY: 'hidden', padding: '1rem 1rem 0', width: 'max-content' }}>
        {rows.map(p => {
          const spriteSizing = sizing(bounds[p.id], visualHeight(p, corrections) * pixelsPerHeightUnit);
          return <a href={`/pokemon/${p.slug}`} className="type-size-entry" key={p.slug} style={{ alignItems: 'center', color: 'inherit', display: 'flex', flex: '0 0 auto', flexDirection: 'column', height: `${chartHeight}px`, justifyContent: 'end', maxHeight: `${chartHeight}px`, overflow: 'hidden', textDecoration: 'none', width: `${spriteSizing.width}px` }}>
            <div className="type-size-image" style={{ alignItems: 'end', display: 'flex', flex: `0 0 ${imageHeight}px`, height: `${imageHeight}px`, justifyContent: 'center', overflow: 'hidden', width: '100%' }}><ChartSprite pokemon={p} spriteSizing={spriteSizing} /></div>
            <strong>{formatPokemonDisplayName(p)}</strong><span>{formatHeight(p.height)}</span>
          </a>;
        })}
      </div>
    </div>
  </section>;
}
