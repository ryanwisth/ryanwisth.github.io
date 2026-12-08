/* One room built from the same opening scenes as the six case studies.
   Dec 6 2026 rework: one plinth language (charcoal painted plinth on a
   recessed black reveal), an engraved placard per plinth, a spot light per
   plinth, a cyclorama cove around the room, two deliberate rows. */
window.buildStudioGallery = function buildStudioGallery(tools, exhibits) {
  'use strict';

  const { T, box, plate, polymer, metal, group, plane, shadow, makeTexture, product: real } = tools;
  const names = { paper: 'Paper Pro', grader: 'AI Grader', phone: 'Claude on iPhone',
    family: 'Family Tree', ledger: 'Claim Ledger', slot: 'Game Boy Link' };
  // Two even rows of three: devices in front, the tall tree and the ledger behind.
  // [x, z, yaw]; every plinth turns toward the camera.
  const widePositions = [
    [-6.2, 2.4, .14], [0, -5.6, 0], [6.2, 2.4, -.14],
    [-6.9, -5.1, .22], [6.9, -5.1, -.22], [0, 2.9, 0]
  ];
  // Phones: one plinth per screen along a single row; swipe pans between them.
  const narrowPositions = [
    [0, 0, 0], [7.2, 0, 0], [14.4, 0, 0], [21.6, 0, 0], [28.8, 0, 0], [36.0, 0, 0]
  ];
  const outward = ([x, z]) => Math.atan2(x, z + 6);
  const scales = [.66, .63, .62, .8, .64, .64];
  const stageWidths = [5.64, 5.24, 5.50, 5.15, 5.68, 5.34];
  const stageDepths = [3.99, 3.57, 3.58, 3.46, 3.89, 3.80];
  const plinthHeight = .78;
  const paint = polymer(real(0x2f2e2d), .78);
  const cap = polymer(real(0x383735), .62);
  const reveal = polymer(real(0x0c0c0d), .9);
  const plaque = metal(real(0x9a958d), .38);

  function placard(parent, text, z) {
    const art = makeTexture(1024, 192, (c, w, h) => {
      c.fillStyle = '#8f8a82'; c.fillRect(0, 0, w, h);
      // Engraved: a dark fill with a one-pixel light lip below each letter.
      c.font = '600 92px "Helvetica Neue", Helvetica, Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillText(text, w / 2, h / 2 + 3);
      c.fillStyle = '#1d1c1b'; c.fillText(text, w / 2, h / 2);
    });
    const face = new T.MeshStandardMaterial({ map: art.texture, metalness: .65, roughness: .42,
      bumpMap: art.texture, bumpScale: -.004 });
    const holder = group(parent, [0, plinthHeight * .62, z + .012]);
    plate(holder, 2.12, .012, .36, .02, plaque, [0, -.18, 0], .006).rotation.x = Math.PI / 2;
    const label = plane(holder, 2.06, .35, face, [0, 0, .016], true);
    label.castShadow = false;
    return holder;
  }

  return {
    gallery(parent) {
      // Eye-level-ish overview: the two front plinths lead, the back row
      // reads as the room. Pitch was .69 (a tabletop diorama).
      const broad = { yaw: 0, pitch: .44, scale: 9.6, width: 22.4, target: [0, 1.75, -1.2],
        swing: .32, minPitch: .28, maxPitch: .66 };
      const compact = { yaw: 0, pitch: .34, scale: 6.6, width: 5.6, target: [0, 1.1, 0],
        swing: .22, minPitch: .26, maxPitch: .6, pan: [0, 36], snap: 7.2 };

      // Cyclorama: floor sweeps up into a curved wall, washed by soft lights.
      const cove = (() => {
        const profile = [];
        const R = 34, bend = 3.2;
        for (let i = 0; i <= 10; i++) {
          const a = i / 10 * Math.PI / 2;
          profile.push(new T.Vector2(R - bend + bend * Math.sin(a), bend - bend * Math.cos(a)));
        }
        profile.push(new T.Vector2(R, 16));
        const geometry = new T.LatheGeometry(profile, 160);
        const wash = { value: 1 };
        const material = new T.MeshStandardMaterial({ color: 0x2a2928, roughness: .93, metalness: 0, side: T.BackSide });
        material.onBeforeCompile = shader => {
          shader.uniforms.wash = wash;
          shader.vertexShader = 'varying vec3 coveP;\n' + shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\ncoveP=position;');
          shader.fragmentShader = 'varying vec3 coveP; uniform float wash;\n' + shader.fragmentShader.replace(
            '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            float ang=atan(coveP.z,coveP.x);
            float beams=pow(.5+.5*cos(ang*22.),6.);
            float rise=smoothstep(.5,4.,coveP.y)*(1.-smoothstep(5.,14.,coveP.y));
            totalEmissiveRadiance+=wash*vec3(.105,.098,.09)*(.25+.75*beams)*rise;`);
        };
        const shell = new T.Mesh(geometry, material);
        shell.position.set(0, -.047, -2);
        shell.receiveShadow = false;
        parent.add(shell);
        return { shell, wash };
      })();

      const spots = [];
      const stops = exhibits.map(({ id, chapter, chapters, build, amount }, index) => {
        const station = group(parent);
        const width = stageWidths[index] * .8;
        const depth = stageDepths[index] * .8;
        const elevation = plinthHeight;
        shadow(station, width + .9, depth + .9, [0, -.043, .06]);
        // 1 cm black reveal at the floor, then the painted body and a slightly
        // satin top. Same height and finish for all six; the product carries
        // the only colour.
        plate(station, width - .12, depth - .12, .06, .03, reveal, [0, -.03, 0], .004);
        plate(station, width, depth, elevation - .06, .035, paint, [0, .03, 0], .012);
        const pickMesh = plate(station, width - .004, depth - .004, .02, .034, cap, [0, elevation - .028, 0], .006);
        placard(station, names[id], depth / 2);

        const lift = group(station, [0, 0, 0]);
        const model = group(lift, [0, elevation + .28, 0]);
        model.scale.setScalar(scales[index]);
        model.rotation.y = ([.18, -.2, .1, -.06, .08, -.12][index]);
        const opening = group(model);
        const diagram = build[chapter](opening);
        diagram.update({ amount, variant: 0 });
        const sign = new T.Vector3(0, elevation * .62, depth / 2 + .2);
        station.userData.exhibit = id;

        // A gallery spot per plinth from a ceiling track in front of it.
        // The spots live on the room, not in the station: hiding a station
        // must never change the scene's light count (that recompiles every
        // shader, a 2 s stall at the end of each flight).
        const spot = new T.SpotLight(0xfff3e6, 0, 0, .36, .72, 2);
        spot.castShadow = false;
        parent.add(spot);
        parent.add(spot.target);
        spots.push(spot);

        const walk = window.createResearchWalkway(tools, parent, {
          id, chapters, build,
          opening: { node: opening, diagram, pickMesh, size: () => station.scale.x * model.scale.x,
            yaw: () => station.rotation.y + model.rotation.y }
        });
        return Object.assign(walk, { id, station, amount, sign, spot, lift, raise: 0, goal: 0 });
      });
      let mood = 0;
      let lastActive = null;
      const base = 620;
      function light() {
        for (const stop of stops) {
          const mine = lastActive === stop;
          const fade = mine ? 1 - mood * .55 : 1 - mood;
          stop.spot.intensity = base * (1 + .55 * stop.raise) * fade;
        }
        cove.wash.value = 1 - mood;
      }
      return {
        shot: { ...broad },
        layout(small) {
          Object.assign(this.shot, small ? compact : broad);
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
            stop.spot.position.copy(place(new T.Vector3(-1.2, 10.5, 5.2)));
            stop.spot.target.position.copy(place(new T.Vector3(0, plinthHeight, 0)));
          });
          cove.shell.visible = !small;
          light();
        },
        update() {
          return stops.map(({ id, station, sign }) => ({ id, point: station.localToWorld(sign.clone()).toArray() }));
        },
        // 0 = gallery lighting, 1 = lesson: neighbours and the cove go dark
        // over the flight instead of vanishing; the active plinth keeps a
        // softer pool so the hand-off to the lesson light is continuous.
        atmosphere(amount, active) {
          mood = amount;
          if (active) lastActive = active;
          light();
          cove.shell.visible = amount < .999 && this.shot.width > 10;
        },
        isolate(active) {
          stops.forEach(stop => { stop.station.visible = !active || active === stop; });
          cove.shell.visible = !active && this.shot.width > 10;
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
