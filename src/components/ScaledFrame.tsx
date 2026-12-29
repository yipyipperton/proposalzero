import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function ScaledFrame({
  width,
  children,
  className = '',
}: {
  width: number
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const node = ref.current
    const inner = innerRef.current
    if (!node || !inner) return
    const update = () => {
      const available = node.clientWidth
      const nextScale = available > 0 ? Math.min(1, available / width) : 1
      setScale(nextScale)
      setHeight(inner.scrollHeight * nextScale)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [width, children])

  return (
    <div ref={ref} className={`scaled-frame ${className}`}>
      <div style={{ height: height || undefined, position: 'relative', overflow: 'hidden' }}>
        <div
          ref={innerRef}
          className="scaled-inner"
          style={{
            width,
            transform: `scale(${scale})`,
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
