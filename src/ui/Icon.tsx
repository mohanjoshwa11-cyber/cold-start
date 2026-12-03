import * as L from 'lucide-react-native';

import { type Token, useTheme } from '@/theme';

// kit icon names → Lucide components (stroke 1.5, like the kit)
const MAP: Record<string, L.LucideIcon> = {
  calendar: L.Calendar, plus: L.Plus, share: L.Share, ellipsis: L.Ellipsis, more: L.Ellipsis, settings: L.Settings,
  'chevron-left': L.ChevronLeft, 'chevron-right': L.ChevronRight, 'chevron-down': L.ChevronDown, menu: L.Menu, flame: L.Flame,
  check: L.Check, x: L.X, play: L.Play, pause: L.Pause, stop: L.Square, coffee: L.Coffee, music: L.Music, layers: L.Layers,
  sun: L.Sun, moon: L.Moon, repeat: L.Repeat, folder: L.Folder, bell: L.Bell, chart: L.ChartColumn, flag: L.Flag, user: L.User,
  sprout: L.Sprout, 'book-open': L.BookOpen, dumbbell: L.Dumbbell, droplets: L.Droplets, 'notebook-pen': L.NotebookPen,
  'moon-star': L.MoonStar, 'arrow-up-right': L.ArrowUpRight, phone: L.Phone, zap: L.Zap, 'bell-ring': L.BellRing,
  'audio-lines': L.AudioLines, 'cloud-rain': L.CloudRain, waves: L.Waves, wind: L.Wind, 'rotate-ccw': L.RotateCcw,
  'skip-forward': L.SkipForward, 'volume-2': L.Volume2, target: L.Target, link: L.Link, 'log-out': L.LogOut, mic: L.Mic,
  smartphone: L.Smartphone, 'message-circle': L.MessageCircle, bot: L.Bot, 'app-window': L.AppWindow, vibrate: L.Vibrate,
  sparkles: L.Sparkles, timer: L.Timer, 'shield-check': L.ShieldCheck, 'circle-play': L.CirclePlay, download: L.Download,
  'trash-2': L.Trash2, trophy: L.Trophy, sunrise: L.Sunrise, sparkle: L.Sparkle, palette: L.Palette, star: L.Star,
  'trending-up': L.TrendingUp, 'trending-down': L.TrendingDown, lock: L.Lock, mail: L.Mail, search: L.Search, upload: L.Upload, pencil: L.Pencil, clock: L.Clock,
  inbox: L.Inbox, globe: L.Globe, cloud: L.Cloud, 'refresh-cw': L.RefreshCw, undo: L.Undo2, 'calendar-plus': L.CalendarPlus,
};
export const ICON_NAMES = Object.keys(MAP);

export function Icon({ name, size = 20, c = 'text/primary', sw = 1.5 }: { name: string; size?: number; c?: Token | string; sw?: number }) {
  const { col } = useTheme();
  const Cmp = MAP[name] || L.Circle;
  return <Cmp size={size} color={col(c)} strokeWidth={sw} />;
}
