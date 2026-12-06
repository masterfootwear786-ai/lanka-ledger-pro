import { ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export type TileAccent = 'primary' | 'success' | 'secondary' | 'warning' | 'danger' | 'dark';

/** The six tile gradients the app's theme already defines. */
export const TILE_ACCENTS: Record<TileAccent, { gradient: string; shadowColor: string }> = {
  primary: {
    gradient: 'bg-gradient-primary',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(239_84%_67%/0.5)]',
  },
  success: {
    gradient: 'bg-gradient-success',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(160_84%_39%/0.5)]',
  },
  secondary: {
    gradient: 'bg-gradient-secondary',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(199_89%_48%/0.5)]',
  },
  warning: {
    gradient: 'bg-gradient-warning',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(38_92%_50%/0.5)]',
  },
  danger: {
    gradient: 'bg-gradient-danger',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(0_84%_60%/0.5)]',
  },
  dark: {
    gradient: 'bg-gradient-dark',
    shadowColor: 'shadow-[0_10px_40px_-10px_hsl(222_47%_11%/0.5)]',
  },
};

export interface ActionTileItem {
  title: string;
  description: string;
  icon: LucideIcon;
  path: string;
  accent: TileAccent;
}

interface ActionTilesProps {
  heading?: string;
  items: ActionTileItem[];
  columns?: 3 | 4 | 5;
}

const COLUMN_CLASS: Record<number, string> = {
  3: 'xl:grid-cols-3',
  4: 'lg:grid-cols-4 xl:grid-cols-4',
  5: 'lg:grid-cols-3 xl:grid-cols-5',
};

/**
 * The gradient action tiles used across the workspace landing pages.
 * Only the tiles the caller has already permission-checked are passed in.
 */
export function ActionTiles({ heading = 'Quick Actions', items, columns = 5 }: ActionTilesProps) {
  const navigate = useNavigate();

  if (items.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-foreground/80">{heading}</h2>

      <div
        className={`grid gap-4 grid-cols-1 sm:grid-cols-2 ${COLUMN_CLASS[columns] ?? COLUMN_CLASS[5]}`}
      >
        {items.map((action, index) => {
          const Icon = action.icon;
          const accent = TILE_ACCENTS[action.accent] ?? TILE_ACCENTS.primary;

          return (
            <Card
              key={action.path + action.title}
              className={`group relative cursor-pointer overflow-hidden border-0 ${accent.gradient} text-primary-foreground ${accent.shadowColor} animate-fade-in transition-all duration-500 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl`}
              style={{ animationDelay: `${index * 100}ms` }}
              onClick={() => navigate(action.path)}
            >
              <div className="absolute -right-12 -top-12 h-24 w-24 -translate-y-0 translate-x-0 rounded-full bg-white/10 transition-transform duration-500 group-hover:scale-150" />
              <div className="absolute -bottom-10 -left-10 h-20 w-20 rounded-full bg-white/5 transition-transform duration-500 group-hover:scale-150" />
              <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
              </div>

              <CardContent className="relative z-10 flex min-h-[160px] flex-col items-center justify-center p-5 text-center">
                <div className="mb-3 rounded-xl bg-white/20 p-3 transition-all duration-300 group-hover:scale-110 group-hover:bg-white/30">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="mb-1 font-display text-base font-semibold">{action.title}</h3>
                <p className="mb-2 text-xs text-white/70">{action.description}</p>
                <ArrowRight className="h-4 w-4 translate-x-0 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
