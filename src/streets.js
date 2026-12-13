import * as T from "three";

// Keep each lot as an independent pick target, but send its static geometry
// to the GPU with that of nearby buildings. A new house only dirties its block.
// Moving children such as the sails of a mill stay on the original hierarchy.
export function streets(scene) {
  const cache = new Map();
  const tx = new T.Matrix4(),
    color = new T.Color();
  const recycle = (entry) => {
    for (const mesh of entry.draws) {
      mesh.removeFromParent();
      mesh.dispose();
    }
  };
  return (lots) => {
    const areas = new Map();
    for (const { g } of Object.values(lots)) {
      const id = Math.floor((g.position.x + 21) / 42) + 5 * Math.floor((g.position.z + 21) / 42);
      if (!areas.has(id)) areas.set(id, []);
      areas.get(id).push(g);
    }
    for (const [id, entry] of cache)
      if (!areas.has(id)) {
        recycle(entry);
        cache.delete(id);
      }
    for (const [id, plots] of areas) {
      const prev = cache.get(id);
      if (prev?.plots.length === plots.length && prev.plots.every((v, j) => v === plots[j])) continue;
      if (prev) recycle(prev);
      const bySurface = new Map(),
        draws = [];
      for (const g of plots) {
        g.updateWorldMatrix(true, true);
        for (const m of g.children)
          if (m.isInstancedMesh) {
            const key = m.geometry.id + "-" + m.material.id;
            if (!bySurface.has(key)) bySurface.set(key, []);
            bySurface.get(key).push(m);
            m.visible = false;
          }
      }
      for (const list of bySurface.values()) {
        if (list.length === 1) {
          list[0].visible = true;
          continue;
        }
        const source = list[0],
          n = list.reduce((a, m) => a + m.count, 0);
        const all = new T.InstancedMesh(source.geometry, source.material, n);
        all.castShadow = source.castShadow;
        all.receiveShadow = source.receiveShadow;
        let slot = 0;
        for (const m of list)
          for (let j = 0; j < m.count; j++) {
            m.getMatrixAt(j, tx);
            m.getColorAt(j, color);
            all.setMatrixAt(slot, tx.premultiply(m.matrixWorld));
            all.setColorAt(slot++, color);
          }
        scene.add(all);
        draws.push(all);
      }
      cache.set(id, { plots, draws });
    }
  };
}
