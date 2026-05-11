import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; positive: boolean };
  variant?: "default" | "primary" | "secondary" | "success";
}

const variantStyles = {
  default: "bg-card shadow-card",
  primary: "gradient-primary text-primary-foreground",
  secondary: "gradient-secondary text-secondary-foreground",
  success: "bg-success text-success-foreground",
};

const iconBgStyles = {
  default: "bg-muted",
  primary: "bg-primary-foreground/20",
  secondary: "bg-secondary-foreground/20",
  success: "bg-success-foreground/20",
};

export function StatCard({ title, value, subtitle, icon: Icon, trend, variant = "default" }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl p-4 md:p-5 ${variantStyles[variant]} transition-shadow hover:shadow-card-hover`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1 md:space-y-2 min-w-0">
          <p className={`text-[10px] md:text-xs font-medium uppercase tracking-wide leading-tight ${variant === "default" ? "text-muted-foreground" : "opacity-80"}`}>
            {title}
          </p>
          <p className="text-xl md:text-2xl font-display font-bold">{value}</p>
          {subtitle && (
            <p className={`text-[10px] md:text-xs leading-tight ${variant === "default" ? "text-muted-foreground" : "opacity-70"}`}>
              {subtitle}
            </p>
          )}
          {trend && (
            <p className={`text-[10px] md:text-xs font-medium ${trend.positive ? "text-success" : "text-destructive"}`}>
              {trend.positive ? "↑" : "↓"} {Math.abs(trend.value)}% vs mês anterior
            </p>
          )}
        </div>
        <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBgStyles[variant]}`}>
          <Icon className="w-4 h-4 md:w-5 md:h-5" />
        </div>
      </div>
    </motion.div>
  );
}
