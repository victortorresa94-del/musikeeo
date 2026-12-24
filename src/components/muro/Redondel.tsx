/** Un redondel a rotulador alrededor de lo que se elige: se dibuja al ponerlo */
export const Redondel = ({ className = '' }: { className?: string }) => (
    <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden className={`redondel ${className}`}>
        <path pathLength={1} d="M66 5.500C38-.5 5 8 4 29.500 3 50 36 58.500 62 55.500 88 52.500 98.500 39 95.500 25 92 9.500 63 2.500 34 7.500" vectorEffect="non-scaling-stroke" />
    </svg>
);
