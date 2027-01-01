import { useEffect, useRef } from 'react';
import { useTheme } from '../utils/theme';
import { createHeadsetScene } from '../utils/headsetScene';

/** A small 3D view of a VR headset with Unity-style axis arrows. Drag or use the arrow keys to turn it. */
const HeadsetView = () => {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const theme = useTheme();

  useEffect(() => {
    const scene = createHeadsetScene(canvasRef.current);
    sceneRef.current = scene;
    return () => scene.dispose();
  }, []);

  useEffect(() => {
    sceneRef.current?.readColors();
  }, [theme]);

  return (
    <figure className="headset">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="3D model of a VR headset with red, green and blue axis arrows. Use the arrow keys to turn it."
      />
      <figcaption>Drag to turn</figcaption>
    </figure>
  );
};

export default HeadsetView;
