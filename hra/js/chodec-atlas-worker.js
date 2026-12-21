"use strict";

// Decode only the missing layers of one outfit, off the animation thread.
self.onmessage = async ({ data: urls }) => {
  try {
    const images = await Promise.all(urls.map(async url => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Atlas " + response.status);
      return createImageBitmap(await response.blob());
    }));
    self.postMessage(images, images);
  } catch {
    self.postMessage(null);
  }
};
