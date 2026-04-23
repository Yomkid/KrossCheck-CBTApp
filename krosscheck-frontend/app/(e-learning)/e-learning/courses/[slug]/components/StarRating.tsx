// components/course-detail/StarRating.tsx

export function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= Math.floor(rating)
        const partial = !filled && i === Math.ceil(rating)
        return (
          <span
            key={i}
            style={{ position: 'relative', width: size, height: size, display: 'inline-block' }}
          >
            {/* Background (empty) star */}
            <svg viewBox="0 0 20 20" width={size} height={size} fill="#d1d5db">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            {/* Filled/partial star on top */}
            {(filled || partial) && (
              <svg
                viewBox="0 0 20 20"
                width={size}
                height={size}
                fill="#f59e0b"
                style={{
                  position: 'absolute',
                  inset: 0,
                  clipPath: partial
                    ? `inset(0 ${(1 - (rating % 1)) * 100}% 0 0)`
                    : 'none',
                }}
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            )}
          </span>
        )
      })}
    </span>
  )
}