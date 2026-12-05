import { SizeColumn, SizeScale, scaleGroupName, sizeLabel } from '@/lib/sizeScale';

export function SizeRangeHeading({ scales, column }: { scales: SizeScale[]; column?: SizeColumn }) {
  return (
    <div className="flex flex-col">
      {scales.map((scale) => (
        <div key={scale} className="h-6 flex items-center justify-center whitespace-nowrap" title={`${scaleGroupName(scale)} ${scale}`}>
          {column ? sizeLabel(scale, column) ?? '–' : scaleGroupName(scale)}
        </div>
      ))}
    </div>
  );
}