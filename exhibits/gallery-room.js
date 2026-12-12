/* A single room backed by the six live opening scenes. */
window.buildStudioGallery = function buildStudioGallery(tools, exhibits) {
  'use strict';

  const { T, group, plinth } = tools;
  const names = { paper: 'Paper Pro', grader: 'AI Grader', phone: 'Claude on iPhone',
    family: 'Family Tree', ledger: 'Claim Ledger', slot: 'Game Boy Link' };
  // Two even rows of three: devices in front, the tall tree and the ledger behind.
  // [x, z, yaw]; every plinth turns toward the camera.
  const widePositions = [
    [-6.55, 2.79, .12], [0, -6.3, 0], [6.55, 2.79, -.12],
    [-7.2, -5.85, .16], [7.2, -5.85, -.16], [0, 2.96, 0]
  ];
  // Phones: one plinth per screen along a single row; swipe pans between them.
  const narrowPositions = [
    [0, 0, 0], [7.2, 0, 0], [14.4, 0, 0], [21.6, 0, 0], [28.8, 0, 0], [36.0, 0, 0]
  ];
  const outward = ([x, z]) => Math.atan2(x, z + 6.6);
  const scales = [.66, .63, .62, .76, .66, .635];
  const stageWidths = [4.99, 5.82, 5.57, 6.04, 5.72, 5.92];
  const stageDepths = [4.18, 3.59, 2.87, 3.50, 3.27, 3.14];
  const plinthHeight = 1.05;

  return {
    gallery(parent) {
      const broad = { yaw: 0, pitch: .48, scale: 10.1, width: 25.1, target: [0, 1.38, -1.2],
        swing: .32, minPitch: .28, maxPitch: .66 };
      const compact = { yaw: 0, pitch: .51, scale: 7.4, width: 6.68, target: [0, 1.48, 0],
        swing: .22, minPitch: .26, maxPitch: .6, pan: [0, 36], snap: 7.2 };

      const stops = exhibits.map(({ id, chapter, chapters, build, amount }, index) => {
        const station = group(parent);
        const depth = stageDepths[index];
        const { pickMesh } = plinth(station,stageWidths[index],depth,plinthHeight,names[id],true);
        const lift = group(station);
        const clearance = [.109, .506, .498, .498, .49, .498][index];
        const model = group(lift, [id === 'grader' ? -.18 : 0, plinthHeight + clearance * scales[index], 0]);
        model.scale.setScalar(scales[index]);
        const opening = group(model);
        const diagram = build[chapter](opening);
        diagram.update({ amount, variant: 0 });
        const sign = new T.Vector3(0, plinthHeight * .54, depth / 2 + .2);
        station.userData.exhibit = id;

        // A gallery spot per plinth from a ceiling track in front of it.
        // The spots live on the room, not in the station: hiding a station
        // must never change the scene's light count (that recompiles every
        // shader, a 2 s stall at the end of each flight).
        const spot = new T.SpotLight(0xfff4e6, 0, 0, .36, .72, 2);
        spot.castShadow = false;
        parent.add(spot);
        parent.add(spot.target);

        const walk = window.createResearchWalkway(tools, parent, {
          id, chapters, build,
          opening: { node: opening, diagram, pickMesh, size: () => station.scale.x * model.scale.x,
            yaw: () => station.rotation.y + model.rotation.y }
        });
        return Object.assign(walk, { id, station, amount, sign, spot, lift, raise: 0, goal: 0 });
      });
      let mood = 0;
      let lastActive = null;
      const base = 358;
      function light() {
        for (const stop of stops) {
          const mine = lastActive === stop;
          const fade = mine ? 1 - mood * .55 : 1 - mood;
          stop.spot.intensity = base * (1 + .55 * stop.raise) * fade;
        }
      }
      return {
        shot: { ...broad },
        layout(small) {
          this.shot = { ...(small ? compact : broad) };
          const positions = small ? narrowPositions : widePositions;
          stops.forEach((stop, index) => {
            const { station } = stop;
            const [x, z, yaw] = positions[index];
            station.position.set(x, 0, z);
            station.rotation.y = yaw;
            station.scale.setScalar(1);
            stop.layout(station.position, small ? (index % 2 ? 1.9 : -1.9) : outward(positions[index]));
            station.updateMatrix();
            const place = v => v.applyMatrix4(station.matrix);
            stop.spot.position.copy(place(new T.Vector3(-1.3, 10.5, 3.2)));
            stop.spot.target.position.copy(place(new T.Vector3(0, plinthHeight, 0)));
          });
          light();
        },
        update() {
          return stops.map(({ id, station, sign }) => ({ id, point: station.localToWorld(sign.clone()).toArray() }));
        },
        // 0 = gallery lighting, 1 = lesson: neighbours go dark
        // over the flight instead of vanishing; the active plinth keeps a
        // softer pool so the hand-off to the lesson light is continuous.
        atmosphere(amount, active) {
          mood = amount;
          if (active) lastActive = active;
          light();
        },
        isolate(active) {
          stops.forEach(stop => { stop.station.visible = !active || active === stop; });
        },
        focus(id) {
          return stops.find(stop => stop.id === id);
        },
        // Build each wing's first stations and expose them for compilation.
        prewarm(on) {
          stops.forEach(stop => stop.setVisible(on));
        },
        pick(ray) {
          const objects = stops.map(stop => stop.station);
          const intersected = ray.intersectObjects(objects, true).find(({ object }) => {
            if (object.material?.transparent) return false;
            for (let node = object; node; node = node.parent) if (!node.visible) return false;
            return true;
          });
          let target = intersected?.object;
          while (target && !target.userData.exhibit) target = target.parent;
          return target?.userData.exhibit;
        },
        // Hover: the plinth's spot brightens and the model lifts 3 cm.
        highlight(id) {
          for (const stop of stops) stop.goal = stop.id === id ? 1 : 0;
        },
        animate(step) {
          let moving = false;
          for (const stop of stops) {
            if (Math.abs(stop.raise - stop.goal) < .002) { stop.raise = stop.goal; continue; }
            stop.raise += (stop.goal - stop.raise) * Math.min(1, step * 9);
            stop.lift.position.y = .05 * stop.raise * (stop.raise * (3 - 2 * stop.raise));
            moving = true;
          }
          light();
          return moving;
        }
      };
    }
  };
};
