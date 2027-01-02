import {
  Box2, DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture, TextureLoader, Vector2,
} from 'three';

// Pages get no frames while hidden, or while a headset shows its own. Then the clock takes over.
const nextFrame = () => new Promise((resolve) => {
  requestAnimationFrame(resolve);
  setTimeout(resolve, 60);
});

/**
 * Loads the large pictures of the islands without a visible stop. A picture of 4096 pixels brought in
 * at once held everything up for 0.2 seconds on a fast laptop. Here it is unpacked beside the page,
 * then copied to the graphics card in strips, one in each frame.
 */
export function createPictureLoader(renderer, { anisotropy, strong }) {
  const simple = new TextureLoader();
  const pixelsAFrame = strong ? 2 ** 20 : 2 ** 19;

  function prepare(texture) {
    texture.colorSpace = SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = anisotropy;
    return texture;
  }

  async function unpack(address) {
    const response = await fetch(address);
    if (!response.ok) throw new Error(`${address} answered ${response.status}`);
    return createImageBitmap(await response.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  }

  async function copyInStrips(bitmap) {
    const { width, height } = bitmap;
    const source = new Texture(bitmap);
    const texture = prepare(new DataTexture(null, width, height));
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.unpackAlignment = 4;
    texture.source.dataReady = false; // Only makes room for it
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    renderer.initTexture(texture);

    texture.generateMipmaps = false;
    const rows = Math.max(1, Math.floor(pixelsAFrame / width));
    for (let y = 0; y < height; y += rows) {
      await nextFrame();
      const end = Math.min(height, y + rows);
      texture.generateMipmaps = end === height; // The smaller sizes are made once, from the whole picture
      renderer.copyTextureToTexture(source, texture, new Box2(new Vector2(0, y), new Vector2(width, end)), new Vector2(0, y));
    }
    bitmap.close();
    return texture;
  }

  return {
    /** `large` pictures come in strips, and are lost when the graphics card forgets. Small ones come at once. */
    async load(address, large) {
      if (!large) return prepare(await simple.loadAsync(address));
      const bitmap = await unpack(address).catch(() => null);
      if (!bitmap) return prepare(await simple.loadAsync(address)); // Older browsers cannot unpack beside the page
      return copyInStrips(bitmap);
    },
  };
}
