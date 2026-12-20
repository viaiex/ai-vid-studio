import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bolt,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  DollarSign,
  Flame,
  Globe,
  Layers,
  Lock,
  Rocket,
  Shield,
  Sparkles,
  Target,
  Terminal,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  activity: Activity,
  alert: AlertTriangle,
  arrow: ArrowUpRight,
  chart: BarChart3,
  bolt: Bolt,
  briefcase: Briefcase,
  building: Building2,
  check: CheckCircle2,
  code: Code2,
  cpu: Cpu,
  dollar: DollarSign,
  flame: Flame,
  globe: Globe,
  layers: Layers,
  lock: Lock,
  rocket: Rocket,
  shield: Shield,
  sparkles: Sparkles,
  target: Target,
  terminal: Terminal,
  trending: TrendingUp,
  users: Users,
  zap: Zap,
} as const;

export const IconBadge: React.FC<{
  name?: string;
  color: string;
  bgColor: string;
  size?: number;
}> = ({name, color, bgColor, size = 28}) => {
  const key = (name ?? 'zap').toLowerCase() as keyof typeof ICON_MAP;
  const Icon = ICON_MAP[key] ?? Zap;

  return (
    <div
      style={{
        width: size + 24,
        height: size + 24,
        borderRadius: 16,
        backgroundColor: bgColor,
        border: `1.5px solid ${color}55`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 0 28px ${color}33`,
        flexShrink: 0,
      }}
    >
      <Icon size={size} color={color} strokeWidth={2.2} />
    </div>
  );
};
