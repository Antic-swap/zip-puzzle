"use client";

interface StreakBadgeProps {
  streak: number;
  bestStreak: number;
  size?: "sm" | "md" | "lg";
}

export function StreakBadge({ streak, bestStreak, size = "md" }: StreakBadgeProps) {
  const isOnFire = streak >= 3;
  const isLegendary = streak >= 7;

  const color = isLegendary ? "#f5a623" : isOnFire ? "#ff4d6d" : "#00f5a0";
  const icon = isLegendary ? "🔥" : isOnFire ? "⚡" : "✦";

  const sizeClasses = {
    sm: { outer: "px-2 py-1", streak: "text-sm", label: "text-xs hidden" },
    md: { outer: "px-3 py-2", streak: "text-base", label: "text-xs" },
    lg: { outer: "px-4 py-3", streak: "text-2xl", label: "text-sm" },
  }[size];

  return (
    <div
      className={`flex items-center gap-2 rounded-xl ${sizeClasses.outer}`}
      style={{
        backgroundColor: `${color}12`,
        border: `1.5px solid ${color}40`,
        boxShadow: streak >= 3 ? `0 0 12px ${color}20` : "none",
      }}
    >
      <span className={`font-black ${sizeClasses.streak}`} style={{ color }}>
        {icon} {streak}
      </span>
      <div>
        <div className={`font-semibold ${sizeClasses.streak}`} style={{ color }}>
          {streak === 1 ? "day" : "days"}
        </div>
        {bestStreak > streak && (
          <div className={`text-gray-600 ${sizeClasses.label}`}>
            Best: {bestStreak}
          </div>
        )}
      </div>
    </div>
  );
}
