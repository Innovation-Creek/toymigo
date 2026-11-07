import Svg, { Circle, Path } from 'react-native-svg';

// Stroke icons from the design canvas.
type P = { color: string; size?: number };
const S = ({ size = 22, color, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{children}</Svg>
);
export const HomeIcon = (p: P) => <S {...p}><Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></S>;
export const SearchIcon = (p: P) => <S {...p}><Circle cx={11} cy={11} r={7} /><Path d="m20 20-3.5-3.5" /></S>;
export const HeartIcon = ({ filled, ...p }: P & { filled?: boolean }) => <S {...p}><Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={filled ? p.color : 'none'} /></S>;
export const CartIcon = (p: P) => <S {...p}><Path d="M5 8h14l-1 12H6z" /><Path d="M9 8V6a3 3 0 0 1 6 0v2" /></S>;
export const UserIcon = (p: P) => <S {...p}><Circle cx={12} cy={8} r={4} /><Path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></S>;
export const BellIcon = (p: P) => <S {...p}><Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><Path d="M10 21h4" /></S>;
