import type { CardTemplateArt } from '../data/designs';

/**
 * The drawn artwork that belongs to a card design. The cover shows it boldly;
 * the inside page repeats it faintly, so the two pages are visibly a pair while
 * the message stays the star. Everything is vector and uses the card's ink, so
 * it inherits the design palette instead of shipping fixed colours.
 */
export function CardDesign({ art, place = 'cover' }: { art: CardTemplateArt; place?: 'cover' | 'inside' }) {
  return (
    <svg
      className={`card-design card-design--${place}`}
      viewBox="0 0 200 280"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      data-art={art}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={place === 'cover' ? 1.3 : 1}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {artwork(art, place)}
      </g>
    </svg>
  );
}

function heart(cx: number, cy: number, size: number) {
  const s = size;
  return `M${cx} ${cy + s * 0.7} C${cx - s * 1.1} ${cy - s * 0.1}, ${cx - s * 0.6} ${cy - s * 0.95}, ${cx} ${
    cy - s * 0.35
  } C${cx + s * 0.6} ${cy - s * 0.95}, ${cx + s * 1.1} ${cy - s * 0.1}, ${cx} ${cy + s * 0.7} Z`;
}

function snowflake(cx: number, cy: number, r: number) {
  const arms = [0, 60, 120, 180, 240, 300];
  return arms.map((angle) => {
    const rad = (angle * Math.PI) / 180;
    const x = cx + Math.cos(rad) * r;
    const y = cy + Math.sin(rad) * r;
    const bx = cx + Math.cos(rad) * r * 0.55;
    const by = cy + Math.sin(rad) * r * 0.55;
    const left = ((angle + 35) * Math.PI) / 180;
    const right = ((angle - 35) * Math.PI) / 180;
    return (
      <g key={angle}>
        <line x1={cx} y1={cy} x2={x} y2={y} />
        <line x1={bx} y1={by} x2={bx + Math.cos(left) * r * 0.24} y2={by + Math.sin(left) * r * 0.24} />
        <line x1={bx} y1={by} x2={bx + Math.cos(right) * r * 0.24} y2={by + Math.sin(right) * r * 0.24} />
      </g>
    );
  });
}

