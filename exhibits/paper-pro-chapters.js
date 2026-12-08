window.researchChapters = window.researchChapters || {};
  window.researchChapters.paper = [
    {
      id: 'stack', tab: 'Display stack', title: 'Inside the display',
      copy: 'Separate the viewing surface, pigment film, and electrode backplane. Light reflects back through the display while the electrodes address the pixels underneath.',
      range: 'Separate layers', start: .1, note: 'Drag the highlighted handle to lift the layers. Drag elsewhere to turn.',
      evidence: 'Simplified cross-section. Layer thickness and separation are enlarged.',
      outcome: (v) => v < .15 ? 'The layers sit together in the assembled display.' : 'The enlarged film reveals the pigment cells above the backplane.'
    },
    {
      id: 'pixel', tab: 'One pixel', title: 'How the same dot changes color',
      copy: 'White, cyan, magenta, and yellow particles share a pixel. Electrical pulses rearrange them. The pigments near the viewing surface change the color of the light that comes back.',
      modes: ['Cyan', 'Magenta', 'Yellow', 'Red', 'Green', 'Blue', 'Black', 'White'],
      range: 'Rearrange the pigment layers', start: .68, modeStart: .18, note: 'Idealized cross-section',
      evidence: 'The three rays stand for bands in white light. Particle paths and color swatches are illustrative.',
      outcome: (v, k) => v < .22 ? 'White near the surface reflects the three bands.' : v > .88
        ? ['Cyan suppresses red.', 'Magenta suppresses green.', 'Yellow suppresses blue.',
          'Magenta and yellow leave red.', 'Cyan and yellow leave green.',
          'Cyan and magenta leave blue.', 'All three pigments absorb above the white layer.',
          'White at the surface scatters light back.'][k] : 'The particles move into the selected optical stack.'
    },
    {
      id: 'drive', tab: 'Electrode drive', title: 'What voltage does inside a pixel',
      copy: 'The pixel electrode and shared common electrode create an electric field. Follow two opposite charges when you change the direction of the bias.',
      modes: ['Negative drive', 'Positive drive', 'Zero difference'],
      range: 'Apply the selected voltage difference', start: .67, modeStart: .55,
      note: 'Field model. Charges and spacing enlarged.',
      evidence: 'The exhibit uses relative bias. The device’s code-to-rail mapping was inferred from the decoded format.',
      outcome: (v, k) => k === 2 ? 'The field disappears and the pigments keep their last positions.' :
        v < .08 ? 'With zero difference the model applies no force.' :
        k === 0 ? 'The negative charge moves toward the common electrode. The positive charge moves toward the backplane.'
          : 'The positive charge moves toward the common electrode. The negative charge moves toward the backplane.'
    },
    {
      id: 'decode', tab: 'Decode', title: 'From a public update to readable files',
      copy: 'I unpacked the drawing files into a standard waveform format and studied the maker’s rendering code without running it. Each table describes a sequence used to change the state of the display.',
      range: 'Unpack and check', start: .05, note: 'Each tile stands for one file',
      evidence: '314 waveform files passed their built-in integrity checks.',
      outcome: v => Math.floor(v * 314) + ' of 314 cleared the check. Matching the tablet’s behavior was a separate test.'
    },
    {
      id: 'observe', tab: 'Observe', title: 'Watch the tablet before writing',
      copy: 'I compared predictions from the decoded files with signals from the tablet’s own updates. This read-only check came before the first drawing.',
      modes: ['Pen stroke', 'Page turn'], range: 'Inspect samples', start: .28, note: 'Heights represent sample codes',
      evidence: 'Illustrated sample traces. The comparison was confirmed on the tablet.',
      outcome: (v, k) => k ? 'Several modes can explain the page-turn touch-up.' : 'Two independent pen captures matched the predicted PEN sequence.'
    },
    {
      id: 'protect', tab: 'Protect', title: 'A drawing plan has to clear the checks',
      copy: 'The player requires the expected fingerprint, frame size, and temperature range. Separately, I balanced the total push on each dot to protect the panel.',
      modes: ['Matching plan', 'Wrong temperature', 'Altered frame', 'Balance a dot'],
      range: k => k === 3 ? 'Balance the drive' : 'Send the plan', start: 0, note: 'Schematic safety checks',
      evidence: 'Each refusal in the diagram happens before a frame reaches the screen.',
      outcome: (v, k) => k === 3 ? v > .96 ? 'The opposite pushes nearly cancel.' : 'One direction still dominates.'
        : v < .41 ? 'The plan is checked before it reaches the panel.' :
          ['The checks pass. Drawing can proceed.', 'The plan is refused outside its temperature range.', 'The changed frame fails its fingerprint check.'][k]
    },
    {
      id: 'draw', tab: 'First draws', title: 'What my code drew on the tablet',
      copy: 'The first write replayed the tablet’s startup. Then I tested fine black-and-white patterns, three color modes, a partial redraw, and two gray levels.',
      modes: ['Startup', 'Mono', 'PEN', 'FAST', 'STANDARD', 'Partial', 'Two grays'],
      range: k => k === 5 ? 'Move the redraw region' : 'Run the redraw', start: .16, note: 'Illustrated playback of device tests',
      evidence: 'Confirmed on the Paper Pro running OS 3.27.3.',
      outcome: (v, k) => [
        'The initial replay clears the display.',
        'Rows, columns, and checks expose misplaced pixels.',
        'This color test used PEN mode.',
        'This color test used FAST mode.',
        'This color test used STANDARD mode.',
        'Only pixels inside the selected region change.',
        'I verified two distinct gray states on the device.'
      ][k]
    },
    {
      id: 'compare', tab: 'Color test', title: 'How the test card’s colors change',
      copy: 'Move the split across the same card. The right shows the photo-based model’s muted output. The left shows the source image.',
      range: 'Move the comparison split', start: .5, note: 'Project’s test images',
      evidence: 'Modeled output from panel_sim.py, based on a photo of the display.',
      outcome: (v) => Math.round(v * 100) + '% source  ·  ' + (100 - Math.round(v * 100)) + '% modeled'
    },
    {
      id: 'timing', tab: 'Refresh time', title: 'Why full color takes longer',
      copy: 'Step both modes along the same timeline. Fast black-and-white finishes at 11 frames. Full color at room temperature needs 86.',
      range: 'Advance 86 frames', start: .02, note: '85 frames per second',
      evidence: 'Frame counts from the decoded waveform tables at the design rate.',
      outcome: v => {
        const frame = Math.round(v * 86);
        return frame < 11 ? 'Both modes are drawing.' : frame < 86
          ? 'A2 finished after about 0.13 s. STANDARD is still drawing.'
          : 'STANDARD finished after about 1.01 s.';
      }
    }
  ];
