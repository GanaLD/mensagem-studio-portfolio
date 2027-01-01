const halfAngle = 14 * Math.PI / 180;
const padding = 1.08;

for (const viewer of document.querySelectorAll('#heroModel3D, #modelViewer3D')) {
  function fit() {
    if (!viewer.loaded || !viewer.clientWidth || !viewer.clientHeight) return;
    const { x, y, z } = viewer.getDimensions();
    const radius = Math.hypot(x, y, z) / 2;
    if (!(radius > 0)) return;
    const aspect = viewer.clientWidth / viewer.clientHeight;
    const distance = padding * radius / Math.sin(halfAngle);
    const verticalAngle = 2 * Math.atan(Math.tan(halfAngle) / Math.min(1, aspect));
    viewer.minCameraOrbit = `auto auto ${distance}m`;
    viewer.maxCameraOrbit = `auto auto ${distance * 2}m`;
    viewer.minFieldOfView = `${verticalAngle * 180 / Math.PI}deg`;
    viewer.jumpCameraToGoal();
  }

  viewer.addEventListener('load', fit);
  new ResizeObserver(fit).observe(viewer);
  fit();
}
