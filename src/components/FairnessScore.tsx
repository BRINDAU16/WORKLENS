interface FairnessScoreProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const sizeMap = {
  sm: { r: 26, stroke: 4.5, text: 'text-base',  wrap: 'w-14 h-14' },
  md: { r: 38, stroke: 5.5, text: 'text-2xl',   wrap: 'w-[88px] h-[88px]' },
  lg: { r: 52, stroke: 7,   text: 'text-3xl',   wrap: 'w-28 h-28' },
};

// WorkLens brand tokens
const getColor  = (s: number) => s >= 80 ? '#12875a' : s >= 60 ? '#b86e00' : '#d93a1c';
const getTrack  = (s: number) => s >= 80 ? '#e8faf3' : s >= 60 ? '#fff8ec' : '#fff0f2';
const getGrade  = (s: number) => s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F';
const getLabel  = (s: number) => s >= 80 ? 'text-success-dark' : s >= 60 ? 'text-warn-dark' : 'text-danger-dark';

export default function FairnessScore({ score, size = 'md', showLabel = true }: FairnessScoreProps) {
  const { r, stroke, text, wrap } = sizeMap[size];
  const cx = r + stroke;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;
  const color = getColor(score);
  const track = getTrack(score);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`relative ${wrap}`}>
        <svg width="100%" height="100%" viewBox={`0 0 ${cx * 2} ${cx * 2}`} className="-rotate-90">
          <circle cx={cx} cy={cx} r={r} fill="none" stroke={track} strokeWidth={stroke} />
          <circle
            cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={circumference} strokeDashoffset={offset}
            strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22,1,0.36,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`${text} font-bold`} style={{ color }}>{score}</span>
        </div>
      </div>
      {showLabel && (
        <span className={`text-[13px] font-semibold ${getLabel(score)}`}>Grade {getGrade(score)}</span>
      )}
    </div>
  );
}