function artwork(art: CardTemplateArt, place: 'cover' | 'inside') {
  const echo = place === 'inside';
  switch (art) {
    case 'floral-arch':
      return (
        <>
          <path d="M18 268 C18 176 52 96 100 44 C148 96 182 176 182 268" opacity={echo ? 0.55 : 0.9} />
          <path d="M30 268 C34 190 62 118 100 76 C138 118 166 190 170 268" opacity={echo ? 0.3 : 0.55} />
          {[38, 72, 108, 144, 170].map((x, index) => (
            <g key={x} opacity={echo ? 0.5 : 0.85}>
              <circle cx={x} cy={38 + index * 12} r={7 - index * 0.4} />
              <circle cx={200 - x} cy={38 + index * 12} r={7 - index * 0.4} />
            </g>
          ))}
          {[54, 146].map((x, index) => (
            <g key={x} opacity={echo ? 0.45 : 0.8}>
              <path d={`M${x} 250 C${x - 6} 214 ${x + 8} 186 ${x} 158`} />
              <ellipse cx={x - 8} cy={210 + index * 8} rx={9} ry={5} transform={`rotate(-25 ${x - 8} ${210 + index * 8})`} />
              <ellipse cx={x + 8} cy={190 + index * 8} rx={9} ry={5} transform={`rotate(25 ${x + 8} ${190 + index * 8})`} />
            </g>
          ))}
        </>
      );
    case 'confetti':
      return (
        <>
          {[
            [28, 40, -20], [58, 22, 35], [96, 48, -10], [138, 26, 60], [172, 52, 20],
            [40, 92, 70], [86, 78, -40], [126, 96, 15], [166, 84, -55],
          ].map(([x, y, r], index) => (
            <rect key={index} x={x} y={y} width={11} height={5} rx={2} transform={`rotate(${r} ${x} ${y})`} opacity={echo ? 0.45 : 0.85} />
          ))}
          <path d="M22 220 C64 196 70 250 112 226 C150 204 160 244 182 232" opacity={echo ? 0.4 : 0.7} />
          <path d="M22 240 C64 216 70 270 112 246 C150 224 160 264 182 252" opacity={echo ? 0.25 : 0.5} />
          {[54, 100, 146].map((x) => (
            <circle key={x} cx={x} cy={196} r={5} opacity={echo ? 0.4 : 0.75} />
          ))}
        </>
      );
    case 'cake':
      return (
        <>
          <path d="M52 214 L52 170 C52 158 62 150 76 150 L124 150 C138 150 148 158 148 170 L148 214" opacity={echo ? 0.5 : 0.85} />
          <path d="M64 150 L64 128 C64 118 72 112 84 112 L116 112 C128 112 136 118 136 128 L136 150" opacity={echo ? 0.4 : 0.75} />
          <path d="M52 196 C70 204 84 188 100 196 C116 204 132 188 148 196" opacity={echo ? 0.35 : 0.6} />
          <line x1="100" y1="112" x2="100" y2="92" />
          <path d="M100 92 C94 86 96 78 100 74 C104 78 106 86 100 92" opacity={echo ? 0.5 : 0.9} />
          {[24, 176].map((x) => (
            <g key={x} opacity={echo ? 0.35 : 0.65}>
              <path d={`M${x} 250 C${x} 230 ${x + (x < 100 ? 12 : -12)} 220 ${x} 206`} />
              <circle cx={x} cy={200} r={4} />
            </g>
          ))}
        </>
      );
    case 'hearts':
      return (
        <>
          <path d={heart(100, 96, 34)} opacity={echo ? 0.55 : 0.95} />
          <path d={heart(58, 150, 20)} opacity={echo ? 0.4 : 0.7} />
          <path d={heart(146, 160, 16)} opacity={echo ? 0.35 : 0.6} />
          <path d={heart(100, 210, 12)} opacity={echo ? 0.25 : 0.45} />
          <path d="M40 228 C56 214 76 236 92 224" opacity={echo ? 0.3 : 0.55} />
          <path d="M108 224 C124 236 144 214 160 228" opacity={echo ? 0.3 : 0.55} />
        </>
      );
    case 'lace':
      return (
        <>
          <path d="M0 26 C20 44 40 44 60 26 C80 44 100 44 120 26 C140 44 160 44 180 26 C190 18 196 18 200 22" opacity={echo ? 0.45 : 0.8} />
          <path d="M0 44 C20 62 40 62 60 44 C80 62 100 62 120 44 C140 62 160 62 180 44 C190 36 196 36 200 40" opacity={echo ? 0.3 : 0.55} />
          <path d="M0 254 C20 236 40 236 60 254 C80 236 100 236 120 254 C140 236 160 236 180 254 C190 262 196 262 200 258" opacity={echo ? 0.45 : 0.8} />
          <path d="M0 236 C20 218 40 218 60 236 C80 218 100 218 120 236 C140 218 160 218 180 236 C190 244 196 244 200 240" opacity={echo ? 0.3 : 0.55} />
          {[30, 170].map((x) => (
            <g key={x} opacity={echo ? 0.35 : 0.6}>
              <circle cx={x} cy={70} r={8} />
              {[0, 60, 120, 180, 240, 300].map((angle) => {
                const rad = (angle * Math.PI) / 180;
                return <line key={angle} x1={x} y1={70} x2={x + Math.cos(rad) * 15} y2={70 + Math.sin(rad) * 15} />;
              })}
            </g>
          ))}
        </>
      );
    case 'botanical':
      return (
        <>
          {[
            { x: 44, tilt: -12 },
            { x: 100, tilt: 4 },
            { x: 156, tilt: 14 },
          ].map((stem) => (
            <g key={stem.x} opacity={echo ? 0.5 : 0.85} transform={`rotate(${stem.tilt} ${stem.x} 200)`}>
              <path d={`M${stem.x} 256 C${stem.x - 6} 208 ${stem.x + 6} 158 ${stem.x} 100`} />
              {[232, 208, 184, 160, 136].map((y, index) => (
                <g key={y}>
                  <ellipse cx={stem.x - 11} cy={y} rx={11} ry={5} transform={`rotate(-32 ${stem.x - 11} ${y})`} opacity={echo ? 0.7 : 1} />
                  <ellipse cx={stem.x + 11} cy={y - 8} rx={11} ry={5} transform={`rotate(32 ${stem.x + 11} ${y - 8})`} opacity={0.85} />
                  {index === 0 ? <circle cx={stem.x} cy={88} r={7} /> : null}
                </g>
              ))}
            </g>
          ))}
        </>
      );
    case 'gilded':
      return (
        <>
          <rect x={20} y={20} width={160} height={240} rx={6} opacity={echo ? 0.4 : 0.8} />
          <rect x={29} y={29} width={142} height={222} rx={4} opacity={echo ? 0.22 : 0.45} />
          {[
            [20, 20, 1, 1],
            [180, 20, -1, 1],
            [20, 260, 1, -1],
            [180, 260, -1, -1],
          ].map(([x, y, sx, sy], index) => (
            <path
              key={index}
              d={`M${x + sx * 4} ${y + sy * 40} C${x + sx * 4} ${y + sy * 16} ${x + sx * 16} ${y + sy * 4} ${x + sx * 40} ${y + sy * 4}`}
              opacity={echo ? 0.5 : 0.95}
            />
          ))}
          <path d="M100 54 L108 70 L100 86 L92 70 Z" opacity={echo ? 0.45 : 0.85} />
          <path d="M100 194 L108 210 L100 226 L92 210 Z" opacity={echo ? 0.45 : 0.85} />
        </>
      );
    case 'pine':
      return (
        <>
          {[24, 176].map((x, side) => (
            <g key={x} opacity={echo ? 0.4 : 0.75}>
              <path d={`M${x} 0 C${x} 40 ${x + (side ? -8 : 8)} 70 ${x} 110`} />
              {[18, 38, 58, 78, 98].map((y, index) => (
                <g key={y}>
                  <line x1={x} y1={y} x2={x + (side ? -20 : 20)} y2={y - 8 - index} />
                  <line x1={x} y1={y + 4} x2={x + (side ? -16 : 16)} y2={y + 12} />
                </g>
              ))}
            </g>
          ))}
          {[40, 82, 124, 164].map((x, index) => (
            <circle key={x} cx={x} cy={250 - (index % 2) * 12} r={3.4} opacity={echo ? 0.4 : 0.8} />
          ))}
        </>
      );
    case 'snow':
      return (
        <>
          {snowflake(100, 78, 30)}
          {snowflake(46, 150, 18)}
          {snowflake(156, 164, 22)}
          {snowflake(104, 232, 14)}
          <path d="M18 262 C52 246 76 262 108 250 C142 238 168 254 184 246" opacity={echo ? 0.3 : 0.55} />
        </>
      );
    case 'stars':
      return (
        <>
          <path d="M34 224 L72 178 L104 196 L132 140 L168 96" opacity={echo ? 0.4 : 0.7} strokeDasharray="3 6" />
          {[
            [34, 224, 6], [72, 178, 4.5], [104, 196, 5], [132, 140, 3.6], [168, 96, 6.5], [100, 70, 3], [58, 108, 2.6],
          ].map(([x, y, r], index) => (
            <g key={index} opacity={echo ? 0.5 : 0.9}>
              <path d={`M${x} ${y - r} L${x + r * 0.32} ${y - r * 0.32} L${x + r} ${y} L${x + r * 0.32} ${y + r * 0.32} L${x} ${y + r} L${x - r * 0.32} ${y + r * 0.32} L${x - r} ${y} L${x - r * 0.32} ${y - r * 0.32} Z`} />
            </g>
          ))}
        </>
      );
    case 'flourish':
      return (
        <>
          <path d="M100 96 C112 80 140 84 138 106 C136 128 104 132 100 158 C96 132 64 128 62 106 C60 84 88 80 100 96" opacity={echo ? 0.5 : 0.9} />
          <path d="M100 158 C82 178 46 184 38 214 C58 216 84 204 100 186" opacity={echo ? 0.35 : 0.65} />
          <path d="M100 158 C118 178 154 184 162 214 C142 216 116 204 100 186" opacity={echo ? 0.35 : 0.65} />
          <path d="M46 66 C66 56 84 62 92 74" opacity={echo ? 0.3 : 0.55} />
          <path d="M154 66 C134 56 116 62 108 74" opacity={echo ? 0.3 : 0.55} />
        </>
      );
    case 'laurel':
      return (
        <>
          <path d="M100 244 C58 232 38 194 44 146" opacity={echo ? 0.45 : 0.8} />
          <path d="M100 244 C142 232 162 194 156 146" opacity={echo ? 0.45 : 0.8} />
          {Array.from({ length: 7 }, (_, index) => index).map((index) => {
            const y = 232 - index * 15;
            const x = 46 + index * 5;
            return (
              <g key={index} opacity={echo ? 0.4 : 0.75}>
                <ellipse cx={x} cy={y} rx={10} ry={4.4} transform={`rotate(-38 ${x} ${y})`} />
                <ellipse cx={200 - x} cy={y} rx={10} ry={4.4} transform={`rotate(38 ${200 - x} ${y})`} />
              </g>
            );
          })}
          <path d="M100 62 L104 74 L100 86 L96 74 Z" opacity={echo ? 0.45 : 0.85} />
        </>
      );
    case 'sunburst':
      return (
        <>
          {Array.from({ length: 15 }, (_, index) => index).map((index) => {
            const angle = -180 + index * 12.85;
            const rad = (angle * Math.PI) / 180;
            return (
              <line
                key={index}
                x1={100}
                y1={252}
                x2={100 + Math.cos(rad) * 210}
                y2={252 + Math.sin(rad) * 210}
                opacity={echo ? 0.16 : 0.3}
              />
            );
          })}
          <circle cx={100} cy={252} r={54} opacity={echo ? 0.4 : 0.75} />
          <circle cx={100} cy={252} r={74} opacity={echo ? 0.2 : 0.4} />
        </>
      );
    case 'balloons':
      return (
        <>
          {[
            [58, 92, 20],
            [104, 66, 24],
            [148, 100, 18],
          ].map(([x, y, r], index) => (
            <g key={index} opacity={echo ? 0.45 : 0.85}>
              <ellipse cx={x} cy={y} rx={r} ry={r * 1.22} />
              <path d={`M${x} ${y + r * 1.22} C${x - 8} ${y + r * 1.6} ${x + 10} ${y + r * 2.1} ${x - 2} ${262}`} />
            </g>
          ))}
          {[30, 88, 170].map((x) => (
            <path key={x} d={`M${x} 232 C${x + 8} 218 ${x - 8} 206 ${x} 192`} opacity={echo ? 0.25 : 0.45} />
          ))}
        </>
      );
    case 'sparkle-trail':
      return (
        <>
          <path d="M30 240 C70 232 44 182 84 172 C124 162 96 116 136 108 C170 101 164 68 176 52" strokeDasharray="2 7" opacity={echo ? 0.4 : 0.7} />
          {[
            [30, 240, 8], [84, 172, 6], [136, 108, 7], [176, 52, 9], [58, 200, 4], [110, 140, 4.5],
          ].map(([x, y, r], index) => (
            <g key={index} opacity={echo ? 0.5 : 0.9}>
              <path d={`M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`} />
            </g>
          ))}
        </>
      );
    case 'moon':
      return (
        <>
          <path d="M118 60 C86 66 70 96 78 126 C86 156 116 172 146 162 C124 178 94 172 78 152 C60 128 66 92 88 74 C97 66 107 61 118 60 Z" opacity={echo ? 0.55 : 0.95} />
          <path d="M140 70 L143 80 L140 90 L137 80 Z" opacity={echo ? 0.5 : 0.85} />
          <path d="M160 100 L162 106 L160 112 L158 106 Z" opacity={echo ? 0.4 : 0.7} />
          <path d="M128 96 L130 102 L128 108 L126 102 Z" opacity={echo ? 0.35 : 0.6} />
          <path d="M12 236 C48 214 76 236 108 222 C140 208 168 232 194 220" opacity={echo ? 0.3 : 0.55} />
        </>
      );
    case 'wings':
      return (
        <>
          {[
            [1, 1],
            [-1, 1],
          ].map(([sx, sy], index) => (
            <g key={index} transform={`translate(100 120) scale(${sx} ${sy})`} opacity={echo ? 0.45 : 0.8}>
              <path d="M0 0 C22 -46 62 -66 86 -44 C74 -10 48 16 0 0 Z" />
              <path d="M0 4 C26 -14 58 -14 78 6 C62 34 28 42 0 4 Z" opacity={echo ? 0.5 : 0.7} />
              <path d="M6 -6 C30 -32 56 -44 76 -38" opacity={echo ? 0.35 : 0.55} />
            </g>
          ))}
          <circle cx={100} cy={120} r={7} opacity={echo ? 0.4 : 0.8} />
          {[38, 162].map((x) => (
            <path key={x} d={`M${x} 200 C${x + 8} 216 ${x - 8} 230 ${x + 2} 248`} opacity={echo ? 0.3 : 0.55} />
          ))}
        </>
      );
    case 'marble':
      return (
        <>
          <path d="M-10 70 C40 54 60 92 104 76 C146 60 168 88 212 68" opacity={echo ? 0.3 : 0.55} />
          <path d="M-10 110 C44 96 74 132 118 112 C156 96 184 118 212 104" opacity={echo ? 0.2 : 0.4} />
          <path d="M-10 190 C36 172 68 206 110 190 C152 174 176 202 212 184" opacity={echo ? 0.2 : 0.4} />
          <path d="M-10 232 C40 216 64 248 108 232 C150 218 178 244 212 228" opacity={echo ? 0.3 : 0.55} />
          <rect x={26} y={26} width={148} height={228} rx={4} opacity={echo ? 0.25 : 0.5} />
        </>
      );
    /* ------------------------------------------------- new character artwork */
    case 'santa':
      return (
        <>
          <path d="M64 74 C70 46 84 28 104 28 C124 28 140 46 146 76" opacity={echo ? 0.4 : 0.9} />
          <path d="M54 78 C76 64 130 64 152 80" opacity={echo ? 0.35 : 0.8} />
          <circle cx="142" cy="34" r="8" opacity={echo ? 0.35 : 0.85} />
          <path d="M76 96 C76 82 86 72 100 72 C114 72 124 82 124 96 C124 110 112 120 100 120 C88 120 76 110 76 96 Z" opacity={echo ? 0.3 : 0.7} />
          <circle cx="92" cy="94" r="2.6" fill="currentColor" stroke="none" opacity={echo ? 0.4 : 0.9} />
          <circle cx="108" cy="94" r="2.6" fill="currentColor" stroke="none" opacity={echo ? 0.4 : 0.9} />
          <path d="M100 100 C97 104 103 104 100 103" opacity={echo ? 0.3 : 0.7} />
          <path d="M88 110 C94 116 106 116 112 110" opacity={echo ? 0.35 : 0.8} />
          <path d="M70 122 C58 146 66 176 100 188 C134 176 142 146 130 122" opacity={echo ? 0.35 : 0.8} />
          <path d="M76 136 C84 144 92 144 100 136 C108 144 116 144 124 136" opacity={echo ? 0.3 : 0.7} />
          <path d="M72 190 C84 208 116 208 128 190" opacity={echo ? 0.3 : 0.65} />
          <path d="M156 58 L159 68 L156 78 L153 68 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M40 64 L43 72 L40 80 L37 72 Z" opacity={echo ? 0.25 : 0.6} />
        </>
      );
    case 'gifts':
      return (
        <>
          <rect x={46} y={168} width={58} height={54} rx={4} opacity={echo ? 0.35 : 0.8} />
          <rect x={104} y={182} width={52} height={40} rx={4} opacity={echo ? 0.3 : 0.75} />
          <path d="M75 168 L75 222 M46 190 L104 190" opacity={echo ? 0.3 : 0.7} />
          <path d="M130 182 L130 222 M104 200 L156 200" opacity={echo ? 0.25 : 0.65} />
          <path d="M75 168 C64 150 58 162 68 168 C76 172 75 168 75 168 C75 168 74 172 82 168 C92 162 86 150 75 168 Z" opacity={echo ? 0.35 : 0.8} />
          <path d="M130 182 C122 168 116 178 124 183 C130 186 130 182 130 182 C130 182 129 186 136 182 C143 177 138 168 130 182 Z" opacity={echo ? 0.25 : 0.6} />
          {[30, 100, 168].map((x, index) => (
            <path key={x} d={`M${x} ${70 + (index % 2) * 24} L${x + 3} ${78 + (index % 2) * 24} L${x} ${86 + (index % 2) * 24} L${x - 3} ${78 + (index % 2) * 24} Z`} opacity={echo ? 0.3 : 0.75} />
          ))}
          <path d="M44 128 C74 112 88 138 116 124 C140 112 154 132 168 122" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'snowman':
      return (
        <>
          <circle cx={100} cy={196} r={40} opacity={echo ? 0.35 : 0.8} />
          <circle cx={100} cy={138} r={28} opacity={echo ? 0.3 : 0.75} />
          <circle cx={100} cy={94} r={21} opacity={echo ? 0.3 : 0.75} />
          <path d="M100 73 L100 60 M84 66 L116 66" opacity={echo ? 0.3 : 0.7} />
          <path d="M86 56 L114 56 L108 42 L92 42 Z" opacity={echo ? 0.3 : 0.7} />
          <circle cx={93} cy={91} r={2.2} fill="currentColor" stroke="none" opacity={0.8} />
          <circle cx={107} cy={91} r={2.2} fill="currentColor" stroke="none" opacity={0.8} />
          <path d="M100 98 L108 102 L100 105" opacity={echo ? 0.3 : 0.7} />
          <path d="M88 112 C94 117 106 117 112 112" opacity={echo ? 0.25 : 0.6} />
          <path d="M78 124 C88 120 96 124 100 130 C104 124 112 120 122 124" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 164 L100 176 M90 166 L90 176 M110 166 L110 176" opacity={echo ? 0.25 : 0.6} />
          <path d="M62 172 C48 160 44 172 56 178" opacity={echo ? 0.25 : 0.6} />
          <path d="M138 172 C152 160 156 172 144 178" opacity={echo ? 0.25 : 0.6} />
          <circle cx={62} cy={64} r={2} opacity={0.5} />
          <circle cx={148} cy={86} r={2.4} opacity={0.45} />
        </>
      );
    case 'reindeer':
      return (
        <>
          <path d="M84 108 C76 88 62 76 52 70 C62 82 62 88 64 96" opacity={echo ? 0.3 : 0.7} />
          <path d="M116 108 C124 88 138 76 148 70 C138 82 138 88 136 96" opacity={echo ? 0.3 : 0.7} />
          <path d="M58 74 L52 58 M62 74 L70 62" opacity={echo ? 0.25 : 0.6} />
          <path d="M142 74 L148 58 M138 74 L130 62" opacity={echo ? 0.25 : 0.6} />
          <path d="M72 116 C72 96 84 86 100 86 C116 86 128 96 128 116 C128 142 116 162 100 162 C84 162 72 142 72 116 Z" opacity={echo ? 0.3 : 0.75} />
          <path d="M78 104 C72 98 70 106 76 112" opacity={echo ? 0.25 : 0.6} />
          <path d="M122 104 C128 98 130 106 124 112" opacity={echo ? 0.25 : 0.6} />
          <circle cx={88} cy={112} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={112} cy={112} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <ellipse cx={100} cy={134} rx={17} ry={12} opacity={echo ? 0.3 : 0.7} />
          <circle cx={100} cy={131} r={3} fill="currentColor" stroke="none" opacity={0.8} />
          <path d="M92 142 C96 146 104 146 108 142" opacity={echo ? 0.25 : 0.6} />
          <path d="M74 158 C84 168 116 168 126 158" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 168 L100 186 M90 188 L100 178 L110 188" opacity={echo ? 0.25 : 0.6} />
        </>
      );
    case 'nativity':
      return (
        <>
          <path d="M30 116 L100 52 L170 116" opacity={echo ? 0.3 : 0.7} />
          <path d="M42 108 L100 58 L158 108" opacity={echo ? 0.2 : 0.45} />
          <path d="M100 36 L104 50 L118 54 L104 58 L100 72 L96 58 L82 54 L96 50 Z" opacity={echo ? 0.45 : 0.95} />
          {[24, 176].map((x) => (
            <path key={x} d={`M${x} 112 L${x} 176`} opacity={echo ? 0.2 : 0.45} />
          ))}
          <path d="M58 186 C58 170 74 164 100 164 C126 164 142 170 142 186" opacity={echo ? 0.3 : 0.75} />
          <path d="M52 184 L148 184 L138 204 L62 204 Z" opacity={echo ? 0.3 : 0.75} />
          <path d="M62 196 L138 196 M70 188 L78 200 M88 188 L96 200 M108 188 L116 200 M126 188 L134 200" opacity={echo ? 0.2 : 0.5} />
          <path d="M76 182 C88 168 112 168 124 182" opacity={echo ? 0.25 : 0.55} />
          <circle cx={100} cy={176} r={7} opacity={echo ? 0.3 : 0.7} />
          <path d="M36 210 C70 196 94 216 128 204 C148 198 160 206 168 212" opacity={echo ? 0.15 : 0.35} />
          {[44, 62, 138, 156].map((x, index) => (
            <circle key={x} cx={x} cy={86 + (index % 2) * 16} r={1.6} fill="currentColor" stroke="none" opacity={0.5} />
          ))}
        </>
      );
    case 'star-bethlehem':
      return (
        <>
          <path d="M100 44 L108 78 L142 86 L108 94 L100 128 L92 94 L58 86 L92 78 Z" opacity={echo ? 0.45 : 0.95} />
          {[
            [100, 30, 100, 8], [100, 142, 100, 160], [40, 86, 18, 86], [160, 86, 182, 86],
            [58, 44, 42, 28], [142, 44, 158, 28], [58, 128, 42, 144], [142, 128, 158, 144],
          ].map(([x1, y1, x2, y2], index) => (
            <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} opacity={echo ? 0.2 : 0.45} />
          ))}
          <path d="M22 200 C52 176 74 204 100 188 C126 204 148 176 178 200" opacity={echo ? 0.2 : 0.45} />
          {[36, 76, 124, 164].map((x, index) => (
            <path key={x} d={`M${x} ${152 + (index % 2) * 20} L${x + 2} ${158 + (index % 2) * 20} L${x} ${164 + (index % 2) * 20} L${x - 2} ${158 + (index % 2) * 20} Z`} opacity={echo ? 0.3 : 0.65} />
          ))}
        </>
      );
    case 'radiant-cross':
      return (
        <>
          <path d="M100 42 L100 186 M66 96 L134 96" opacity={echo ? 0.5 : 0.95} />
          <path d="M92 42 L108 42 M92 186 L108 186 M66 88 L66 104 M134 88 L134 104" opacity={echo ? 0.3 : 0.7} />
          {[
            [100, 30, 100, 8], [100, 198, 100, 220], [54, 96, 30, 96], [146, 96, 170, 96],
            [64, 52, 44, 32], [136, 52, 156, 32], [64, 140, 44, 160], [136, 140, 156, 160],
          ].map(([x1, y1, x2, y2], index) => (
            <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} opacity={echo ? 0.18 : 0.4} />
          ))}
          <path d="M66 232 C86 218 114 218 134 232" opacity={echo ? 0.25 : 0.6} />
          <path d="M66 240 C80 232 84 246 70 252" opacity={echo ? 0.2 : 0.5} />
          <path d="M134 240 C120 232 116 246 130 252" opacity={echo ? 0.2 : 0.5} />
        </>
      );
    case 'dove-branch':
      return (
        <>
          <path d="M64 116 C82 92 116 88 140 104 C152 112 152 128 138 136 C120 146 92 146 74 136 C66 131 60 124 64 116 Z" opacity={echo ? 0.4 : 0.85} />
          <path d="M138 104 C146 96 154 98 158 104 C150 108 144 108 138 112" opacity={echo ? 0.3 : 0.7} />
          <path d="M86 112 C100 102 118 108 122 124 C108 134 92 130 86 112 Z" opacity={echo ? 0.3 : 0.65} />
          <circle cx={126} cy={110} r={2} fill="currentColor" stroke="none" opacity={0.8} />
          <path d="M74 148 C96 168 118 176 142 172" opacity={echo ? 0.25 : 0.6} />
          {[
            [92, 158, -30], [106, 166, 22], [122, 172, -18], [136, 172, 30],
          ].map(([x, y, r], index) => (
            <ellipse key={index} cx={x} cy={y} rx={9} ry={4} transform={`rotate(${r} ${x} ${y})`} opacity={echo ? 0.25 : 0.6} />
          ))}
          <path d="M44 84 C56 76 66 82 68 92" opacity={echo ? 0.2 : 0.45} />
          <path d="M160 60 C168 52 176 58 176 68" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'puppy':
      return (
        <>
          <path d="M70 92 C50 84 44 108 54 126 C60 136 68 138 76 132" opacity={echo ? 0.35 : 0.8} />
          <path d="M130 92 C150 84 156 108 146 126 C140 136 132 138 124 132" opacity={echo ? 0.35 : 0.8} />
          <path d="M70 110 C70 88 84 74 100 74 C116 74 130 88 130 110 C130 138 116 156 100 156 C84 156 70 138 70 110 Z" opacity={echo ? 0.35 : 0.85} />
          <circle cx={87} cy={106} r={3} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={113} cy={106} r={3} fill="currentColor" stroke="none" opacity={0.85} />
          <ellipse cx={100} cy={126} rx={16} ry={12} opacity={echo ? 0.3 : 0.7} />
          <ellipse cx={100} cy={120} rx={5} ry={4} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M100 126 L100 132 M100 132 C96 138 90 136 88 132 M100 132 C104 138 110 136 112 132" opacity={0.7} />
          <path d="M94 140 C96 148 104 148 106 140" fill="currentColor" stroke="none" opacity={echo ? 0.3 : 0.75} />
          <path d="M70 158 C82 168 118 168 130 158" opacity={echo ? 0.3 : 0.7} />
          <circle cx={100} cy={170} r={3} opacity={echo ? 0.3 : 0.7} />
          <path d="M66 186 C66 174 78 168 88 170 M134 186 C134 174 122 168 112 170" opacity={echo ? 0.25 : 0.6} />
          <path d="M52 66 C60 58 70 60 72 68" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'paw-trail':
      return (
        <>
          {[
            [56, 196, -18], [92, 166, 8], [128, 196, 22], [152, 150, -8], [74, 118, 12],
          ].map(([x, y, r], index) => (
            <g key={index} transform={`rotate(${r} ${x} ${y})`} opacity={echo ? 0.3 : 0.7}>
              <ellipse cx={x} cy={y + 6} rx={10} ry={8} />
              <circle cx={x - 8} cy={y - 6} r={3.4} />
              <circle cx={x - 2} cy={y - 10} r={3.4} />
              <circle cx={x + 5} cy={y - 9} r={3.2} />
              <circle cx={x + 10} cy={y - 3} r={3} />
            </g>
          ))}
          {[40, 166].map((x, index) => (
            <g key={x} opacity={echo ? 0.3 : 0.7}>
              <path d={heart(x, 70 + index * 30, 8)} />
              <path d={heart(x + 20, 46 + index * 26, 5)} opacity={0.7} />
            </g>
          ))}
          <path d="M30 232 C70 218 130 236 170 220" opacity={echo ? 0.2 : 0.4} />
        </>
      );
    case 'kitten':
      return (
        <>
          <path d="M74 90 L66 58 L96 72" opacity={echo ? 0.35 : 0.8} />
          <path d="M126 90 L134 58 L104 72" opacity={echo ? 0.35 : 0.8} />
          <path d="M72 108 C72 86 84 72 100 72 C116 72 128 86 128 108 C128 134 116 152 100 152 C84 152 72 134 72 108 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M84 96 C88 90 94 90 96 96" opacity={echo ? 0.3 : 0.75} />
          <path d="M104 96 C106 90 112 90 116 96" opacity={echo ? 0.3 : 0.75} />
          <circle cx={90} cy={104} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={110} cy={104} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M96 116 L104 116 L100 122 Z" fill="currentColor" stroke="none" opacity={0.8} />
          <path d="M88 126 C92 130 96 130 100 126 M112 126 C108 130 104 130 100 126" opacity={0.65} />
          <path d="M72 114 L54 110 M72 120 L54 124 M128 114 L146 110 M128 120 L146 124" opacity={echo ? 0.25 : 0.55} />
          <path d="M128 150 C148 156 156 178 140 190 C130 198 118 190 122 180" opacity={echo ? 0.3 : 0.7} />
          <path d="M86 160 C86 172 96 180 106 176" opacity={echo ? 0.25 : 0.6} />
          <path d="M60 210 C74 198 84 214 70 220" opacity={echo ? 0.2 : 0.45} />
          <path d="M144 76 C152 68 160 74 158 82" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'yarn':
      return (
        <>
          <circle cx={100} cy={132} r={44} opacity={echo ? 0.35 : 0.8} />
          <path d="M64 108 C84 124 92 152 88 174" opacity={echo ? 0.25 : 0.6} />
          <path d="M136 108 C116 124 108 152 112 174" opacity={echo ? 0.25 : 0.6} />
          <path d="M58 132 C80 122 120 122 142 132" opacity={echo ? 0.25 : 0.6} />
          <path d="M62 156 C84 148 118 148 138 156" opacity={echo ? 0.2 : 0.5} />
          <path d="M72 98 C92 116 108 150 106 166" opacity={echo ? 0.2 : 0.45} />
          <path d="M100 176 C128 190 158 184 166 200 C170 210 158 216 150 208" opacity={echo ? 0.3 : 0.7} />
          <path d="M44 188 L76 156 M160 164 L184 148" opacity={echo ? 0.25 : 0.6} />
          <circle cx={42} cy={190} r={3} opacity={0.7} />
          <circle cx={186} cy={146} r={3} opacity={0.7} />
          <path d="M54 70 C62 62 72 64 74 72" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'bunny':
      return (
        <>
          <path d="M82 82 C70 52 72 24 84 22 C96 20 100 52 96 82" opacity={echo ? 0.35 : 0.8} />
          <path d="M118 82 C130 52 128 24 116 22 C104 20 100 52 104 82" opacity={echo ? 0.35 : 0.8} />
          <path d="M84 44 C82 34 86 28 90 28" opacity={echo ? 0.2 : 0.45} />
          <path d="M116 44 C118 34 114 28 110 28" opacity={echo ? 0.2 : 0.45} />
          <path d="M70 116 C70 92 84 78 100 78 C116 78 130 92 130 116 C130 146 116 166 100 166 C84 166 70 146 70 116 Z" opacity={echo ? 0.35 : 0.85} />
          <circle cx={88} cy={110} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={112} cy={110} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M96 122 L104 122 L100 128 Z" fill="currentColor" stroke="none" opacity={0.8} />
          <path d="M92 134 C96 138 104 138 108 134" opacity={0.65} />
          <path d="M70 120 L52 116 M70 126 L52 130 M130 120 L148 116 M130 126 L148 130" opacity={echo ? 0.25 : 0.55} />
          <path d="M86 164 C86 176 96 184 106 180" opacity={echo ? 0.25 : 0.6} />
          <path d="M112 162 C124 158 130 166 122 172 C116 176 112 170 116 166" opacity={echo ? 0.3 : 0.7} />
          <path d="M150 86 C158 78 166 84 164 92" opacity={echo ? 0.2 : 0.45} />
          <path d="M48 196 C60 184 72 198 60 204" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'clover':
      return (
        <>
          {[
            [100, 84, 0], [70, 116, 90], [130, 116, -90], [100, 148, 180],
          ].map(([x, y, r], index) => (
            <path key={index} d={heart(x, y, 20)} transform={`rotate(${r} ${x} ${y})`} opacity={echo ? 0.35 : 0.8} />
          ))}
          <path d="M100 150 C100 178 94 200 88 224" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 190 C88 186 80 194 78 204 C88 206 96 200 100 192" opacity={echo ? 0.25 : 0.6} />
          <path d="M104 214 C116 210 124 218 126 228 C116 230 108 224 104 216" opacity={echo ? 0.25 : 0.6} />
          <path d="M44 58 C54 50 64 56 62 66" opacity={echo ? 0.2 : 0.45} />
          <path d="M146 60 C156 52 166 58 164 68" opacity={echo ? 0.2 : 0.45} />
          {[56, 144].map((x, index) => (
            <circle key={x} cx={x} cy={86 + index * 14} r={2.4} opacity={0.55} />
          ))}
        </>
      );
    case 'dinosaur':
      return (
        <>
          <path d="M64 196 C48 186 44 164 58 152 C70 142 82 146 88 156 C94 166 92 180 84 190" opacity={echo ? 0.3 : 0.7} />
          <path d="M88 190 C84 156 92 124 112 108 C124 98 138 100 144 112 C152 128 146 144 132 152 L126 190" opacity={echo ? 0.35 : 0.85} />
          <path d="M112 108 C118 90 132 82 144 86 C154 90 158 100 154 110 C150 120 138 124 130 120" opacity={echo ? 0.35 : 0.85} />
          <circle cx={142} cy={96} r={2.4} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M148 104 C152 104 156 102 158 98" opacity={echo ? 0.25 : 0.6} />
          <path d="M116 106 C110 114 106 114 102 110" opacity={echo ? 0.25 : 0.6} />
          <path d="M100 130 C96 138 96 144 100 148" opacity={echo ? 0.25 : 0.6} />
          <circle cx={112} cy={132} r={5} opacity={echo ? 0.25 : 0.55} />
          <circle cx={124} cy={150} r={4} opacity={echo ? 0.2 : 0.5} />
          <path d="M78 196 C72 206 80 212 88 206 M100 196 C94 208 102 214 110 208 M124 196 C118 208 126 214 134 208" opacity={echo ? 0.3 : 0.7} />
          <path d="M58 152 C50 144 50 132 58 126 C64 122 70 126 70 132" opacity={echo ? 0.25 : 0.6} />
          <path d="M40 88 C52 78 64 84 64 94" opacity={echo ? 0.2 : 0.45} />
          <path d="M160 140 C170 132 178 138 176 148" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'dino-tracks':
      return (
        <>
          {[
            [62, 190, -10], [104, 162, 14], [142, 194, -16],
          ].map(([x, y, r], index) => (
            <g key={index} transform={`rotate(${r} ${x} ${y})`} opacity={echo ? 0.3 : 0.7}>
              <ellipse cx={x} cy={y} rx={14} ry={11} />
              <path d={`M${x - 16} ${y + 4} L${x - 22} ${y + 14} M${x} ${y - 10} L${x} ${y + 18} M${x + 16} ${y + 4} L${x + 22} ${y + 14}`} />
            </g>
          ))}
          <path d="M54 106 C62 90 76 84 88 90" opacity={echo ? 0.25 : 0.6} />
          <path d="M54 106 C46 98 40 104 44 112 C48 118 56 114 54 106 Z" opacity={echo ? 0.3 : 0.7} />
          <path d="M134 80 C142 64 156 58 168 64" opacity={echo ? 0.25 : 0.6} />
          <path d="M134 80 C126 72 120 78 124 86 C128 92 136 88 134 80 Z" opacity={echo ? 0.3 : 0.7} />
          <circle cx={96} cy={62} r={3} opacity={0.5} />
          <circle cx={170} cy={124} r={2.4} opacity={0.45} />
        </>
      );
    case 'princess':
      return (
        <>
          <path d="M68 62 L78 38 L90 56 L100 32 L110 56 L122 38 L132 62 Z" opacity={echo ? 0.4 : 0.9} />
          <circle cx={100} cy={30} r={3.4} opacity={echo ? 0.35 : 0.8} />
          <path d="M84 74 C84 64 90 58 100 58 C110 58 116 64 116 74 C116 84 110 90 100 90 C90 90 84 84 84 74 Z" opacity={echo ? 0.3 : 0.75} />
          <circle cx={94} cy={73} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={106} cy={73} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M96 82 C98 85 102 85 104 82" opacity={0.65} />
          <path d="M76 94 C64 110 62 130 66 152 C78 160 122 160 134 152 C138 130 136 110 124 94" opacity={echo ? 0.3 : 0.7} />
          <path d="M66 152 C80 174 88 198 86 224 C94 232 106 232 114 224 C112 198 120 174 134 152" opacity={echo ? 0.35 : 0.85} />
          <path d="M100 160 L100 224" opacity={echo ? 0.2 : 0.4} />
          <path d="M78 122 C86 128 94 128 100 122 C106 128 114 128 122 122" opacity={echo ? 0.2 : 0.45} />
          <path d="M58 84 L62 92 L58 100 L54 92 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M142 84 L146 92 L142 100 L138 92 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M40 236 C70 224 130 224 160 236" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'prince':
      return (
        <>
          <path d="M68 60 L74 38 L86 52 L100 30 L114 52 L126 38 L132 60 Z" opacity={echo ? 0.4 : 0.9} />
          <circle cx={100} cy={28} r={3} opacity={echo ? 0.3 : 0.75} />
          <path d="M84 74 C84 64 90 58 100 58 C110 58 116 64 116 74 C116 84 110 90 100 90 C90 90 84 84 84 74 Z" opacity={echo ? 0.3 : 0.75} />
          <circle cx={94} cy={73} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={106} cy={73} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M96 82 C98 85 102 85 104 82" opacity={0.65} />
          <path d="M74 98 C58 120 58 166 66 206 C80 214 120 214 134 206 C142 166 142 120 126 98" opacity={echo ? 0.3 : 0.7} />
          <path d="M74 98 C82 108 92 112 100 112 C108 112 118 108 126 98" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 112 L100 204" opacity={echo ? 0.2 : 0.4} />
          <circle cx={100} cy={126} r={3} opacity={0.7} />
          <circle cx={100} cy={146} r={3} opacity={0.7} />
          <path d="M138 92 L142 100 L138 108 L134 100 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M46 96 L50 104 L46 112 L42 104 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M50 224 C74 214 126 214 150 224" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'castle':
      return (
        <>
          <path d="M52 214 L52 112 L62 100 L72 112 L72 214" opacity={echo ? 0.3 : 0.75} />
          <path d="M128 214 L128 112 L138 100 L148 112 L148 214" opacity={echo ? 0.3 : 0.75} />
          <path d="M72 214 L72 140 L100 118 L128 140 L128 214" opacity={echo ? 0.3 : 0.7} />
          <path d="M46 214 L154 214" opacity={echo ? 0.25 : 0.6} />
          <path d="M57 100 L57 74 L67 74 L67 100" opacity={echo ? 0.25 : 0.6} />
          <path d="M57 74 L74 80 L57 86" opacity={echo ? 0.3 : 0.7} />
          <path d="M133 100 L133 74 L143 74 L143 100" opacity={echo ? 0.25 : 0.6} />
          <path d="M143 74 L126 80 L143 86" opacity={echo ? 0.3 : 0.7} />
          <path d="M92 214 L92 178 C92 170 108 170 108 178 L108 214" opacity={echo ? 0.3 : 0.7} />
          <path d="M88 156 L88 144 L96 144 L96 156 M104 156 L104 144 L112 144 L112 156" opacity={echo ? 0.25 : 0.55} />
          <circle cx={100} cy={92} r={12} opacity={echo ? 0.25 : 0.55} />
          {[36, 66, 100, 134, 164].map((x, index) => (
            <circle key={x} cx={x} cy={40 + (index % 2) * 12} r={2} fill="currentColor" stroke="none" opacity={0.55} />
          ))}
          <path d="M36 224 C70 214 130 214 164 224" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'fairy':
      return (
        <>
          <path d="M100 86 C110 70 134 64 144 76 C152 86 144 102 126 106 C114 108 104 100 100 86 Z" opacity={echo ? 0.2 : 0.5} />
          <path d="M100 86 C90 70 66 64 56 76 C48 86 56 102 74 106 C86 108 96 100 100 86 Z" opacity={echo ? 0.2 : 0.5} />
          <path d="M100 86 C104 74 112 68 120 72 C124 78 118 86 108 90" opacity={echo ? 0.18 : 0.4} />
          <circle cx={100} cy={80} r={8} opacity={echo ? 0.3 : 0.75} />
          <path d="M100 88 C106 96 110 108 110 122 C104 132 96 132 90 122 C90 108 94 96 100 88 Z" opacity={echo ? 0.3 : 0.7} />
          <path d="M92 122 C92 140 88 156 84 170 C92 178 108 178 116 170 C112 156 108 140 108 122" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 62 C104 52 112 50 118 54" opacity={echo ? 0.2 : 0.45} />
          <path d="M108 78 L130 58" opacity={echo ? 0.25 : 0.6} />
          <path d="M136 52 L139 60 L136 68 L133 60 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M74 176 C84 170 96 176 100 186 C104 176 116 170 126 176" opacity={echo ? 0.2 : 0.45} />
          {[46, 152, 60, 142].map((x, index) => (
            <path key={x} d={`M${x} ${104 + (index % 2) * 40} L${x + 3} ${112 + (index % 2) * 40} L${x} ${120 + (index % 2) * 40} L${x - 3} ${112 + (index % 2) * 40} Z`} opacity={echo ? 0.25 : 0.6} />
          ))}
          <path d="M34 212 C62 196 138 196 166 212" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'unicorn':
      return (
        <>
          <path d="M108 76 L118 40 L124 76" opacity={echo ? 0.4 : 0.9} />
          <path d="M118 40 L114 30 L122 34 L128 26 L128 38" opacity={echo ? 0.3 : 0.75} />
          <path d="M72 120 C72 94 88 78 108 78 C128 78 142 94 142 120 C142 150 126 172 108 172 C90 172 72 150 72 120 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M78 90 L64 70 L86 76" opacity={echo ? 0.3 : 0.7} />
          <circle cx={102} cy={112} r={3} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M118 132 C126 128 134 132 134 140 C134 148 124 150 118 144" opacity={echo ? 0.25 : 0.6} />
          <path d="M118 144 C112 150 106 150 104 146" opacity={echo ? 0.2 : 0.45} />
          <path d="M76 96 C64 100 58 112 60 124 C64 112 70 106 78 104" opacity={echo ? 0.3 : 0.7} />
          <path d="M80 88 C68 92 60 104 62 118 C66 104 72 98 82 96" opacity={echo ? 0.25 : 0.6} />
          <path d="M96 172 C92 194 96 210 104 222" opacity={echo ? 0.25 : 0.6} />
          <path d="M118 168 C126 186 126 204 118 220" opacity={echo ? 0.25 : 0.6} />
          <path d="M72 118 C60 118 50 126 46 136" opacity={echo ? 0.2 : 0.45} />
          <path d="M44 60 C54 52 64 58 62 68" opacity={echo ? 0.2 : 0.45} />
          <path d="M152 90 C160 82 168 88 166 96" opacity={echo ? 0.2 : 0.45} />
        </>
      );
    case 'rainbow':
      return (
        <>
          {[0, 12, 24, 36].map((offset, index) => (
            <path
              key={offset}
              d={`M${34 + offset} 196 C${34 + offset} ${132 - offset * 0.4} ${76 + offset * 0.4} ${96 + offset * 0.4} ${100} ${96 + offset * 0.4} C${124 - offset * 0.4} ${96 + offset * 0.4} ${166 - offset} ${132 - offset * 0.4} ${166 - offset} 196`}
              opacity={echo ? 0.15 + index * 0.05 : 0.35 + index * 0.12}
            />
          ))}
          <path d="M22 204 C30 188 46 182 58 190 C52 202 38 210 22 204 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M178 204 C170 188 154 182 142 190 C148 202 162 210 178 204 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M52 58 C64 48 76 54 76 64" opacity={echo ? 0.2 : 0.45} />
          <path d="M152 56 C162 48 172 54 170 64" opacity={echo ? 0.2 : 0.45} />
          <circle cx={100} cy={214} r={2.4} opacity={0.5} />
          <circle cx={78} cy={42} r={2} opacity={0.45} />
        </>
      );
    case 'dragon':
      return (
        <>
          <path d="M58 160 C46 140 50 112 68 98 C84 86 104 88 114 100 L142 92 L132 118 C140 138 132 164 112 176 C92 188 68 180 58 160 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M144 100 C156 92 168 96 172 106 C176 116 168 126 156 124" opacity={echo ? 0.3 : 0.7} />
          <path d="M74 96 L66 72 L86 82" opacity={echo ? 0.3 : 0.7} />
          <path d="M110 94 L116 74 L124 92" opacity={echo ? 0.3 : 0.7} />
          <circle cx={130} cy={104} r={2.6} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M146 112 C150 114 156 114 160 110" opacity={echo ? 0.25 : 0.6} />
          <path d="M118 134 C110 122 96 124 92 136 C88 148 100 156 110 150" opacity={echo ? 0.25 : 0.55} />
          <path d="M58 140 C40 136 26 146 20 160 C34 158 46 166 58 174" opacity={echo ? 0.3 : 0.7} />
          <path d="M76 180 C72 198 78 212 90 220" opacity={echo ? 0.25 : 0.6} />
          <path d="M104 186 C104 202 110 214 120 220" opacity={echo ? 0.25 : 0.6} />
          <path d="M34 96 C26 88 24 76 32 68 C34 80 40 88 48 92" opacity={echo ? 0.2 : 0.45} />
          <path d="M156 62 C162 58 166 62 164 68" opacity={echo ? 0.2 : 0.45} />
          <path d="M40 200 C70 190 130 190 160 200" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'wizard':
      return (
        <>
          <path d="M64 82 L100 20 L136 82 Z" opacity={echo ? 0.4 : 0.9} />
          <path d="M58 84 C74 74 126 74 142 84" opacity={echo ? 0.3 : 0.7} />
          <path d="M100 38 L102 48 L112 50 L102 52 L100 62 L98 52 L88 50 L98 48 Z" opacity={echo ? 0.3 : 0.7} />
          <path d="M84 94 C84 82 90 76 100 76 C110 76 116 82 116 94 C116 106 110 112 100 112 C90 112 84 106 84 94 Z" opacity={echo ? 0.3 : 0.7} />
          <circle cx={94} cy={94} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={106} cy={94} r={2.2} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M96 102 C98 105 102 105 104 102" opacity={0.6} />
          <path d="M82 112 C74 138 78 172 100 184 C122 172 126 138 118 112" opacity={echo ? 0.3 : 0.7} />
          <path d="M88 126 C94 132 106 132 112 126" opacity={echo ? 0.2 : 0.45} />
          <path d="M134 100 L152 148" opacity={echo ? 0.25 : 0.6} />
          <path d="M152 148 L157 158 L152 168 L147 158 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M62 190 C50 182 38 188 36 200" opacity={echo ? 0.2 : 0.45} />
          <path d="M150 202 C160 194 168 200 166 210" opacity={echo ? 0.2 : 0.45} />
          <circle cx={54} cy={48} r={2} opacity={0.5} />
        </>
      );
    case 'party-bear':
      return (
        <>
          <circle cx={70} cy={94} r={18} opacity={echo ? 0.35 : 0.8} />
          <circle cx={130} cy={94} r={18} opacity={echo ? 0.35 : 0.8} />
          <path d="M70 120 C70 96 84 80 100 80 C116 80 130 96 130 120 C130 148 116 166 100 166 C84 166 70 148 70 120 Z" opacity={echo ? 0.35 : 0.85} />
          <circle cx={88} cy={114} r={3} fill="currentColor" stroke="none" opacity={0.85} />
          <circle cx={112} cy={114} r={3} fill="currentColor" stroke="none" opacity={0.85} />
          <ellipse cx={100} cy={134} rx={14} ry={10} opacity={echo ? 0.3 : 0.7} />
          <ellipse cx={100} cy={128} rx={4} ry={3} fill="currentColor" stroke="none" opacity={0.85} />
          <path d="M100 132 L100 138 M100 138 C96 143 91 141 89 137 M100 138 C104 143 109 141 111 137" opacity={0.65} />
          <path d="M92 56 L100 26 L108 56 Z" opacity={echo ? 0.35 : 0.8} />
          <circle cx={100} cy={24} r={4} opacity={echo ? 0.3 : 0.75} />
          <path d="M56 74 C46 60 36 66 40 78 C44 88 54 84 56 74 Z" opacity={echo ? 0.25 : 0.55} />
          <path d="M146 66 C156 52 166 58 162 70 C158 80 148 76 146 66 Z" opacity={echo ? 0.25 : 0.55} />
          <path d="M40 84 C34 104 40 112 46 100 M162 76 C170 94 164 104 158 92" opacity={echo ? 0.2 : 0.45} />
          <path d="M62 190 C82 180 118 180 138 190" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    case 'cupcake':
      return (
        <>
          <path d="M62 160 L138 160 L126 222 C120 228 80 228 74 222 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M72 174 L128 174 M76 194 L124 194 M80 212 L120 212" opacity={echo ? 0.2 : 0.45} />
          <path d="M60 160 C54 144 64 132 78 136 C80 118 96 110 106 120 C114 106 132 108 136 122 C150 122 156 138 146 150 C152 160 144 168 134 166 L66 166 C60 166 58 164 60 160 Z" opacity={echo ? 0.35 : 0.85} />
          <path d="M100 108 L100 88" opacity={echo ? 0.25 : 0.6} />
          <path d="M100 88 C94 82 96 74 100 70 C104 74 106 82 100 88" opacity={echo ? 0.35 : 0.8} />
          <path d="M84 142 C88 148 96 148 100 142 M108 136 C112 142 120 142 124 136" opacity={echo ? 0.2 : 0.5} />
          <path d="M50 148 L54 156 L50 164 L46 156 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M150 142 L154 150 L150 158 L146 150 Z" opacity={echo ? 0.25 : 0.6} />
          <path d="M44 60 C56 50 68 56 66 66" opacity={echo ? 0.2 : 0.45} />
          <path d="M152 58 C162 50 172 56 170 66" opacity={echo ? 0.2 : 0.45} />
          <path d="M54 238 C78 228 122 228 146 238" opacity={echo ? 0.15 : 0.35} />
        </>
      );
    default:
      return null;
  }
}
