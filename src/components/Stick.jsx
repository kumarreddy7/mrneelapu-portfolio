import { useRef, useState } from 'react';

const REACH = 44; // Pixels from the middle to full speed

/** A thumb stick for touch screens. Shown by App.css only where there is no mouse. */
const Stick = ({ onMove }) => {
  const from = useRef(null);
  const [at, setAt] = useState({ x: 0, y: 0 });

  const move = (x, y) => {
    const far = Math.max(1, Math.hypot(x, y) / REACH);
    setAt({ x: x / far, y: y / far });
    onMove({ side: x / far / REACH, ahead: -y / far / REACH, run: far > 1.6 });
  };
  const stop = () => {
    from.current = null;
    setAt({ x: 0, y: 0 });
    onMove({});
  };
  return (
    <div
      className="stick"
      aria-hidden="true"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const box = event.currentTarget.getBoundingClientRect();
        from.current = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        move(event.clientX - from.current.x, event.clientY - from.current.y);
      }}
      onPointerMove={(event) => from.current && move(event.clientX - from.current.x, event.clientY - from.current.y)}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <span style={{ transform: `translate(${at.x}px, ${at.y}px)` }} />
    </div>
  );
};

export default Stick;
