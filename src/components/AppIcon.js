import Svg, { Path, Rect } from 'react-native-svg';

// Menggambar ikon dari daftar bentuk (kotak dan garis) di icons.js
export default function AppIcon({ icon }) {
const viewBox = '0 0 ' + icon.width + ' ' + icon.height;

return (
<Svg width={icon.width} height={icon.height} viewBox={viewBox}>
{icon.shapes.map((s, i) =>
s.t === 'rect' ? (
<Rect key={i} width={s.w} height={s.h} rx={s.rx} fill={s.fill} fillOpacity={s.o} />
) : (
<Path
key={i}
d={s.d}
fill={s.fill ?? 'none'}
fillRule={s.rule}
stroke={s.stroke}
strokeWidth={s.sw}
strokeLinecap={s.cap}
strokeLinejoin={s.join}
/>
)
)}
</Svg>
);
}