import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Stroke icons from the design canvas (24×24, 2px stroke).
type P = { color: string; size?: number; strokeWidth?: number };
const S = ({ size = 22, color, strokeWidth = 2, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">{children}</Svg>
);
export const HomeIcon = (p: P) => <S {...p}><Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></S>;
export const SearchIcon = (p: P) => <S {...p}><Circle cx={11} cy={11} r={7} /><Path d="m20 20-3.5-3.5" /></S>;
export const HeartIcon = ({ filled, ...p }: P & { filled?: boolean }) => <S {...p}><Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={filled ? p.color : 'none'} /></S>;
export const CartIcon = (p: P) => <S {...p}><Path d="M5 8h14l-1 12H6z" /><Path d="M9 8V6a3 3 0 0 1 6 0v2" /></S>;
export const UserIcon = (p: P) => <S {...p}><Circle cx={12} cy={8} r={4} /><Path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></S>;
export const BellIcon = (p: P) => <S {...p}><Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><Path d="M10 21h4" /></S>;
export const BackIcon = (p: P) => <S {...p}><Path d="M15 5l-7 7 7 7" /></S>;
export const FilterIcon = (p: P) => <S {...p}><Path d="M4 6h16M7 12h10M10 18h4" /></S>;
export const PlusIcon = (p: P) => <S {...p}><Path d="M12 5v14M5 12h14" /></S>;
export const MinusIcon = (p: P) => <S {...p}><Path d="M5 12h14" /></S>;
export const ArrowIcon = (p: P) => <S {...p}><Path d="M5 12h14M13 6l6 6-6 6" /></S>;
export const ChevronIcon = (p: P) => <S {...p}><Path d="m9 6 6 6-6 6" /></S>;
export const ChevronDownIcon = (p: P) => <S {...p}><Path d="m6 9 6 6 6-6" /></S>;
export const CheckIcon = (p: P) => <S {...p}><Path d="m5 12 5 5 9-10" /></S>;
export const CloseIcon = (p: P) => <S {...p}><Path d="M6 6l12 12M18 6 6 18" /></S>;
export const TruckIcon = (p: P) => <S {...p}><Path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><Circle cx={7} cy={17.5} r={1.8} /><Circle cx={17} cy={17.5} r={1.8} /></S>;
export const BoxIcon = (p: P) => <S {...p}><Path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><Path d="M3 8l9 5 9-5M12 13v8" /></S>;
export const TagIcon = (p: P) => <S {...p}><Path d="M3 12V4h8l10 10-8 8z" /><Circle cx={7.5} cy={8.5} r={1.5} /></S>;
export const PinIcon = (p: P) => <S {...p}><Path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><Circle cx={12} cy={10} r={2.5} /></S>;
export const CardIcon = (p: P) => <S {...p}><Rect x={3} y={6} width={18} height={13} rx={2} /><Path d="M3 10h18M7 15h4" /></S>;
export const HelpIcon = (p: P) => <S {...p}><Circle cx={12} cy={12} r={9} /><Path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.7-2.5 2-2.5 3.5M12 17h.01" /></S>;
export const SettingsIcon = (p: P) => <S {...p}><Circle cx={12} cy={12} r={3} /><Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></S>;
export const PhoneIcon = (p: P) => <S {...p}><Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></S>;
export const MessageIcon = (p: P) => <S {...p}><Path d="M4 5h16v11H9l-5 4z" /></S>;
export const ShareIcon = (p: P) => <S {...p}><Circle cx={18} cy={5} r={2.5} /><Circle cx={6} cy={12} r={2.5} /><Circle cx={18} cy={19} r={2.5} /><Path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></S>;
export const MailIcon = (p: P) => <S {...p}><Rect x={3} y={5} width={18} height={14} rx={2} /><Path d="m3 7 9 6 9-6" /></S>;
export const LockIcon = (p: P) => <S {...p}><Rect x={5} y={11} width={14} height={10} rx={2} /><Path d="M8 11V7a4 4 0 0 1 8 0v4" /></S>;
export const MusicIcon = (p: P) => <S {...p}><Path d="M9 18V5l11-2v13" /><Circle cx={6} cy={18} r={3} /><Circle cx={17} cy={16} r={3} /></S>;
export const RemoteIcon = (p: P) => <S {...p}><Rect x={5} y={9} width={14} height={12} rx={3} /><Circle cx={9.5} cy={15} r={1.5} /><Path d="M14 14h2M15 13v2M8 6a6 6 0 0 1 8 0M10 3.5a9 9 0 0 1 4 0" /></S>;
export const ShieldIcon = (p: P) => <S {...p}><Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><Path d="m9 12 2 2 4-4" /></S>;
export const ShockIcon = (p: P) => <S {...p}><Path d="M12 2v4M12 18v4M7 6l2 3-2 3 2 3-2 3M17 6l-2 3 2 3-2 3 2 3" /></S>;
export const StarIcon = (p: P) => <S {...p}><Path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></S>;
export const BatteryIcon = (p: P) => <S {...p}><Rect x={3} y={7} width={16} height={11} rx={2} /><Path d="M21 11v3M7 12.5h3M8.5 11v3M13 12.5h3" /></S>;
export const BoltIcon = (p: P) => <S {...p}><Path d="M13 3 5 13h6l-1 8 8-10h-6z" /></S>;
export const SeatIcon = (p: P) => <S {...p}><Path d="M7 21v-4M17 21v-4M5 17h14M6 17l1-8h4l1 8M13 17l1-8h4l1 8" /></S>;
export const CameraIcon = (p: P) => <S {...p}><Path d="M4 8h3l2-3h6l2 3h3v11H4z" /><Circle cx={12} cy={13} r={3.5} /></S>;
export const AllIcon = (p: P) => <S {...p}><Circle cx={7.5} cy={7.5} r={3.5} /><Circle cx={16.5} cy={7.5} r={3.5} /><Circle cx={7.5} cy={16.5} r={3.5} /><Circle cx={16.5} cy={16.5} r={3.5} /></S>;
export const OffRoadIcon = (p: P) => <S {...p}><Path d="M3 15V11l2-4h9l3 4h4v4z" /><Circle cx={7} cy={16} r={2.5} fill="#FFFFFF" /><Circle cx={17} cy={16} r={2.5} fill="#FFFFFF" /></S>;
export const QuadIcon = (p: P) => <S {...p}><Circle cx={6} cy={16} r={3} /><Circle cx={18} cy={16} r={3} /><Path d="M6 16l4-6h5l3 6M10 10 9 7H7" /></S>;
export const SportsCarIcon = (p: P) => <S {...p}><Path d="M2 15l2-3 5-2h6l4 3 3 1v1z" /><Circle cx={7} cy={16} r={2.5} fill="#FFFFFF" /><Circle cx={17} cy={16} r={2.5} fill="#FFFFFF" /></S>;
