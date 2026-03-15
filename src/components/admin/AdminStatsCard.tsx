interface AdminStatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'yellow';
  onClick?: () => void;
}

const colorClasses = {
  blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
  green: 'bg-gradient-to-br from-green-500 to-green-600',
  purple: 'bg-gradient-to-br from-purple-500 to-purple-600',
  orange: 'bg-gradient-to-br from-orange-500 to-orange-600',
  red: 'bg-gradient-to-br from-red-500 to-red-600',
  yellow: 'bg-gradient-to-br from-yellow-500 to-yellow-600',
};

export default function AdminStatsCard({
  title,
  value,
  subtitle,
  icon,
  color = 'blue',
  onClick,
}: AdminStatsCardProps) {
  const baseClasses = 'card text-white shadow-lg';
  const colorClass = colorClasses[color];
  const interactiveClass = onClick ? 'cursor-pointer hover:shadow-xl transition-shadow' : '';

  return (
    <div className={`${baseClasses} ${colorClass} ${interactiveClass}`} onClick={onClick}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-white/80 text-sm mb-1">{title}</p>
          <p className="text-3xl font-bold mb-1">{value}</p>
          {subtitle && <p className="text-white/70 text-sm">{subtitle}</p>}
        </div>
        {icon && (
          <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
