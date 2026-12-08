/* Adjacent lessons identify the same part at both ends of a camera move.
   Coordinates are in model space. Named ports are attached to moving meshes. */
window.researchContinuity = {
  paper: [
    ['stack','pixel','nest','One cell in the exposed pigment film.', 'pixel', 'suspension', null, 'Enter pixel'],
    ['pixel','drive','nest','Under that cell, the pixel electrode changes the field.', 'bottom', 'electrode', null, 'Follow contact'],
    ['drive','decode','chip','The drive value comes from a decoded waveform table.', 'driver', [-2.6,.32,.1],'WBF', 'Trace driver chip'],
    ['decode','observe','chip','Compare a decoded frame with a captured frame from the tablet.', [2.75,.28,.45], [-2.64,.45,.25],'FRAME', 'Compare decoded frame'],
    ['observe','protect','chip','A matching capture becomes evidence for a checked drawing plan.', [2.38,.92,.75], [-2.95,.23,.42],'PLAN', 'Follow captured signal'],
    ['protect','draw','chip','A checked plan reaches the display as a sequence of frames.', [2.7,.29,.45], [2.5,.31,.05],'FRAME', 'Send drawing plan'],
    ['draw','compare','colour','Inspect a test card and the photo-based model of its output.', [0,.13,-.45], [0,.13,-.45],'CARD', 'Compare test card'],
    ['compare','timing','colour','Next, compare the update times behind a monochrome and color draw.', [0,.13,-.45], [-2.82,.38,.25],'FRAME', 'Check update timing']
  ],
  grader: [
    ['overlay','batch','page','Follow a student page from the tablet into the batch.', 'student', 'firstPage','01', 'Follow worksheet'],
    ['batch','strokes','page','Unpack the copied page into its original pen strokes.', 'firstPage', [-2.23,.07,.12],'01', 'Open copied strokes'],
    ['strokes','review','page','The reviewer reads that page together with the order of the strokes.', [2.2,.11,.12], [-3.36,.15,.89],'01', 'Review the copied page'],
    ['review','checks','page','A proposed answer has to pass the math check before it becomes ink.', [2.89,.43,.65], [-2.9,.27,.60],'x = 4', 'Check proposed note'],
    ['checks','pen','page','A checked equation becomes pen paths the tablet can draw.', [2.64,.49,.1], [-2.08,.18,.23],'x = 4', 'Trace checked equation'],
    ['pen','fit','page','Place those paths using the worksheet’s coordinate transform.', [2.26,.19,.06], [-2.3,.18,.7],'INK', 'Place the pen strokes']
  ],
  phone: [
    ['sessions','stream','same','Stay with the same Mac session as its new text streams back.', 'session', 'session', null, 'Open session stream'],
    ['stream','handoff','packet','Reading the stream is separate from taking over the writing session.', 'session', [.46,.51,.10],'SESSION', 'Follow the session to handoff'],
    ['handoff','start','packet','A new session starts on the Mac with its own project and settings.', [.45,.60,.1], [2.54,.72,.1],'SETUP', 'Follow session setup'],
    ['start','steer','packet','An active run can receive another instruction or a stop signal.', [-2.31,1.15,-.35], [2.57,.52,.13],'RUN', 'Open run controls'],
    ['steer','attachments','packet','The same run also sends back activity entries and generated files.', [-2.27,1.0,-.38], [-2.28,1.11,-.48],'EVENT', 'Inspect returned item'],
    ['attachments','access','packet','The file transfer crosses the same private connection as chat.', [2.64,.53,.1], [2.47,.44,.42],'DATA', 'Follow the private connection'],
    ['access','alerts','packet','The Mac can notify the phone when a run needs attention.', [-2.49,.8,.34], [-2.32,1.06,-.34],'EVENT', 'Trace a run alert'],
    ['alerts','choices','packet','The alert still points back to the local Mac that ran the session.', [2.66,.54,.13], [2.55,.45,.28],'MAC', 'Return to the Mac']
  ],
  family: [
    ['tree','ancestry','same','Follow the selected person’s links on the same tree.', 'person', 'person', null, 'Trace this person'],
    ['ancestry','moves','person','Take that family record from lineage into place and time.', 'person', [-2.4,.39,.55],'RECORD', 'Follow the family record'],
    ['moves','views','person','The map and chart read the same underlying place record.', [2.13,.28,-.4], [-1.9,.51,-.21],'PLACE', 'Follow this place record'],
    ['views','privacy','person','Follow the person record through the sharing filter.', [-1.72,.55,-.03], [-1.93,.18,.13],'RECORD', 'Check record privacy'],
    ['privacy','flat','person','The alternate view keeps the links and can show the same privacy-safe labels.', [2.2,.28,.24], 'person','RECORD', 'Open the shared view'],
    ['flat','bundle','person','The offline bundle has to keep each record aligned with the same people.', 'person', [-2.74,.32,-.32],'RECORD', 'Follow record into the offline bundle']
  ],
  ledger: [
    ['report','priority','claim','Claim B keeps its ID when it moves from the report to the queue.', 'claimB', 'claimB','B', 'Follow Claim B'],
    ['priority','checklist','claim','A queued claim needs a complete verdict record.', 'claimB', [-2.78,.19,.22],'B', 'Open verdict checklist'],
    ['checklist','numbers','claim','The numeric part of a correction is checked independently.', [2.55,.23,.38], [-2.37,.31,.19],'CHECK', 'Verify the correction'],
    ['numbers','witness','claim','A correct calculation still needs a clear record of where the evidence came from.', [2.36,.28,.20], [-2.3,.48,.32],'SOURCE', 'Check the evidence source'],
    ['witness','log','claim','The verdict and its evidence status go into the append-only history.', [2.57,.52,.39], [-1.57,.23,.21],'VERDICT', 'Follow verdict into history'],
    ['log','rates','claim','Separate first checks from rechecks before counting the discovery rate.', [1.89,.43,.22], [-2.12,.45,.50],'FIRST', 'Trace the first check'],
    ['rates','validation','claim','Replay the recorded verdicts to check the calculated rate and template drift.', [1.84,.52,.37], [-2.1,.53,.25],'AUDIT', 'Audit the discovery rate']
  ],
  slot: [
    ['trade','link-first','serial','Follow the link message back to the emulated cable check.', 'serial', 'cable','LINK', 'Follow link message'],
    ['link-first','host','serial','Once the game sees the link, the host decides when input can advance.', 'cable', [-2.52,.38,0],'BYTE', 'Trace the cable check'],
    ['host','players','serial','The host’s input timing also keeps four-player sessions in step.', [2.6,.47,.55], [-2.58,.26,-.88],'INPUT', 'Follow the host input'],
    ['players','send','serial','The same radio carries a different payload when you share a cartridge.', [-2.64,.39,-.78], [-2.67,.36,-.80],'ROM', 'Follow the cartridge'],
    ['send','palette','serial','Once received, the game is rendered on the selected handheld display.', [2.68,.30,-.26], [-1.95,.32,-.54],'GAME', 'Open the received game'],
    ['palette','tv','colour','Follow the same pixel grid from the handheld to integer scaling on a TV.', [2.11,.43,-.17], [0,1.35,-.69],'PIXEL', 'Follow this pixel to the TV'],
    ['tv','rig','serial','Perceived output and synchronized game state are checked separately.', [.12,.73,-.72], [-2.19,.41,.26],'STATE', 'See how output is tested'],
    ['rig','results','serial','A run counts only when the handhelds agree under the test conditions.', [2.17,.40,.24], [-2.67,.37,.22],'PASS', 'Inspect the test results']
  ]
};
